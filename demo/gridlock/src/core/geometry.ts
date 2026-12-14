import type { CameraZone, Vehicle } from './types';

export const WORLD_GEOMETRY = {
  worldWidthM: 200,
  worldHeightM: 110,
  mainRoadMinY: 44,
  mainRoadMaxY: 66,
  mainCenterY: 55,
  ebLanesY: [57.3, 60.5, 63.7] as const,
  wbLanesY: [46.8, 51.8] as const,
  boxAMinX: 38,
  boxAMaxX: 54,
  stopLineAMainX: 34.5,
  stopLineACrossSbY: 40.5,
  stopLineACrossNbY: 69.5,
  linkMinX: 54,
  linkMaxX: 154,
  linkLengthM: 100,
  cellCount: 10,
  cellLengthM: 10,
  cameraSplitX: 104,
  boxBMinX: 158,
  boxBMaxX: 174,
  stopLineBMainX: 154,
  stopLineBCrossSbY: 40.5,
  stopLineBCrossNbY: 69.5,
  aCrossSbLanesX: [40.5, 43.6] as const,
  aCrossNbLanesX: [48.4, 51.5] as const,
  bCrossSbLanesX: [160.5, 163.6] as const,
  bCrossNbLanesX: [168.4, 171.5] as const,
} as const;

export interface CellBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly cameraZone: CameraZone;
}

export interface CorridorInterval {
  readonly tailX: number;
  readonly noseX: number;
}

export function getCellBounds(cellIndex: number): CellBounds {
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= WORLD_GEOMETRY.cellCount) {
    throw new RangeError(`cellIndex must be an integer in [0, ${WORLD_GEOMETRY.cellCount - 1}]`);
  }
  const minX = WORLD_GEOMETRY.linkMinX + cellIndex * WORLD_GEOMETRY.cellLengthM;
  const maxX = minX + WORLD_GEOMETRY.cellLengthM;
  const cameraZone: CameraZone =
    minX < WORLD_GEOMETRY.cameraSplitX ? 'CAMERA_A_EXIT' : 'CAMERA_B_ENTRY';
  return { minX, maxX, cameraZone };
}

export function getVehicleCorridorInterval(vehicle: Vehicle): CorridorInterval | null {
  if (vehicle.stream !== 'MAIN_EB') {
    return null;
  }
  const tailX = vehicle.x - vehicle.lengthM;
  const noseX = vehicle.x;
  if (noseX <= WORLD_GEOMETRY.linkMinX || tailX >= WORLD_GEOMETRY.linkMaxX) {
    return null;
  }
  return { tailX, noseX };
}

export function isVehicleInBoxA(vehicle: Vehicle): boolean {
  if (vehicle.stream !== 'MAIN_EB') {
    return false;
  }
  const tailX = vehicle.x - vehicle.lengthM;
  const noseX = vehicle.x;
  return noseX > WORLD_GEOMETRY.boxAMinX && tailX < WORLD_GEOMETRY.boxAMaxX;
}

export function isVehicleBlockingCrossA(vehicle: Vehicle): boolean {
  return isVehicleInBoxA(vehicle) && vehicle.speedMps < 0.6;
}
