import { describe, expect, it } from 'vitest';
import {
  WORLD_GEOMETRY,
  getCellBounds,
  getVehicleCorridorInterval,
  isVehicleBlockingCrossA,
  isVehicleInBoxA,
} from '../src/core/geometry';
import type { Vehicle } from '../src/core/types';

function makeVehicle(overrides: Partial<Vehicle>): Vehicle {
  return {
    id: 'v1',
    kind: 'car',
    stream: 'MAIN_EB',
    laneIndex: 1,
    lengthM: 4.5,
    widthM: 1.9,
    x: 30,
    y: 60.5,
    headingRad: 0,
    speedMps: 0,
    maxSpeedMps: 10,
    committedA: false,
    committedB: false,
    waitedSec: 0,
    hasStopped: true,
    blockedInBoxA: false,
    ...overrides,
  };
}

describe('two-intersection corridor geometry', () => {
  it('splits the 100m link A->B into 10 cells of 10m across dual cameras <= 50m each', () => {
    expect(WORLD_GEOMETRY.linkLengthM).toBe(100);
    expect(WORLD_GEOMETRY.cellCount).toBe(10);
    const cell0 = getCellBounds(0);
    const cell4 = getCellBounds(4);
    const cell5 = getCellBounds(5);
    const cell9 = getCellBounds(9);

    expect(cell0).toEqual({ minX: 54, maxX: 64, cameraZone: 'CAMERA_A_EXIT' });
    expect(cell4).toEqual({ minX: 94, maxX: 104, cameraZone: 'CAMERA_A_EXIT' });
    expect(cell5).toEqual({ minX: 104, maxX: 114, cameraZone: 'CAMERA_B_ENTRY' });
    expect(cell9).toEqual({ minX: 144, maxX: 154, cameraZone: 'CAMERA_B_ENTRY' });
    expect(cell4.maxX - cell0.minX).toBeLessThanOrEqual(50);
    expect(cell9.maxX - cell5.minX).toBeLessThanOrEqual(50);
  });

  it('detects stalled MAIN_EB vehicle inside box A as blocking cross street A', () => {
    const behindStop = makeVehicle({ x: 33, speedMps: 0 });
    expect(isVehicleInBoxA(behindStop)).toBe(false);
    expect(isVehicleBlockingCrossA(behindStop)).toBe(false);

    const stalledInBox = makeVehicle({ x: 47, lengthM: 10.5, kind: 'bus', speedMps: 0.1 });
    expect(isVehicleInBoxA(stalledInBox)).toBe(true);
    expect(isVehicleBlockingCrossA(stalledInBox)).toBe(true);

    const movingFastThroughBox = makeVehicle({ x: 47, speedMps: 7.5, hasStopped: false });
    expect(isVehicleInBoxA(movingFastThroughBox)).toBe(true);
    expect(isVehicleBlockingCrossA(movingFastThroughBox)).toBe(false);
  });

  it('computes corridor span only for MAIN_EB vehicles overlapping [54, 154]', () => {
    const onLink = makeVehicle({ x: 80, lengthM: 4.5 });
    expect(getVehicleCorridorInterval(onLink)).toEqual({ tailX: 75.5, noseX: 80 });
    expect(getVehicleCorridorInterval(makeVehicle({ stream: 'A_CROSS_SB', x: 41, y: 50 }))).toBeNull();
  });
});
