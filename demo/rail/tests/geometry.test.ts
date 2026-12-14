import { describe, expect, it } from 'vitest';
import {
  WORLD_GEOMETRY,
  sampleLeftTurnPose,
  isVehicleInTrackZone,
  isVehicleBlockingOpposite,
} from '../src/core/geometry';
import type { Vehicle } from '../src/core/types';

describe('Van Dien intersection geometry', () => {
  it('keeps vehicle behind stop line vertically inside NB left lane without blocking opposite lanes', () => {
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.stopLineProgressM - 1);
    expect(pose.x).toBeCloseTo(107, 1);
    expect(pose.y).toBeGreaterThanOrEqual(WORLD_GEOMETRY.stopLineY);
    const truck: Vehicle = {
      id: 't1',
      kind: 'truck',
      stream: 'NB_LEFT',
      lengthM: 12,
      widthM: 2.6,
      progressM: WORLD_GEOMETRY.stopLineProgressM - 1,
      speedMps: 0,
      maxSpeedMps: 7,
      committed: false,
      waitedSec: 0,
      hasStopped: false,
      pose,
    };
    expect(isVehicleBlockingOpposite(truck)).toBe(false);
  });

  it('detects opposite-lane blockage when a 12m truck stops behind a queued car before east barrier', () => {
    // Nose stopped ~9m behind east barrier x=74 (around x=83), tail extends past x=92 into [92, 104]
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.eastBarrierProgressM - 9);
    const truck: Vehicle = {
      id: 't2',
      kind: 'truck',
      stream: 'NB_LEFT',
      lengthM: 12,
      widthM: 2.6,
      progressM: WORLD_GEOMETRY.eastBarrierProgressM - 9,
      speedMps: 0,
      maxSpeedMps: 7,
      committed: true,
      waitedSec: 4,
      hasStopped: true,
      pose,
    };
    expect(isVehicleBlockingOpposite(truck)).toBe(true);
  });

  it('detects vehicle inside railway track zone between x=62 and x=74', () => {
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.trackCenterProgressM);
    const car: Vehicle = {
      id: 'c1',
      kind: 'car',
      stream: 'NB_LEFT',
      lengthM: 4.5,
      widthM: 1.9,
      progressM: WORLD_GEOMETRY.trackCenterProgressM,
      speedMps: 2,
      maxSpeedMps: 9,
      committed: true,
      waitedSec: 0,
      hasStopped: false,
      pose,
    };
    expect(isVehicleInTrackZone(car)).toBe(true);
  });

  it('does not classify a car stopped 1.5m before east barrier (x=75.5m) as inside track zone', () => {
    const progressM = WORLD_GEOMETRY.eastBarrierProgressM - 1.5;
    const car: Vehicle = {
      id: 'c-front',
      kind: 'car',
      stream: 'NB_LEFT',
      lengthM: 4.5,
      widthM: 1.9,
      progressM,
      speedMps: 0,
      maxSpeedMps: 9,
      committed: true,
      waitedSec: 2,
      hasStopped: true,
      pose: sampleLeftTurnPose(progressM),
    };
    expect(isVehicleInTrackZone(car)).toBe(false);
  });
});
