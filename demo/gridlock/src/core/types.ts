export type PhaseLampState = 'GREEN_FREE' | 'GREEN_COUNTDOWN' | 'YELLOW' | 'RED';

export type ControlMode = 'BASELINE' | 'SOLUTION';

export type ScenarioId = 'peak-corridor' | 'camera-offline' | 'heavy-surge';

export type VehicleKind = 'motorbike' | 'car' | 'bus';

export type StreamId =
  | 'MAIN_EB'
  | 'MAIN_WB'
  | 'A_CROSS_SB'
  | 'A_CROSS_NB'
  | 'B_CROSS_SB'
  | 'B_CROSS_NB';

export type CameraZone = 'CAMERA_A_EXIT' | 'CAMERA_B_ENTRY';

export type SignalAxis = 'MAIN' | 'CROSS';

export type PendingSwitchReason =
  | 'NONE'
  | 'FIXED_CYCLE'
  | 'PWBP_SPILLBACK'
  | 'PWBP_DISCHARGE'
  | 'MAX_GREEN';

export const CELL_WEIGHTS: readonly number[] = [
  3.0, 2.6, 2.2, 1.9, 1.6, 1.35, 1.15, 1.0, 0.85, 0.75,
] as const;

export const MANDATORY_GREEN_COUNTDOWN_SEC = 8;
export const MANDATORY_YELLOW_SEC = 3;
export const MANDATORY_ALL_RED_SEC = 2;
export const RED_PRE_GREEN_COUNTDOWN_SEC = 8;
export const GREEN_TAIL_RED_TRIGGER_SEC = 3;

export interface OccupancyCell {
  readonly index: number;
  readonly minX: number;
  readonly maxX: number;
  readonly cameraZone: CameraZone;
  readonly weight: number;
  readonly occupancyRatio: number;
}

export interface OccupancyReading {
  readonly cells: readonly OccupancyCell[];
  readonly weightedQueue: number;
  readonly normalizedPressure: number;
  readonly cameraAExitOccupancy: number;
  readonly cameraBEntryOccupancy: number;
  readonly queueLengthM: number;
  readonly cameraOnline: boolean;
  readonly advisoryNoEntry: boolean;
}

export interface OccupancyConfig {
  readonly cellWeights: readonly number[];
  readonly corridorWidthM: number;
  readonly triggerPressure: number;
  readonly releasePressure: number;
  readonly advisoryExitCellThreshold: number;
  readonly downstreamDischargeTrigger: number;
}

export interface SignalConfig {
  readonly greenCountdownSec: number;
  readonly yellowSec: number;
  readonly allRedSec: number;
  readonly redPreGreenCountdownSec: number;
  readonly minMainGreenSec: number;
  readonly maxMainGreenSec: number;
  readonly minCrossGreenSec: number;
  readonly maxCrossGreenSec: number;
  readonly baselineMainGreenSec: number;
  readonly baselineCrossGreenSec: number;
  readonly baselineBMainGreenSec: number;
  readonly baselineBCrossGreenSec: number;
  readonly bInitialRedHoldSec: number;
}

export interface IntersectionSignalState {
  readonly mainLamp: PhaseLampState;
  readonly crossLamp: PhaseLampState;
  readonly phaseElapsedSec: number;
  readonly phaseRemainingSec: number;
  readonly allRedNextAxis: SignalAxis | null;
  readonly mainRedCountdownSec: number | null;
  readonly crossRedCountdownSec: number | null;
  readonly pendingSwitchReason: PendingSwitchReason;
  readonly holdMainRedBySpillback: boolean;
  readonly completedGreenCountdownSec: number | null;
  readonly completedYellowSec: number | null;
  readonly completedAllRedSec: number | null;
  readonly failsafeFallbackActive: boolean;
}

export interface CorridorSignalState {
  readonly nodeA: IntersectionSignalState;
  readonly nodeB: IntersectionSignalState;
}

export interface Vehicle {
  readonly id: string;
  readonly kind: VehicleKind;
  readonly stream: StreamId;
  readonly laneIndex: number;
  readonly lengthM: number;
  readonly widthM: number;
  readonly x: number;
  readonly y: number;
  readonly headingRad: number;
  readonly speedMps: number;
  readonly maxSpeedMps: number;
  readonly committedA: boolean;
  readonly committedB: boolean;
  readonly waitedSec: number;
  readonly hasStopped: boolean;
  readonly blockedInBoxA: boolean;
}

export interface SpawnEvent {
  readonly timeSec: number;
  readonly stream: StreamId;
  readonly kind: VehicleKind;
  readonly laneIndex: number;
}

export interface ScenarioConfig {
  readonly id: ScenarioId;
  readonly durationSec: number;
  readonly cameraOnline: boolean;
  readonly spawnSchedule: readonly SpawnEvent[];
}

export interface WorldMetrics {
  readonly gridlockSec: number;
  readonly peakVehiclesTrappedInBoxA: number;
  readonly currentVehiclesInBoxA: number;
  readonly p95QueueLengthM: number;
  readonly queueSamplesM: readonly number[];
  readonly peakOccupancyPct: number;
  readonly crossAThroughput: number;
  readonly crossAStoppedVehicles: number;
  readonly avgDelaySec: number;
  readonly completedVehicles: number;
  readonly minGreenCountdownObservedSec: number | null;
  readonly minYellowObservedSec: number | null;
  readonly minAllRedObservedSec: number | null;
}

export interface WorldState {
  readonly mode: ControlMode;
  readonly timeSec: number;
  readonly scenario: ScenarioConfig;
  readonly vehicles: readonly Vehicle[];
  readonly nextSpawnIndex: number;
  readonly occupancy: OccupancyReading;
  readonly signal: CorridorSignalState;
}

export interface ComparisonState {
  readonly scenario: ScenarioConfig;
  readonly baseline: WorldState;
  readonly solution: WorldState;
  readonly baselineMetrics: WorldMetrics;
  readonly solutionMetrics: WorldMetrics;
}
