import {
  isVehicleBlockingOpposite,
  sampleLeftTurnPose,
  WORLD_GEOMETRY,
} from './geometry';
import {
  createInitialSignal,
  DEFAULT_SIGNAL_CONFIG,
  stepSignalController,
} from './signalController';
import {
  createInitialTrain,
  DEFAULT_PREDICTOR_CONFIG,
  stepTrainAndPredict,
} from './trainPredictor';
import type {
  ControlMode,
  Pose2D,
  ScenarioConfig,
  StreamId,
  Vehicle,
  VehicleKind,
  VehicleSpawn,
  WorldState,
} from './types';

const MIN_FOLLOW_GAP_M = 2.2;
const COMFORT_DECEL_MPS2 = 4.5;
const MAX_BRAKE_DECEL_MPS2 = 8.0;
const ACCEL_MPS2 = 3.0;
const STOP_LINE_MARGIN_M = 0.5;
const BARRIER_MARGIN_M = 1.5;
const OPPOSITE_CONFLICT_STOP_Y = WORLD_GEOMETRY.phanTrongTueMinY + 1;

const VEHICLE_SPECS: Record<
  VehicleKind,
  { readonly lengthM: number; readonly widthM: number; readonly turnMaxMps: number; readonly straightMaxMps: number }
> = {
  car: { lengthM: 4.5, widthM: 1.9, turnMaxMps: 9.0, straightMaxMps: 10.0 },
  motorbike: { lengthM: 2.0, widthM: 0.85, turnMaxMps: 8.5, straightMaxMps: 9.5 },
  truck: { lengthM: 12.0, widthM: 2.6, turnMaxMps: 7.0, straightMaxMps: 8.0 },
};

function computePose(stream: StreamId, progressM: number, laneIndex = 0): Pose2D {
  if (stream === 'NB_LEFT') {
    return sampleLeftTurnPose(progressM);
  }
  if (stream === 'SB_STRAIGHT') {
    const x = WORLD_GEOMETRY.sbLaneXs[laneIndex === 1 ? 1 : 0];
    return { x, y: progressM, headingRad: Math.PI / 2 };
  }
  return {
    x: WORLD_GEOMETRY.nbStraightX,
    y: WORLD_GEOMETRY.worldHeightM - progressM,
    headingRad: -Math.PI / 2,
  };
}

function createSpawnedVehicle(
  spawn: VehicleSpawn,
  index: number,
  existingSameLane: readonly Vehicle[],
): Vehicle {
  const spec = VEHICLE_SPECS[spawn.kind];
  const maxSpeedMps = spawn.stream === 'NB_LEFT' ? spec.turnMaxMps : spec.straightMaxMps;
  const laneIndex = spawn.stream === 'SB_STRAIGHT' ? (spawn.laneIndex ?? index % 2) : undefined;

  let progressM = 0;
  let speedMps = maxSpeedMps;
  const minExisting = existingSameLane.reduce<Vehicle | null>(
    (lowest, v) => (lowest === null || v.progressM < lowest.progressM ? v : lowest),
    null,
  );
  if (minExisting !== null) {
    const maxAllowedProgress = minExisting.progressM - minExisting.lengthM - MIN_FOLLOW_GAP_M;
    if (progressM > maxAllowedProgress) {
      progressM = maxAllowedProgress;
      speedMps = Math.min(speedMps, minExisting.speedMps);
    }
  }

  return {
    id: `v-${index}`,
    kind: spawn.kind,
    stream: spawn.stream,
    lengthM: spec.lengthM,
    widthM: spec.widthM,
    progressM,
    speedMps,
    maxSpeedMps,
    committed: false,
    waitedSec: 0,
    hasStopped: false,
    pose: computePose(spawn.stream, progressM, laneIndex),
    laneIndex,
  };
}

