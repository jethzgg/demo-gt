import { isVehicleBlockingCrossA, WORLD_GEOMETRY } from './geometry';
import { measureCorridorOccupancy } from './occupancySensor';
import {
  createInitialCorridorSignal,
  DEFAULT_SIGNAL_CONFIG,
  stepCorridorSignal,
} from './signalController';
import type {
  ControlMode,
  CorridorSignalState,
  IntersectionSignalState,
  PhaseLampState,
  ScenarioConfig,
  SpawnEvent,
  Vehicle,
  WorldState,
} from './types';
import {
  type BoxOccupancy,
  computeBoxOccupancy,
  computeCrossBoxObstacleLimit,
  computeIdmAccel,
  getStreamCoords,
  getStreamProgress,
  shouldStopAtSignal,
  STOP_MARGIN_M,
  STREAM_LAYOUTS,
  VEHICLE_SPECS,
} from './vehicleKinematics';

const STANDSTILL_RELEASE_GAP_M = 1.2;
const LANE_SPREAD_ADVANTAGE_M = 12;

function chooseSubLaneOnEntry(event: SpawnEvent, existing: readonly Vehicle[]): number {
  if (event.stream !== 'MAIN_EB') return event.laneIndex;
  const candidates =
    event.kind === 'motorbike' ? [0, 1, 2] : event.kind === 'car' ? [1, 2] : [event.laneIndex];
  const baseLane = ((event.laneIndex % 3) + 3) % 3;
  if (!candidates.includes(baseLane)) return baseLane;

  const laneTailX = (lane: number): number => {
    let minTail: number = WORLD_GEOMETRY.stopLineBMainX;
    for (const v of existing) {
      if (v.stream === 'MAIN_EB' && v.laneIndex === lane) {
        minTail = Math.min(minTail, v.x - v.lengthM);
      }
    }
    return minTail;
  };

  let bestLane = baseLane;
  let bestTail = laneTailX(baseLane);
  for (const lane of candidates) {
    const tail = laneTailX(lane);
    if (tail > bestTail + LANE_SPREAD_ADVANTAGE_M) {
      bestTail = tail;
      bestLane = lane;
    }
  }
  return bestLane;
}

function createSpawnedVehicle(event: SpawnEvent, spawnId: number, existing: readonly Vehicle[]): Vehicle {
  const spec = VEHICLE_SPECS[event.kind];
  const chosenLane = chooseSubLaneOnEntry(event, existing);
  const { lane } = getStreamCoords(event.stream, chosenLane, -4);
  let progressM = -4;
  let speedMps = spec.maxSpeedMps;

  for (const v of existing) {
    if (v.stream === event.stream && v.laneIndex === lane) {
      const cap = getStreamProgress(v) - v.lengthM - spec.minGapM;
      if (progressM > cap) {
        progressM = cap;
        speedMps = Math.min(speedMps, v.speedMps);
      }
    }
  }
  const coords = getStreamCoords(event.stream, chosenLane, progressM);
  return {
    id: `v-${spawnId}`,
    kind: event.kind,
    stream: event.stream,
    laneIndex: coords.lane,
    lengthM: spec.lengthM,
    widthM: spec.widthM,
    x: coords.x,
    y: coords.y,
    headingRad: coords.headingRad,
    speedMps,
    maxSpeedMps: spec.maxSpeedMps,
    committedA: false,
    committedB: false,
    waitedSec: 0,
    hasStopped: false,
    blockedInBoxA: false,
  };
}

function applyStop(
  limit: number,
  lamp: PhaseLampState,
  progressM: number,
  stopLineM: number,
  speedMps: number,
  committed: boolean,
  yieldCrossBusy: boolean,
): number {
  const shouldStop =
    shouldStopAtSignal(lamp, progressM, stopLineM, speedMps, committed) ||
    (!committed && progressM <= stopLineM && yieldCrossBusy);
  return shouldStop ? Math.min(limit, stopLineM - STOP_MARGIN_M) : limit;
}

