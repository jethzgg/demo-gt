import type { Pose2D, Vehicle } from './types';

const TURN_CENTER_X = 91.5;
const TURN_CENTER_Y = 74;
const TURN_RADIUS_M = 15.5;
const STOP_LINE_PROGRESS_M = 36;
const TURN_ARC_LENGTH_M = (Math.PI * TURN_RADIUS_M) / 2;
const ARC_END_PROGRESS_M = STOP_LINE_PROGRESS_M + TURN_ARC_LENGTH_M;

export const WORLD_GEOMETRY = {
  worldWidthM: 160,
  worldHeightM: 110,
  ngocHoiMinX: 92,
  ngocHoiMaxX: 116,
  oppositeMinX: 92,
  oppositeMaxX: 104,
  sbLaneXs: [95, 101] as readonly [number, number],
  nbLeftX: 107,
  nbStraightX: 113,
  stopLineY: 74,
  phanTrongTueMinY: 48,
  phanTrongTueMaxY: 62,
  phanTrongTueWestLaneY: 58.5,
  railwayCenterX: 68,
  westBarrierX: 62,
  eastBarrierX: 74,
  trackZoneMinX: 62,
  trackZoneMaxX: 74,
  conflictMinY: 50,
  conflictMaxY: 72,
  turnRadiusM: TURN_RADIUS_M,
  stopLineProgressM: STOP_LINE_PROGRESS_M,
  arcEndProgressM: ARC_END_PROGRESS_M,
  eastBarrierProgressM: ARC_END_PROGRESS_M + (TURN_CENTER_X - 74),
  trackCenterProgressM: ARC_END_PROGRESS_M + (TURN_CENTER_X - 68),
  westBarrierProgressM: ARC_END_PROGRESS_M + (TURN_CENTER_X - 62),
  exitProgressM: ARC_END_PROGRESS_M + TURN_CENTER_X + 16,
} as const;

export function sampleLeftTurnPose(distanceM: number): Pose2D {
  if (distanceM <= STOP_LINE_PROGRESS_M) {
    return {
      x: WORLD_GEOMETRY.nbLeftX,
      y: WORLD_GEOMETRY.worldHeightM - distanceM,
      headingRad: -Math.PI / 2,
    };
  }

  if (distanceM <= ARC_END_PROGRESS_M) {
    const theta = (distanceM - STOP_LINE_PROGRESS_M) / TURN_RADIUS_M;
    return {
      x: TURN_CENTER_X + TURN_RADIUS_M * Math.cos(theta),
      y: TURN_CENTER_Y - TURN_RADIUS_M * Math.sin(theta),
      headingRad: -Math.PI / 2 - theta,
    };
  }

  const westDistance = distanceM - ARC_END_PROGRESS_M;
  return {
    x: TURN_CENTER_X - westDistance,
    y: WORLD_GEOMETRY.phanTrongTueWestLaneY,
    headingRad: Math.PI,
  };
}

function sampleVehicleBodyPoints(vehicle: Vehicle, sampleCount = 9): readonly Pose2D[] {
  const tailProgress = vehicle.progressM - vehicle.lengthM;
  const points: Pose2D[] = [];
  for (let i = 0; i < sampleCount; i += 1) {
    const t = sampleCount === 1 ? 1 : i / (sampleCount - 1);
    const d = tailProgress + t * vehicle.lengthM;
    points.push(sampleLeftTurnPose(d));
  }
  return points;
}

export function isVehicleInTrackZone(vehicle: Vehicle): boolean {
  if (vehicle.stream !== 'NB_LEFT') {
    return false;
  }
  return sampleVehicleBodyPoints(vehicle).some(
    (p) => p.x >= WORLD_GEOMETRY.trackZoneMinX && p.x <= WORLD_GEOMETRY.trackZoneMaxX,
  );
}

export function isVehicleInBufferZone(vehicle: Vehicle): boolean {
  if (vehicle.stream !== 'NB_LEFT') {
    return false;
  }
  return sampleVehicleBodyPoints(vehicle).some(
    (p) =>
      p.x >= WORLD_GEOMETRY.eastBarrierX &&
      p.x <= WORLD_GEOMETRY.ngocHoiMinX &&
      p.y >= WORLD_GEOMETRY.phanTrongTueMinY &&
      p.y <= WORLD_GEOMETRY.phanTrongTueMaxY + 4,
  );
}

export function isVehicleBlockingOpposite(vehicle: Vehicle): boolean {
  if (vehicle.stream !== 'NB_LEFT' || vehicle.speedMps >= 0.5) {
    return false;
  }
  return sampleVehicleBodyPoints(vehicle).some(
    (p) =>
      p.x >= WORLD_GEOMETRY.oppositeMinX &&
      p.x <= WORLD_GEOMETRY.oppositeMaxX &&
      p.y >= WORLD_GEOMETRY.conflictMinY &&
      p.y <= WORLD_GEOMETRY.conflictMaxY,
  );
}