function computeStopConstraint(
  vehicle: Vehicle,
  world: Pick<WorldState, 'signal' | 'barrier'>,
  oppositeBlocked: boolean,
): { readonly limitProgress: number; readonly committed: boolean } {
  if (vehicle.stream === 'NB_LEFT') {
    const committed = vehicle.committed || vehicle.progressM > WORLD_GEOMETRY.stopLineProgressM;
    let limit = Number.POSITIVE_INFINITY;

    if (!committed) {
      const stopTarget = WORLD_GEOMETRY.stopLineProgressM - STOP_LINE_MARGIN_M;
      const lamp = world.signal.leftTurnLamp;
      if (lamp === 'RED_CLEARANCE' || lamp === 'RED_GATE_CLOSED' || lamp === 'RED_RECOVERY') {
        limit = Math.min(limit, stopTarget);
      } else if (lamp === 'YELLOW') {
        const distToStop = stopTarget - vehicle.progressM;
        const safeStoppingDist = (vehicle.speedMps * vehicle.speedMps) / (2 * COMFORT_DECEL_MPS2);
        if (distToStop > safeStoppingDist) {
          limit = Math.min(limit, stopTarget);
        }
      }
    }

    if (
      world.barrier.phase !== 'OPEN' &&
      vehicle.progressM <= WORLD_GEOMETRY.eastBarrierProgressM
    ) {
      limit = Math.min(limit, WORLD_GEOMETRY.eastBarrierProgressM - BARRIER_MARGIN_M);
    }

    return { limitProgress: limit, committed };
  }

  if (vehicle.stream === 'SB_STRAIGHT' && oppositeBlocked) {
    if (vehicle.progressM <= OPPOSITE_CONFLICT_STOP_Y + 0.5) {
      return { limitProgress: OPPOSITE_CONFLICT_STOP_Y, committed: false };
    }
  }

  return { limitProgress: Number.POSITIVE_INFINITY, committed: vehicle.committed };
}

function stepLaneVehicles(
  laneVehicles: readonly Vehicle[],
  world: Pick<WorldState, 'signal' | 'barrier'>,
  oppositeBlocked: boolean,
  dt: number,
): readonly Vehicle[] {
  const sorted = [...laneVehicles].sort((a, b) => b.progressM - a.progressM);
  const updated: Vehicle[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const vehicle = sorted[i]!;
    const leader = i > 0 ? updated[i - 1]! : null;
    const { limitProgress: signalLimit, committed } = computeStopConstraint(
      vehicle,
      world,
      oppositeBlocked,
    );

    const leaderLimit =
      leader !== null
        ? leader.progressM - leader.lengthM - MIN_FOLLOW_GAP_M
        : Number.POSITIVE_INFINITY;
    const effectiveLimit = Math.min(signalLimit, leaderLimit);

    let desiredSpeed = vehicle.maxSpeedMps;
    if (Number.isFinite(effectiveLimit)) {
      const gap = effectiveLimit - vehicle.progressM;
      if (gap <= 0) {
        desiredSpeed = 0;
      } else {
        desiredSpeed = Math.min(
          vehicle.maxSpeedMps,
          Math.sqrt(2 * COMFORT_DECEL_MPS2 * gap),
        );
      }
    }

    let nextSpeed: number;
    if (desiredSpeed < vehicle.speedMps) {
      nextSpeed = Math.max(desiredSpeed, vehicle.speedMps - MAX_BRAKE_DECEL_MPS2 * dt);
    } else {
      nextSpeed = Math.min(desiredSpeed, vehicle.speedMps + ACCEL_MPS2 * dt);
    }

    let nextProgress = vehicle.progressM + ((vehicle.speedMps + nextSpeed) * 0.5) * dt;
    if (Number.isFinite(effectiveLimit) && nextProgress >= effectiveLimit) {
      nextProgress = effectiveLimit;
      nextSpeed = Math.min(nextSpeed, 0);
    }
    if (nextSpeed < 0.05 && desiredSpeed === 0) {
      nextSpeed = 0;
    }

    const nextCommitted =
      committed || (vehicle.stream === 'NB_LEFT' && nextProgress > WORLD_GEOMETRY.stopLineProgressM);
    const nextWaited = nextSpeed < 0.5 ? vehicle.waitedSec + dt : vehicle.waitedSec;
    const nextHasStopped =
      vehicle.hasStopped || (nextSpeed < 0.3 && Number.isFinite(effectiveLimit));

    updated.push({
      ...vehicle,
      progressM: nextProgress,
      speedMps: nextSpeed,
      committed: nextCommitted,
      waitedSec: nextWaited,
      hasStopped: nextHasStopped,
      pose: computePose(vehicle.stream, nextProgress, vehicle.laneIndex),
    });
  }

  return updated;
}

