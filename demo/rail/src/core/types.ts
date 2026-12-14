export type LampState =
  | 'GREEN_FREE'
  | 'GREEN_COUNTDOWN'
  | 'YELLOW'
  | 'RED_CLEARANCE'
  | 'RED_GATE_CLOSED'
  | 'RED_RECOVERY';

export type ControlMode = 'BASELINE' | 'SOLUTION';

export type ScenarioId =
  | 'peak-standard'
  | 'freight-vs-express'
  | 'shunting-van-dien'
  | 'sensor-outage-fallback';

export type PredictionSource = 'UPSTREAM_SENSOR' | 'LOCAL_BELL_FALLBACK' | 'NONE';

export type PredictionStatus =
  | 'CLEAR'
  | 'APPROACHING'
  | 'GATE_CLOSING'
  | 'TRAIN_PASSING'
  | 'CANCELLED_SHUNTING'
  | 'FALLBACK_LOCAL';

export type VehicleKind = 'car' | 'motorbike' | 'truck';

export type StreamId = 'NB_LEFT' | 'SB_STRAIGHT' | 'NB_STRAIGHT';

export type BarrierPhase = 'OPEN' | 'LOWERING' | 'CLOSED' | 'RAISING';

export interface Pose2D {
  readonly x: number;
  readonly y: number;
  readonly headingRad: number;
}

export interface ShuntingPlan {
  readonly stopAtDistanceM: number;
  readonly reverseSpeedMps: number;
}

export interface TrainState {
  readonly distanceToCrossingM: number;
  readonly speedMps: number;
  readonly trainLengthM: number;
  readonly sensorOnline: boolean;
  readonly shuntingPlan: ShuntingPlan | null;
  readonly stoppedOrReversingSec: number;
  readonly hasPassedCrossing: boolean;
  readonly cancelledShunting: boolean;
  readonly postClearElapsedSec?: number;
}

export interface PredictorConfig {
  readonly sensorADistanceM: number;
  readonly sensorBDistanceM: number;
  readonly bellLeadSec: number;
  readonly gateStartLeadSec: number;
  readonly gateClosedLeadSec: number;
  readonly gateOpenClearDistanceM: number;
  readonly gateRaiseDurationSec: number;
  readonly shuntingStopTimeoutSec: number;
}

export interface PredictionOutput {
  readonly source: PredictionSource;
  readonly status: PredictionStatus;
  readonly etaToTrainSec: number | null;
  readonly etaToGateStartSec: number | null;
}

export interface BarrierState {
  readonly phase: BarrierPhase;
  readonly closeRatio: number;
  readonly bellFlashing: boolean;
}

export interface SignalConfig {
  readonly greenCountdownSec: number;
  readonly yellowSec: number;
  readonly clearanceWindowSec: number;
  readonly recoveryHoldSec: number;
  readonly minRedAfterCancelSec: number;
  readonly maxRedHoldSec: number;
}

export const INITIAL_SIGNAL_CONFIG: SignalConfig = {
  greenCountdownSec: 8,
  yellowSec: 3,
  clearanceWindowSec: 24,
  recoveryHoldSec: 6,
  minRedAfterCancelSec: 5,
  maxRedHoldSec: 240,
};

export interface SignalState {
  readonly leftTurnLamp: LampState;
  readonly straightLamp: 'GREEN';
  readonly phaseElapsedSec: number;
  readonly phaseRemainingSec: number;
  readonly redTotalElapsedSec: number;
  readonly completedGreenCountdownSec: number | null;
  readonly completedYellowSec: number | null;
  readonly failsafeTriggered: boolean;
}

export interface Vehicle {
  readonly id: string;
  readonly kind: VehicleKind;
  readonly stream: StreamId;
  readonly lengthM: number;
  readonly widthM: number;
  readonly progressM: number;
  readonly speedMps: number;
  readonly maxSpeedMps: number;
  readonly committed: boolean;
  readonly waitedSec: number;
  readonly hasStopped: boolean;
  readonly pose: Pose2D;
  readonly laneIndex?: number;
}

export interface VehicleSpawn {
  readonly timeSec: number;
  readonly stream: StreamId;
  readonly kind: VehicleKind;
  readonly laneIndex?: number;
}

export interface ScenarioConfig {
  readonly id: ScenarioId;
  readonly name: string;
  readonly description: string;
  readonly durationSec: number;
  readonly trainStartDistanceM: number;
  readonly trainSpeedKmh: number;
  readonly trainLengthM: number;
  readonly sensorOnline: boolean;
  readonly shuntingPlan: ShuntingPlan | null;
  readonly spawns: readonly VehicleSpawn[];
}

export interface RuntimeParams {
  readonly trainSpeedKmh: number;
  readonly clearanceWindowSec: number;
  readonly recoveryHoldSec: number;
}

export interface WorldMetrics {
  readonly vehiclesInTrackZoneAtGateClose: number;
  readonly vehiclesInBufferAtGateClose: number;
  readonly vehiclesInTrapZoneAtGateClose: number;
  readonly oppositeBlockedSec: number;
  readonly oppositeStoppedVehicles: number;
  readonly oppositeStoppedVehicleIds: readonly string[];
  readonly leftTurnAvgDelaySec: number;
  readonly leftTurnTotalWaitSec: number;
  readonly leftTurnTrackedIds: readonly string[];
  readonly minGreenCountdownObservedSec: number | null;
  readonly minYellowObservedSec: number | null;
  readonly usedLocalFallback: boolean;
  readonly gateCloseCount: number;
}

export interface WorldState {
  readonly mode: ControlMode;
  readonly scenario: ScenarioConfig;
  readonly timeSec: number;
  readonly train: TrainState;
  readonly prediction: PredictionOutput;
  readonly barrier: BarrierState;
  readonly signal: SignalState;
  readonly vehicles: readonly Vehicle[];
  readonly spawnCount: number;
  readonly predictorConfig: PredictorConfig;
  readonly signalConfig: SignalConfig;
}

export interface ComparisonState {
  readonly scenario: ScenarioConfig;
  readonly params: RuntimeParams;
  readonly baseline: WorldState;
  readonly solution: WorldState;
  readonly baselineMetrics: WorldMetrics;
  readonly solutionMetrics: WorldMetrics;
}
