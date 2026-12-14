import { describe, expect, it } from 'vitest';
import { createComparison, stepComparison } from '../src/core/comparisonRunner';

describe('gridlock side-by-side comparisonRunner', () => {
  it('runs deterministic apples-to-apples comparison where SOLUTION prevents box-A gridlock and keeps 8s+3s invariant', () => {
    let state = createComparison('peak-corridor');
    const totalSteps = Math.round(state.scenario.durationSec / 0.1);
    for (let i = 0; i < totalSteps; i += 1) {
      state = stepComparison(state, 0.1);
    }

    // Baseline suffers real gridlock in Intersection A
    expect(state.baselineMetrics.gridlockSec).toBeGreaterThan(8);
    expect(state.baselineMetrics.peakVehiclesTrappedInBoxA).toBeGreaterThanOrEqual(2);
    expect(state.baselineMetrics.p95QueueLengthM).toBeGreaterThan(75);

    // Solution eliminates box-A gridlock and honors mandatory 8s green + 3s yellow -> RED
    expect(state.solutionMetrics.gridlockSec).toBe(0);
    expect(state.solutionMetrics.peakVehiclesTrappedInBoxA).toBe(0);
    expect(state.solutionMetrics.crossAThroughput).toBeGreaterThan(
      state.baselineMetrics.crossAThroughput,
    );
    expect(state.solutionMetrics.minGreenCountdownObservedSec).toBeGreaterThanOrEqual(7.9);
    expect(state.solutionMetrics.minYellowObservedSec).toBeGreaterThanOrEqual(2.9);
    expect(state.solutionMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);
    expect(state.baselineMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);
  });

  it('produces identical results across repeated fresh runs', () => {
    let a = createComparison('peak-corridor');
    let b = createComparison('peak-corridor');
    for (let i = 0; i < 400; i += 1) {
      a = stepComparison(a, 0.1);
      b = stepComparison(b, 0.1);
    }
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);
  });

  it('counts gridlockSec during crossLamp GREEN_COUNTDOWN as well as GREEN_FREE', () => {
    let state = createComparison('peak-corridor');
    let sawCrossCountdownWithTrapped = false;
    let gridlockDuringCountdown = 0;
    const totalSteps = Math.round(state.scenario.durationSec / 0.1);
    for (let i = 0; i < totalSteps; i += 1) {
      const prevGridlock = state.baselineMetrics.gridlockSec;
      state = stepComparison(state, 0.1);
      const crossLamp = state.baseline.signal.nodeA.crossLamp;
      const trapped = state.baseline.vehicles.some((v) => v.stream === 'MAIN_EB' && v.blockedInBoxA);
      if (crossLamp === 'GREEN_COUNTDOWN' && trapped) {
        sawCrossCountdownWithTrapped = true;
        gridlockDuringCountdown += state.baselineMetrics.gridlockSec - prevGridlock;
      }
    }
    if (sawCrossCountdownWithTrapped) {
      expect(gridlockDuringCountdown).toBeGreaterThan(0);
    }
    expect(state.solutionMetrics.gridlockSec).toBe(0);
  });

  it('runs camera-offline failsafe and heavy-surge scenarios while preserving 8-3-2 safety', () => {
    let offline = createComparison('camera-offline');
    for (let i = 0; i < Math.round(offline.scenario.durationSec / 0.1); i += 1) {
      offline = stepComparison(offline, 0.1);
    }
    expect(offline.solution.signal.nodeA.failsafeFallbackActive).toBe(true);
    expect(offline.solutionMetrics.minGreenCountdownObservedSec).toBeGreaterThanOrEqual(7.9);
    expect(offline.solutionMetrics.minYellowObservedSec).toBeGreaterThanOrEqual(2.9);
    expect(offline.solutionMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);

    let surge = createComparison('heavy-surge');
    for (let i = 0; i < Math.round(surge.scenario.durationSec / 0.1); i += 1) {
      surge = stepComparison(surge, 0.1);
    }
    expect(surge.solutionMetrics.gridlockSec).toBe(0);
    expect(surge.solutionMetrics.minGreenCountdownObservedSec).toBeGreaterThanOrEqual(7.9);
    expect(surge.solutionMetrics.minYellowObservedSec).toBeGreaterThanOrEqual(2.9);
    expect(surge.solutionMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);
  });
});