function isWithinWorldBounds(vehicle: Vehicle): boolean {
  if (vehicle.stream === 'NB_LEFT') {
    return vehicle.progressM <= WORLD_GEOMETRY.exitProgressM;
  }
  return vehicle.progressM <= WORLD_GEOMETRY.worldHeightM + 15;
}

export function createInitialWorld(scenario: ScenarioConfig, mode: ControlMode): WorldState {
  return {
    mode,
    scenario,
    timeSec: 0,
    train: createInitialTrain(scenario),
    prediction: {
      source: 'NONE',
      status: 'CLEAR',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    },
    barrier: {
      phase: 'OPEN',
      closeRatio: 0,
      bellFlashing: false,
    },
    signal: createInitialSignal(DEFAULT_SIGNAL_CONFIG),
    vehicles: [],
    spawnCount: 0,
    predictorConfig: DEFAULT_PREDICTOR_CONFIG,
    signalConfig: DEFAULT_SIGNAL_CONFIG,
  };
}

export function stepWorld(world: WorldState, dt: number): WorldState {
  const prevTime = world.timeSec;
  const nextTime = prevTime + dt;

  const { train, prediction, barrier } = stepTrainAndPredict(
    world.train,
    dt,
    world.predictorConfig,
  );
  const signal = stepSignalController(
    world.signal,
    prediction,
    barrier,
    dt,
    world.signalConfig,
    world.mode,
  );

  let nextSpawnCount = world.spawnCount;
  const activeVehicles: Vehicle[] = [...world.vehicles];

  for (const spawn of world.scenario.spawns) {
    const shouldSpawn =
      prevTime === 0
        ? spawn.timeSec >= 0 && spawn.timeSec <= nextTime
        : spawn.timeSec > prevTime && spawn.timeSec <= nextTime;
    if (shouldSpawn) {
      const sameLane = activeVehicles.filter(
        (v) =>
          v.stream === spawn.stream &&
          (spawn.stream !== 'SB_STRAIGHT' ||
            (v.laneIndex ?? 0) === (spawn.laneIndex ?? nextSpawnCount % 2)),
      );
      activeVehicles.push(createSpawnedVehicle(spawn, nextSpawnCount, sameLane));
      nextSpawnCount += 1;
    }
  }

  const nbLeft = activeVehicles.filter((v) => v.stream === 'NB_LEFT');
  const oppositeBlocked = nbLeft.some(isVehicleBlockingOpposite);

  const sbLane0 = activeVehicles.filter(
    (v) => v.stream === 'SB_STRAIGHT' && (v.laneIndex ?? 0) === 0,
  );
  const sbLane1 = activeVehicles.filter(
    (v) => v.stream === 'SB_STRAIGHT' && (v.laneIndex ?? 0) === 1,
  );
  const nbStraight = activeVehicles.filter((v) => v.stream === 'NB_STRAIGHT');

  const steppedVehicles = [
    ...stepLaneVehicles(nbLeft, { signal, barrier }, false, dt),
    ...stepLaneVehicles(sbLane0, { signal, barrier }, oppositeBlocked, dt),
    ...stepLaneVehicles(sbLane1, { signal, barrier }, oppositeBlocked, dt),
    ...stepLaneVehicles(nbStraight, { signal, barrier }, false, dt),
  ].filter(isWithinWorldBounds);

  return {
    ...world,
    timeSec: nextTime,
    train,
    prediction,
    barrier,
    signal,
    vehicles: steppedVehicles,
    spawnCount: nextSpawnCount,
  };
}
