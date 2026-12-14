import { describe, expect, it } from 'vitest';
import { createInitialWorld, stepWorld } from '../src/core/simulationEngine';
import { WORLD_GEOMETRY } from '../src/core/geometry';
import type { ScenarioConfig } from '../src/core/types';

const minimalScenario: ScenarioConfig = {
  id: 'peak-standard',
  name: 'Test',
  description: 'Test scenario',
  durationSec: 90,
  trainStartDistanceM: 750,
  trainSpeedKmh: 54,
  trainLengthM: 120,
  sensorOnline: true,
  shuntingPlan: null,
  spawns: [
    { timeSec: 0, stream: 'NB_LEFT', kind: 'car' },
    { timeSec: 5, stream: 'NB_LEFT', kind: 'truck' },
    { timeSec: 8, stream: 'SB_STRAIGHT', kind: 'car', laneIndex: 0 },
  ],
};

describe('simulationEngine', () => {
  // Review Focus #3
  it('test_committed_vehicle_past_stop_line_clears_instead_of_freezing', () => {
    let world = createInitialWorld(minimalScenario, 'SOLUTION');
    // Force car past stop line while signal becomes RED_CLEARANCE and barrier is still OPEN
    const committedCar = {
      id: 'c-committed',
      kind: 'car' as const,
      stream: 'NB_LEFT' as const,
      lengthM: 4.5,
      widthM: 1.9,
      progressM: WORLD_GEOMETRY.stopLineProgressM + 4,
      speedMps: 6,
      maxSpeedMps: 9,
      committed: true,
      waitedSec: 0,
      hasStopped: false,
      pose: { x: 105, y: 70, headingRad: -Math.PI / 2 },
    };
    world = {
      ...world,
      vehicles: [committedCar],
      signal: { ...world.signal, leftTurnLamp: 'RED_CLEARANCE' },
    };

    for (let i = 0; i < 80; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const remaining = world.vehicles.find((v) => v.id === 'c-committed');
    // Must have cleared well past the west barrier (or exited the world)
    expect(
      remaining === undefined ||
        remaining.progressM > WORLD_GEOMETRY.westBarrierProgressM + 10,
    ).toBe(true);
  });

  it('halts SB_STRAIGHT traffic when a stopped NB_LEFT truck protrudes into opposite lanes', () => {
    // Ruling: trainStartDistanceM set to 160m (eta ~10.7s <= 12s) so barrier stays CLOSED during the 3s step loop,
    // and queuedCar occupies the buffer slot ahead of blockingTruck so the truck remains stationary at x~94m.
    let world = createInitialWorld(
      { ...minimalScenario, trainStartDistanceM: 160, spawns: [] },
      'BASELINE',
    );
    const queuedCar = {
      id: 'c-queue',
      kind: 'car' as const,
      stream: 'NB_LEFT' as const,
      lengthM: 4.5,
      widthM: 1.9,
      progressM: WORLD_GEOMETRY.eastBarrierProgressM - 1.5,
      speedMps: 0,
      maxSpeedMps: 9,
      committed: true,
      waitedSec: 3,
      hasStopped: true,
      pose: { x: 75.5, y: 58.5, headingRad: Math.PI },
    };
    const blockingTruck = {
      id: 't-block',
      kind: 'truck' as const,
      stream: 'NB_LEFT' as const,
      lengthM: 12,
      widthM: 2.6,
      progressM: WORLD_GEOMETRY.eastBarrierProgressM - 8.2,
      speedMps: 0,
      maxSpeedMps: 7,
      committed: true,
      waitedSec: 2,
      hasStopped: true,
      pose: { x: 82.2, y: 58.5, headingRad: Math.PI },
    };
    const sbCar = {
      id: 'sb-1',
      kind: 'car' as const,
      stream: 'SB_STRAIGHT' as const,
      lengthM: 4.5,
      widthM: 1.9,
      progressM: 42, // approaching conflict zone y=[50, 72]
      speedMps: 9,
      maxSpeedMps: 10,
      committed: false,
      waitedSec: 0,
      hasStopped: false,
      pose: { x: 95, y: 42, headingRad: Math.PI / 2 },
      laneIndex: 0,
    };
    world = {
      ...world,
      vehicles: [queuedCar, blockingTruck, sbCar],
      barrier: { phase: 'CLOSED', closeRatio: 1, bellFlashing: true },
    };

    for (let i = 0; i < 30; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const updatedSb = world.vehicles.find((v) => v.id === 'sb-1');
    expect(updatedSb).toBeDefined();
    expect(updatedSb!.speedMps).toBeLessThan(0.5);
    expect(updatedSb!.pose.y).toBeLessThan(52);
  });
});