function computeSignalStopLimit(
  vehicle: Vehicle,
  progressM: number,
  signal: CorridorSignalState,
  boxOccupancy: BoxOccupancy,
): { readonly limitM: number; readonly committedA: boolean; readonly committedB: boolean } {
  if (vehicle.stream === 'MAIN_EB' || vehicle.stream === 'MAIN_WB') {
    const isEb = vehicle.stream === 'MAIN_EB';
    const stopA = isEb ? WORLD_GEOMETRY.stopLineAMainX : WORLD_GEOMETRY.worldWidthM - (WORLD_GEOMETRY.boxAMaxX + 3.5);
    const stopB = isEb ? WORLD_GEOMETRY.stopLineBMainX : WORLD_GEOMETRY.worldWidthM - (WORLD_GEOMETRY.boxBMaxX + 3.5);
    const committedA = vehicle.committedA || progressM > stopA;
    const committedB = vehicle.committedB || progressM > stopB;
    let limit = applyStop(
      Number.POSITIVE_INFINITY,
      signal.nodeA.mainLamp,
      progressM,
      stopA,
      vehicle.speedMps,
      committedA,
      boxOccupancy.busyCrossA,
    );
    limit = applyStop(
      limit,
      signal.nodeB.mainLamp,
      progressM,
      stopB,
      vehicle.speedMps,
      committedB,
      boxOccupancy.busyCrossB,
    );
    return { limitM: limit, committedA, committedB };
  }

  const isNodeA = vehicle.stream === 'A_CROSS_SB' || vehicle.stream === 'A_CROSS_NB';
  const node: IntersectionSignalState = isNodeA ? signal.nodeA : signal.nodeB;
  const stopLineM =
    vehicle.stream === 'A_CROSS_SB'
      ? WORLD_GEOMETRY.stopLineACrossSbY
      : vehicle.stream === 'B_CROSS_SB'
        ? WORLD_GEOMETRY.stopLineBCrossSbY
        : WORLD_GEOMETRY.worldHeightM -
          (isNodeA ? WORLD_GEOMETRY.stopLineACrossNbY : WORLD_GEOMETRY.stopLineBCrossNbY);
  const committedA = isNodeA ? vehicle.committedA || progressM > stopLineM : vehicle.committedA;
  const committedB = !isNodeA ? vehicle.committedB || progressM > stopLineM : vehicle.committedB;
  const busyMain = isNodeA ? boxOccupancy.busyMainA : boxOccupancy.busyMainB;
  const mainVehiclesInBox = isNodeA ? boxOccupancy.mainBoxA : boxOccupancy.mainBoxB;
  const sigLimit = applyStop(
    Number.POSITIVE_INFINITY,
    node.crossLamp,
    progressM,
    stopLineM,
    vehicle.speedMps,
    isNodeA ? committedA : committedB,
    busyMain,
  );
  return {
    limitM: Math.min(sigLimit, computeCrossBoxObstacleLimit(vehicle, progressM, mainVehiclesInBox)),
    committedA,
    committedB,
  };
}

function stepSingleVehicle(
  vehicle: Vehicle,
  leader: Vehicle | null,
  signal: CorridorSignalState,
  boxOccupancy: BoxOccupancy,
  dt: number,
): Vehicle {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const progressM = getStreamProgress(vehicle);
  const gapToLeaderTailM =
    leader !== null ? getStreamProgress(leader) - leader.lengthM - progressM : null;
  const { limitM: signalLimit, committedA, committedB } = computeSignalStopLimit(
    vehicle,
    progressM,
    signal,
    boxOccupancy,
  );
  const signalStopDistM = Number.isFinite(signalLimit) ? signalLimit - progressM : null;
  const holdBrake =
    vehicle.speedMps < 0.1 &&
    gapToLeaderTailM !== null &&
    gapToLeaderTailM < spec.minGapM + STANDSTILL_RELEASE_GAP_M;

  const accel = holdBrake
    ? -spec.decelMps2
    : computeIdmAccel(vehicle.speedMps, spec, gapToLeaderTailM, leader?.speedMps ?? spec.maxSpeedMps, signalStopDistM);
  const rawNextSpeed = Math.max(0, Math.min(spec.maxSpeedMps, vehicle.speedMps + accel * dt));
  const hardCap = Math.min(
    leader !== null ? getStreamProgress(leader) - leader.lengthM - spec.minGapM : Number.POSITIVE_INFINITY,
    signalLimit,
  );

  let nextProgress = progressM + ((vehicle.speedMps + rawNextSpeed) * 0.5) * dt;
  let clampedSpeed = rawNextSpeed;
  if (Number.isFinite(hardCap) && nextProgress >= hardCap) {
    nextProgress = Math.max(progressM, hardCap);
    clampedSpeed = 0;
  }
  if (clampedSpeed < 0.08 && accel <= 0) clampedSpeed = 0;

  const coords = getStreamCoords(vehicle.stream, vehicle.laneIndex, nextProgress);
  const crossStopY =
    vehicle.stream === 'A_CROSS_SB' ? WORLD_GEOMETRY.stopLineACrossSbY : WORLD_GEOMETRY.worldHeightM - WORLD_GEOMETRY.stopLineACrossNbY;
  const nextCommittedA =
    committedA ||
    (vehicle.stream === 'MAIN_EB' && nextProgress > WORLD_GEOMETRY.stopLineAMainX) ||
    ((vehicle.stream === 'A_CROSS_SB' || vehicle.stream === 'A_CROSS_NB') && nextProgress > crossStopY);
  const nextCommittedB =
    committedB || (vehicle.stream === 'MAIN_EB' && nextProgress > WORLD_GEOMETRY.stopLineBMainX);
  const constrained = (gapToLeaderTailM !== null && gapToLeaderTailM < 6) || signalStopDistM !== null;

  const candidate: Vehicle = {
    ...vehicle,
    x: coords.x,
    y: coords.y,
    speedMps: clampedSpeed,
    committedA: nextCommittedA,
    committedB: nextCommittedB,
    waitedSec: clampedSpeed < 0.5 ? vehicle.waitedSec + dt : vehicle.waitedSec,
    hasStopped: vehicle.hasStopped || (clampedSpeed < 0.3 && constrained),
    blockedInBoxA: false,
  };
  return { ...candidate, blockedInBoxA: isVehicleBlockingCrossA(candidate) };
}

