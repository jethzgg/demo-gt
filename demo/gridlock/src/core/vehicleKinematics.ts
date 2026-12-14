import { WORLD_GEOMETRY } from './geometry';
import type { PhaseLampState, StreamId, Vehicle, VehicleKind } from './types';

export interface VehicleSpec {
  readonly lengthM: number;
  readonly widthM: number;
  readonly maxSpeedMps: number;
  readonly accelMps2: number;
  readonly decelMps2: number;
  readonly minGapM: number;
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  motorbike: { lengthM: 2.1, widthM: 0.85, maxSpeedMps: 10.5, accelMps2: 3.6, decelMps2: 6.0, minGapM: 1.2 },
  car: { lengthM: 4.5, widthM: 1.9, maxSpeedMps: 9.5, accelMps2: 2.8, decelMps2: 5.5, minGapM: 2.0 },
  bus: { lengthM: 10.5, widthM: 2.55, maxSpeedMps: 7.2, accelMps2: 1.9, decelMps2: 4.5, minGapM: 2.6 },
};

export const STOP_MARGIN_M = 0.4;
const YELLOW_MIN_SAFE_DIST_M = 4.5;
const COMFORT_YELLOW_DECEL_MPS2 = 4.5;
const TIME_HEADWAY_SEC = 1.2;
const CROSS_CLEARANCE_M = 0.8;
const CROSS_BOX_PAD_M = 0.5;

export interface StreamLayout {
  readonly lanes: readonly number[];
  readonly headingRad: number;
  readonly horizontal: boolean;
  readonly reverse: boolean;
  readonly spanM: number;
}

export const STREAM_LAYOUTS: Record<StreamId, StreamLayout> = {
  MAIN_EB: { lanes: WORLD_GEOMETRY.ebLanesY, headingRad: 0, horizontal: true, reverse: false, spanM: 200 },
  MAIN_WB: { lanes: WORLD_GEOMETRY.wbLanesY, headingRad: Math.PI, horizontal: true, reverse: true, spanM: 200 },
  A_CROSS_SB: { lanes: WORLD_GEOMETRY.aCrossSbLanesX, headingRad: Math.PI / 2, horizontal: false, reverse: false, spanM: 110 },
  A_CROSS_NB: { lanes: WORLD_GEOMETRY.aCrossNbLanesX, headingRad: -Math.PI / 2, horizontal: false, reverse: true, spanM: 110 },
  B_CROSS_SB: { lanes: WORLD_GEOMETRY.bCrossSbLanesX, headingRad: Math.PI / 2, horizontal: false, reverse: false, spanM: 110 },
  B_CROSS_NB: { lanes: WORLD_GEOMETRY.bCrossNbLanesX, headingRad: -Math.PI / 2, horizontal: false, reverse: true, spanM: 110 },
};

export function getStreamProgress(vehicle: Vehicle): number {
  const layout = STREAM_LAYOUTS[vehicle.stream];
  const coord = layout.horizontal ? vehicle.x : vehicle.y;
  return layout.reverse ? layout.spanM - coord : coord;
}

export function getStreamCoords(stream: StreamId, laneIndex: number, progressM: number) {
  const layout = STREAM_LAYOUTS[stream];
  const count = layout.lanes.length;
  const lane = ((laneIndex % count) + count) % count;
  const fixedCoord = layout.lanes[lane] ?? layout.lanes[0] ?? 0;
  const moveCoord = layout.reverse ? layout.spanM - progressM : progressM;
  return {
    x: layout.horizontal ? moveCoord : fixedCoord,
    y: layout.horizontal ? fixedCoord : moveCoord,
    headingRad: layout.headingRad,
    lane,
  };
}

export function shouldStopAtSignal(
  lamp: PhaseLampState,
  progressM: number,
  stopLineM: number,
  speedMps: number,
  alreadyCommitted: boolean,
): boolean {
  if (alreadyCommitted || progressM > stopLineM) return false;
  if (lamp === 'RED') return true;
  if (lamp !== 'YELLOW') return false;
  const dist = stopLineM - STOP_MARGIN_M - progressM;
  const safeDist = Math.max(
    YELLOW_MIN_SAFE_DIST_M,
    (speedMps * speedMps) / (2 * COMFORT_YELLOW_DECEL_MPS2),
  );
  return dist >= safeDist;
}

export interface BoxOccupancy {
  readonly busyMainA: boolean;
  readonly busyMainB: boolean;
  readonly busyCrossA: boolean;
  readonly busyCrossB: boolean;
  readonly mainBoxA: readonly Vehicle[];
  readonly mainBoxB: readonly Vehicle[];
}

