import { getCellBounds, getVehicleCorridorInterval, WORLD_GEOMETRY } from './geometry';
import {
  CELL_WEIGHTS,
  type OccupancyCell,
  type OccupancyConfig,
  type OccupancyReading,
  type Vehicle,
} from './types';

const PACKING_FACTOR = 0.3;
const QUEUED_SPEED_THRESHOLD_MPS = 1.5;

export const DEFAULT_OCCUPANCY_CONFIG: OccupancyConfig = {
  cellWeights: CELL_WEIGHTS,
  corridorWidthM: 11,
  triggerPressure: 0.34,
  releasePressure: 0.2,
  advisoryExitCellThreshold: 0.45,
  downstreamDischargeTrigger: 0.26,
};

export function measureCorridorOccupancy(
  vehicles: readonly Vehicle[],
  cameraOnline: boolean,
  config: OccupancyConfig = DEFAULT_OCCUPANCY_CONFIG,
): OccupancyReading {
  const effectiveCellAreaM2 =
    WORLD_GEOMETRY.cellLengthM * config.corridorWidthM * PACKING_FACTOR;

  const corridorVehicles = vehicles
    .map((vehicle) => ({
      vehicle,
      interval: getVehicleCorridorInterval(vehicle),
    }))
    .filter(
      (
        entry,
      ): entry is {
        readonly vehicle: Vehicle;
        readonly interval: NonNullable<ReturnType<typeof getVehicleCorridorInterval>>;
      } => entry.interval !== null,
    );

  const cells: OccupancyCell[] = [];
  let weightedQueue = 0;
  let totalWeight = 0;
  let exitOccupancySum = 0;
  let exitCellCount = 0;
  let entryOccupancySum = 0;
  let entryCellCount = 0;

  for (let i = 0; i < WORLD_GEOMETRY.cellCount; i += 1) {
    const bounds = getCellBounds(i);
    let occupiedAreaM2 = 0;

    for (const { vehicle, interval } of corridorVehicles) {
      const overlapX = Math.max(
        0,
        Math.min(interval.noseX, bounds.maxX) - Math.max(interval.tailX, bounds.minX),
      );
      if (overlapX > 0) {
        occupiedAreaM2 += overlapX * vehicle.widthM;
      }
    }

    const occupancyRatio = Math.min(1, occupiedAreaM2 / Math.max(1, effectiveCellAreaM2));
    const weight = config.cellWeights[i] ?? 1;
    weightedQueue += weight * occupancyRatio;
    totalWeight += weight;

    if (bounds.cameraZone === 'CAMERA_A_EXIT') {
      exitOccupancySum += occupancyRatio;
      exitCellCount += 1;
    } else {
      entryOccupancySum += occupancyRatio;
      entryCellCount += 1;
    }

    cells.push({
      index: i,
      minX: bounds.minX,
      maxX: bounds.maxX,
      cameraZone: bounds.cameraZone,
      weight,
      occupancyRatio,
    });
  }

  const normalizedPressure = totalWeight > 0 ? weightedQueue / totalWeight : 0;
  const cameraAExitOccupancy = exitCellCount > 0 ? exitOccupancySum / exitCellCount : 0;
  const cameraBEntryOccupancy = entryCellCount > 0 ? entryOccupancySum / entryCellCount : 0;

  let minSlowTailX: number = WORLD_GEOMETRY.stopLineBMainX;
  let hasSlowVehicle = false;
  for (const { vehicle, interval } of corridorVehicles) {
    if (vehicle.speedMps < QUEUED_SPEED_THRESHOLD_MPS) {
      hasSlowVehicle = true;
      const clampedTailX = Math.max(WORLD_GEOMETRY.linkMinX, interval.tailX);
      if (clampedTailX < minSlowTailX) {
        minSlowTailX = clampedTailX;
      }
    }
  }

  const queueLengthM = hasSlowVehicle
    ? Math.max(0, WORLD_GEOMETRY.stopLineBMainX - minSlowTailX)
    : 0;

  const firstCellOccupancy = cells[0]?.occupancyRatio ?? 0;
  const advisoryNoEntry =
    cameraOnline &&
    (firstCellOccupancy >= config.advisoryExitCellThreshold ||
      normalizedPressure >= config.triggerPressure);

  return {
    cells,
    weightedQueue,
    normalizedPressure,
    cameraAExitOccupancy,
    cameraBEntryOccupancy,
    queueLengthM,
    cameraOnline,
    advisoryNoEntry,
  };
}