function stepLane(
  laneVehicles: readonly Vehicle[],
  signal: CorridorSignalState,
  boxOccupancy: BoxOccupancy,
  dt: number,
): readonly Vehicle[] {
  const sorted = [...laneVehicles].sort((a, b) => getStreamProgress(b) - getStreamProgress(a));
  const stepped: Vehicle[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    stepped.push(stepSingleVehicle(sorted[i]!, i > 0 ? stepped[i - 1]! : null, signal, boxOccupancy, dt));
  }
  return stepped;
}

function isInsideWorldBounds(vehicle: Vehicle): boolean {
  const layout = STREAM_LAYOUTS[vehicle.stream];
  return getStreamProgress(vehicle) - vehicle.lengthM <= layout.spanM + 12;
}

export function createInitialWorld(scenario: ScenarioConfig, mode: ControlMode): WorldState {
  const sortedSchedule = [...scenario.spawnSchedule].sort((a, b) => a.timeSec - b.timeSec);
  const normalizedScenario: ScenarioConfig = { ...scenario, spawnSchedule: sortedSchedule };
  return {
    mode,
    timeSec: 0,
    scenario: normalizedScenario,
    vehicles: [],
    nextSpawnIndex: 0,
    occupancy: measureCorridorOccupancy([], scenario.cameraOnline),
    signal: createInitialCorridorSignal(DEFAULT_SIGNAL_CONFIG),
  };
}

export function stepWorld(world: WorldState, dt: number): WorldState {
  const nextTime = world.timeSec + dt;
  const activeVehicles: Vehicle[] = [...world.vehicles];
  let nextSpawnIndex = world.nextSpawnIndex;

  while (nextSpawnIndex < world.scenario.spawnSchedule.length) {
    const event = world.scenario.spawnSchedule[nextSpawnIndex]!;
    if (event.timeSec > nextTime + 1e-6) break;
    activeVehicles.push(createSpawnedVehicle(event, nextSpawnIndex, activeVehicles));
    nextSpawnIndex += 1;
  }

  const laneGroups = new Map<string, Vehicle[]>();
  for (const v of activeVehicles) {
    const key = `${v.stream}:${v.laneIndex}`;
    const list = laneGroups.get(key);
    if (list) list.push(v);
    else laneGroups.set(key, [v]);
  }

  const boxOccupancy = computeBoxOccupancy(activeVehicles);
  const steppedVehicles: Vehicle[] = [];
  for (const group of laneGroups.values()) {
    steppedVehicles.push(...stepLane(group, world.signal, boxOccupancy, dt));
  }

  const boundedVehicles = steppedVehicles.filter(isInsideWorldBounds);
  const occupancy = measureCorridorOccupancy(boundedVehicles, world.scenario.cameraOnline);
  const signal = stepCorridorSignal(world.signal, occupancy, dt, DEFAULT_SIGNAL_CONFIG, world.mode);

  return {
    ...world,
    timeSec: nextTime,
    vehicles: boundedVehicles,
    nextSpawnIndex,
    occupancy,
    signal,
  };
}