function getVehicleXSpan(v: Vehicle): readonly [number, number] {
  if (v.stream === 'MAIN_EB') return [v.x - v.lengthM, v.x];
  if (v.stream === 'MAIN_WB') return [v.x, v.x + v.lengthM];
  const half = v.widthM / 2;
  return [v.x - half, v.x + half];
}

function getVehicleYSpan(v: Vehicle): readonly [number, number] {
  if (v.stream === 'A_CROSS_SB' || v.stream === 'B_CROSS_SB') return [v.y - v.lengthM, v.y];
  if (v.stream === 'A_CROSS_NB' || v.stream === 'B_CROSS_NB') return [v.y, v.y + v.lengthM];
  const half = v.widthM / 2;
  return [v.y - half, v.y + half];
}

export function computeBoxOccupancy(allVehicles: readonly Vehicle[]): BoxOccupancy {
  const xMinA = WORLD_GEOMETRY.stopLineAMainX - 0.2;
  const xMaxA = WORLD_GEOMETRY.boxAMaxX + 3.8;
  const xMinB = WORLD_GEOMETRY.stopLineBMainX - 0.2;
  const xMaxB = WORLD_GEOMETRY.boxBMaxX + 3.8;
  const yMin = WORLD_GEOMETRY.stopLineACrossSbY - 0.2;
  const yMax = WORLD_GEOMETRY.stopLineACrossNbY + 0.2;

  let busyMainA = false;
  let busyMainB = false;
  let busyCrossA = false;
  let busyCrossB = false;
  const mainBoxA: Vehicle[] = [];
  const mainBoxB: Vehicle[] = [];

  for (const v of allVehicles) {
    const [yMinV, yMaxV] = getVehicleYSpan(v);
    if (yMaxV <= yMin || yMinV >= yMax) continue;

    const [xMinV, xMaxV] = getVehicleXSpan(v);
    const isMain = v.stream === 'MAIN_EB' || v.stream === 'MAIN_WB';
    if (xMaxV > xMinA && xMinV < xMaxA) {
      if (isMain) {
        busyMainA = true;
        mainBoxA.push(v);
      } else {
        busyCrossA = true;
      }
    }
    if (xMaxV > xMinB && xMinV < xMaxB) {
      if (isMain) {
        busyMainB = true;
        mainBoxB.push(v);
      } else {
        busyCrossB = true;
      }
    }
  }

  return { busyMainA, busyMainB, busyCrossA, busyCrossB, mainBoxA, mainBoxB };
}

export function computeCrossBoxObstacleLimit(
  vehicle: Vehicle,
  progressM: number,
  mainVehiclesInBox: readonly Vehicle[],
): number {
  const halfW = vehicle.widthM / 2 + CROSS_BOX_PAD_M;
  const isSb = vehicle.stream === 'A_CROSS_SB' || vehicle.stream === 'B_CROSS_SB';
  let limit = Number.POSITIVE_INFINITY;

  for (const other of mainVehiclesInBox) {
    const [minX, maxX] = getVehicleXSpan(other);
    if (maxX < vehicle.x - halfW || minX > vehicle.x + halfW) continue;

    const stopBefore = isSb
      ? other.y - other.widthM / 2 - CROSS_CLEARANCE_M
      : WORLD_GEOMETRY.worldHeightM - (other.y + other.widthM / 2 + CROSS_CLEARANCE_M);
    if (progressM <= stopBefore + 0.5) {
      limit = Math.min(limit, stopBefore);
    }
  }
  return limit;
}

export function computeIdmAccel(
  speedMps: number,
  spec: VehicleSpec,
  gapToLeaderTailM: number | null,
  leaderSpeedMps: number,
  signalStopDistM: number | null,
): number {
  const freeAccel = spec.accelMps2 * (1 - Math.pow(Math.max(0, speedMps) / spec.maxSpeedMps, 4));
  const sqrtAB = 2 * Math.sqrt(spec.accelMps2 * spec.decelMps2);
  let interactionTerm = 0;

  if (gapToLeaderTailM !== null) {
    const desiredGap =
      spec.minGapM +
      Math.max(0, speedMps * TIME_HEADWAY_SEC + (speedMps * (speedMps - leaderSpeedMps)) / sqrtAB);
    interactionTerm = Math.max(interactionTerm, Math.pow(desiredGap / Math.max(0.25, gapToLeaderTailM), 2));
  }
  if (signalStopDistM !== null) {
    const desiredStop = 0.5 + Math.max(0, speedMps * 0.9 + (speedMps * speedMps) / sqrtAB);
    interactionTerm = Math.max(interactionTerm, Math.pow(desiredStop / Math.max(0.25, signalStopDistM), 2));
  }
  return Math.max(-spec.decelMps2 * 1.4, freeAccel - spec.accelMps2 * interactionTerm);
}
