import { describe, expect, it } from 'vitest';
import { DEFAULT_OCCUPANCY_CONFIG, measureCorridorOccupancy } from '../src/core/occupancySensor';
import type { Vehicle } from '../src/core/types';

function makeEbVehicle(
  id: string,
  kind: 'motorbike' | 'car' | 'bus',
  x: number,
  laneIndex: number,
): Vehicle {
  const dims =
    kind === 'motorbike'
      ? { l: 2.1, w: 0.85 }
      : kind === 'car'
        ? { l: 4.5, w: 1.9 }
        : { l: 10.5, w: 2.55 };
  return {
    id,
    kind,
    stream: 'MAIN_EB',
    laneIndex,
    lengthM: dims.l,
    widthM: dims.w,
    x,
    y: 57.3 + laneIndex * 3.2,
    headingRad: 0,
    speedMps: 0,
    maxSpeedMps: 10,
    committedA: true,
    committedB: false,
    waitedSec: 1,
    hasStopped: true,
    blockedInBoxA: false,
  };
}

describe('dual-camera Area Occupancy and PWBP pressure', () => {
  it('assigns strictly higher PWBP pressure when the same vehicles sit near A exit vs B stop line', () => {
    const nearB = [
      makeEbVehicle('b1', 'bus', 153, 1),
      makeEbVehicle('c1', 'car', 151, 2),
      makeEbVehicle('m1', 'motorbike', 152, 0),
    ];
    const nearA = [
      makeEbVehicle('b2', 'bus', 63, 1),
      makeEbVehicle('c2', 'car', 61, 2),
      makeEbVehicle('m2', 'motorbike', 62, 0),
    ];

    const rNearB = measureCorridorOccupancy(nearB, true, DEFAULT_OCCUPANCY_CONFIG);
    const rNearA = measureCorridorOccupancy(nearA, true, DEFAULT_OCCUPANCY_CONFIG);

    expect(rNearA.weightedQueue).toBeGreaterThan(rNearB.weightedQueue * 2.5);
    expect(rNearA.cameraAExitOccupancy).toBeGreaterThan(0);
    expect(rNearB.cameraBEntryOccupancy).toBeGreaterThan(0);
  });

  it('captures non-lane motorcycle clustering across sub-lanes via area occupancy rho_k in [0, 1]', () => {
    const cluster = Array.from({ length: 12 }, (_, idx) =>
      makeEbVehicle(`m-${idx}`, 'motorbike', 146 + (idx % 4) * 2.2, idx % 3),
    );
    const reading = measureCorridorOccupancy(cluster, true, DEFAULT_OCCUPANCY_CONFIG);
    expect(reading.cells[9]?.occupancyRatio).toBeGreaterThan(0.15);
    expect(reading.cells[9]?.occupancyRatio).toBeLessThanOrEqual(1);
    expect(reading.queueLengthM).toBeGreaterThanOrEqual(8);
  });

  it('reports cameraOnline=false cleanly without triggering false advisory when sensor is offline', () => {
    const reading = measureCorridorOccupancy([makeEbVehicle('b1', 'bus', 62, 1)], false);
    expect(reading.cameraOnline).toBe(false);
    expect(reading.advisoryNoEntry).toBe(false);
  });
});
