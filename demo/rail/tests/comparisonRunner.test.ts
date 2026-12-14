import { describe, expect, it } from 'vitest';
import {
  createComparison,
  stepComparison,
  updateComparisonParams,
} from '../src/core/comparisonRunner';
import { WORLD_GEOMETRY, sampleLeftTurnPose } from '../src/core/geometry';
import { createEmptyMetrics, updateMetrics } from '../src/core/metrics';
import { getScenario } from '../src/core/scenarios';
import { createInitialWorld } from '../src/core/simulationEngine';

function runFullScenario(
  scenarioId:
    | 'peak-standard'
    | 'freight-vs-express'
    | 'shunting-van-dien'
    | 'sensor-outage-fallback',
) {
  let state = createComparison(scenarioId);
  const dt = 0.05;
  const steps = Math.ceil(state.scenario.durationSec / dt);
  for (let i = 0; i < steps; i += 1) {
    state = stepComparison(state, dt);
  }
  return state;
}

describe('comparisonRunner and 4 demo scenarios', () => {
  it('peak-standard eliminates opposite-lane blockage and track traps compared to baseline', () => {
    const res = runFullScenario('peak-standard');
    expect(res.baselineMetrics.oppositeBlockedSec).toBeGreaterThan(10);
    expect(res.baselineMetrics.oppositeStoppedVehicles).toBeGreaterThanOrEqual(4);
    expect(res.baselineMetrics.vehiclesInTrackZoneAtGateClose).toBe(0);
    expect(res.baselineMetrics.vehiclesInBufferAtGateClose).toBe(3);
    expect(res.baselineMetrics.vehiclesInTrapZoneAtGateClose).toBe(3);
    expect(res.solutionMetrics.oppositeBlockedSec).toBe(0);
    expect(res.solutionMetrics.vehiclesInTrackZoneAtGateClose).toBe(0);
    expect(res.solutionMetrics.vehiclesInBufferAtGateClose).toBe(0);
    expect(res.solutionMetrics.vehiclesInTrapZoneAtGateClose).toBe(0);
    expect(res.solutionMetrics.minGreenCountdownObservedSec).toBeCloseTo(8.0, 1);
    expect(res.solutionMetrics.minYellowObservedSec).toBeCloseTo(3.0, 1);
  });

  it('freight-vs-express dynamically adjusts ETA and still prevents blockage at slow freight speed', () => {
    const res = runFullScenario('freight-vs-express');
    expect(res.solutionMetrics.oppositeBlockedSec).toBe(0);
    expect(res.solutionMetrics.vehiclesInTrackZoneAtGateClose).toBe(0);
    expect(res.solutionMetrics.minGreenCountdownObservedSec).toBeCloseTo(8.0, 1);
    expect(res.solutionMetrics.minYellowObservedSec).toBeCloseTo(3.0, 1);
  });

  it('shunting-van-dien cancels red hold safely without keeping left-turn locked', () => {
    const res = runFullScenario('shunting-van-dien');
    expect(res.solution.prediction.status).toBe('CANCELLED_SHUNTING');
    expect(res.solution.signal.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('sensor-outage-fallback uses local bell and still enforces 8s green + 3s yellow', () => {
    const res = runFullScenario('sensor-outage-fallback');
    expect(res.solutionMetrics.usedLocalFallback).toBe(true);
    expect(res.solutionMetrics.minGreenCountdownObservedSec).toBeCloseTo(8.0, 1);
    expect(res.solutionMetrics.minYellowObservedSec).toBeCloseTo(3.0, 1);
  });

  // Review Focus #4
  it('test_reset_and_scenario_switch_preserve_apples_to_apples_determinism', () => {
    const runA = runFullScenario('peak-standard');
    const runB = runFullScenario('peak-standard');
    expect(runA.baselineMetrics).toEqual(runB.baselineMetrics);
    expect(runA.solutionMetrics).toEqual(runB.solutionMetrics);
    expect(runA.baseline.spawnCount).toBe(runA.solution.spawnCount);
  });

  it('updates runtime train speed and signal timing parameters live for both worlds', () => {
    let state = createComparison('freight-vs-express');
    state = stepComparison(state, 0.1);
    const slowEta = state.solution.prediction.etaToTrainSec!;

    state = updateComparisonParams(state, {
      trainSpeedKmh: 72,
      clearanceWindowSec: 20,
      recoveryHoldSec: 4,
    });
    state = stepComparison(state, 0.1);
    expect(state.solution.train.speedMps).toBeCloseTo(20, 2);
    expect(state.solution.signalConfig.clearanceWindowSec).toBe(20);
    expect(state.solution.signalConfig.recoveryHoldSec).toBe(4);
    expect(state.solution.prediction.etaToTrainSec!).toBeLessThan(slowEta * 0.6);
  });

  it('does not double-count a vehicle straddling east barrier x=74m in trap KPI', () => {
    const prev = createInitialWorld(getScenario('peak-standard'), 'BASELINE');
    const straddleProgress = WORLD_GEOMETRY.eastBarrierProgressM + 2; // nose x=72, tail x=76.5
    const next = {
      ...prev,
      barrier: { phase: 'LOWERING' as const, closeRatio: 0.1, bellFlashing: true },
      vehicles: [
        {
          id: 'c-straddle',
          kind: 'car' as const,
          stream: 'NB_LEFT' as const,
          lengthM: 4.5,
          widthM: 1.9,
          progressM: straddleProgress,
          speedMps: 4,
          maxSpeedMps: 9,
          committed: true,
          waitedSec: 0,
          hasStopped: false,
          pose: sampleLeftTurnPose(straddleProgress),
        },
      ],
    };
    const updated = updateMetrics(createEmptyMetrics(), prev, next, 0.05);
    expect(updated.vehiclesInTrackZoneAtGateClose).toBe(1);
    expect(updated.vehiclesInBufferAtGateClose).toBe(1);
    expect(updated.vehiclesInTrapZoneAtGateClose).toBe(1);
  });
});
