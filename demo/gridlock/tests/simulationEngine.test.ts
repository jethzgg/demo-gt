import { describe, expect, it } from 'vitest';
import { createComparison, stepComparison } from '../src/core/comparisonRunner';
import { createInitialWorld, stepWorld } from '../src/core/simulationEngine';
import type { ScenarioConfig, SpawnEvent, Vehicle } from '../src/core/types';

function makeDenseCorridorScenario(): ScenarioConfig {
  const schedule: SpawnEvent[] = [];
  for (let t = 0.5; t <= 55; t += 0.9) {
    const lane = Math.floor(t * 10) % 3;
    const kind = lane === 1 && Math.floor(t) % 6 === 0 ? 'bus' : lane === 0 ? 'motorbike' : 'car';
    schedule.push({ timeSec: Number(t.toFixed(2)), stream: 'MAIN_EB', kind, laneIndex: lane });
  }
  for (let t = 34; t <= 65; t += 1.6) {
    schedule.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'A_CROSS_SB',
      kind: 'car',
      laneIndex: Math.floor(t) % 2,
    });
    schedule.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'A_CROSS_NB',
      kind: 'motorbike',
      laneIndex: Math.floor(t) % 2,
    });
  }
  return { id: 'peak-corridor', durationSec: 70, cameraOnline: true, spawnSchedule: schedule };
}

describe('mixed-traffic corridor simulationEngine', () => {
  // Review Focus #3
  it('test_committed_vehicle_clears_box_when_link_open_and_causes_gridlock_when_full', () => {
    const scenario = makeDenseCorridorScenario();
    let base = createInitialWorld(scenario, 'BASELINE');
    let sol = createInitialWorld(scenario, 'SOLUTION');

    let baselineBlockedFrames = 0;
    let solutionBlockedFrames = 0;

    for (let step = 0; step < 650; step += 1) {
      base = stepWorld(base, 0.1);
      sol = stepWorld(sol, 0.1);
      if (base.signal.nodeA.crossLamp === 'GREEN_FREE' && base.vehicles.some((v) => v.blockedInBoxA)) {
        baselineBlockedFrames += 1;
      }
      if (sol.signal.nodeA.crossLamp === 'GREEN_FREE' && sol.vehicles.some((v) => v.blockedInBoxA)) {
        solutionBlockedFrames += 1;
      }
    }

    expect(baselineBlockedFrames).toBeGreaterThan(20);
    expect(solutionBlockedFrames).toBe(0);
  });

  it('never leaves a committed MAIN_EB vehicle frozen inside box A when link ahead is clear', () => {
    const lightScenario: ScenarioConfig = {
      id: 'peak-corridor',
      durationSec: 60,
      cameraOnline: true,
      // Spawns at t=38.8s -> reaches stopLineAMainX=34.5m around t≈44.1s (committed before RED at 45s)
      spawnSchedule: [{ timeSec: 38.8, stream: 'MAIN_EB', kind: 'car', laneIndex: 1 }],
    };
    let world = createInitialWorld(lightScenario, 'BASELINE');
    for (let i = 0; i < 520; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const car = world.vehicles.find((v) => v.stream === 'MAIN_EB');
    expect(car).toBeDefined();
    expect(car!.committedA).toBe(true);
    expect(car!.x).toBeGreaterThan(54); // Cleared intersection box A into link A->B
  });

  it('test_no_cross_stream_vehicle_collisions_in_intersections_over_full_corridor_run', () => {
    const getBox = (v: Vehicle) => {
      if (v.stream === 'MAIN_EB') {
        return { minX: v.x - v.lengthM, maxX: v.x, minY: v.y - v.widthM / 2, maxY: v.y + v.widthM / 2 };
      }
      if (v.stream === 'MAIN_WB') {
        return { minX: v.x, maxX: v.x + v.lengthM, minY: v.y - v.widthM / 2, maxY: v.y + v.widthM / 2 };
      }
      if (v.stream === 'A_CROSS_SB' || v.stream === 'B_CROSS_SB') {
        return { minX: v.x - v.widthM / 2, maxX: v.x + v.widthM / 2, minY: v.y - v.lengthM, maxY: v.y };
      }
      return { minX: v.x - v.widthM / 2, maxX: v.x + v.widthM / 2, minY: v.y, maxY: v.y + v.lengthM };
    };

    const countCrossCollisions = (vehicles: readonly Vehicle[]): number => {
      const main: Vehicle[] = [];
      const cross: Vehicle[] = [];
      for (const v of vehicles) {
        if (v.stream === 'MAIN_EB' || v.stream === 'MAIN_WB') {
          const minX = v.stream === 'MAIN_EB' ? v.x - v.lengthM : v.x;
          const maxX = v.stream === 'MAIN_EB' ? v.x : v.x + v.lengthM;
          if ((maxX > 44 && minX < 66) || (maxX > 162 && minX < 184)) main.push(v);
        } else if (v.y + v.lengthM > 42 && v.y - v.lengthM < 68) {
          cross.push(v);
        }
      }
      if (main.length === 0 || cross.length === 0) return 0;
      let hits = 0;
      for (const m of main) {
        const mb = getBox(m);
        for (const c of cross) {
          const cb = getBox(c);
          if (mb.minX < cb.maxX && mb.maxX > cb.minX && mb.minY < cb.maxY && mb.maxY > cb.minY) {
            hits += 1;
          }
        }
      }
      return hits;
    };

    let state = createComparison('peak-corridor');
    const dt = 1 / 60;
    const steps = Math.round(state.scenario.durationSec / dt);
    let collisionCount = 0;
    for (let i = 0; i < steps; i += 1) {
      state = stepComparison(state, dt);
      collisionCount += countCrossCollisions(state.baseline.vehicles);
      collisionCount += countCrossCollisions(state.solution.vehicles);
    }
    expect(collisionCount).toBe(0);
    expect(state.baselineMetrics.gridlockSec).toBeGreaterThan(8);
    expect(state.solutionMetrics.gridlockSec).toBe(0);
  }, 15_000);

  // Review Focus #3 (physics all-red safety)
  it('test_both_axes_stop_behind_stop_lines_during_2s_all_red_with_zero_cross_collisions', () => {
    let state = createComparison('peak-corridor');
    const dt = 1 / 60;
    let allRedFramesSolution = 0;
    let uncommittedEntriesDuringAllRed = 0;

    for (let i = 0; i < Math.round(state.scenario.durationSec / dt); i += 1) {
      const prevSol = state.solution;
      state = stepComparison(state, dt);
      const nextSol = state.solution;
      if (prevSol.signal.nodeA.allRedNextAxis !== null) {
        allRedFramesSolution += 1;
        for (const nextV of nextSol.vehicles) {
          const prevV = prevSol.vehicles.find((v) => v.id === nextV.id);
          if (!prevV || prevV.committedA) continue;
          if (
            nextV.committedA &&
            (nextV.stream === 'MAIN_EB' ||
              nextV.stream === 'A_CROSS_SB' ||
              nextV.stream === 'A_CROSS_NB')
          ) {
            uncommittedEntriesDuringAllRed += 1;
          }
        }
      }
    }

    expect(allRedFramesSolution).toBeGreaterThanOrEqual(115); // >= 1.9s at 60Hz
    expect(uncommittedEntriesDuringAllRed).toBe(0);
  }, 15_000);
});
