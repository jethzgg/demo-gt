import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SIGNAL_CONFIG,
  createInitialSignal,
  stepSignalController,
} from '../src/core/signalController';
import type { BarrierState, PredictionOutput } from '../src/core/types';

const openBarrier: BarrierState = { phase: 'OPEN', closeRatio: 0, bellFlashing: false };
const closedBarrier: BarrierState = { phase: 'CLOSED', closeRatio: 1, bellFlashing: true };

describe('signalController safety invariants', () => {
  it('always runs 8s GREEN_COUNTDOWN then 3s YELLOW before RED_CLEARANCE', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const pred: PredictionOutput = {
      source: 'UPSTREAM_SENSOR',
      status: 'APPROACHING',
      etaToTrainSec: 54,
      etaToGateStartSec: 34, // <= 8 + 3 + 24 = 35s
    };

    const visited: string[] = [sig.leftTurnLamp];
    let greenCdTime = 0;
    let yellowTime = 0;
    for (let i = 0; i < 150; i += 1) {
      sig = stepSignalController(sig, pred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (visited[visited.length - 1] !== sig.leftTurnLamp) visited.push(sig.leftTurnLamp);
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') greenCdTime += 0.1;
      if (sig.leftTurnLamp === 'YELLOW') yellowTime += 0.1;
    }

    expect(visited).toEqual(['GREEN_FREE', 'GREEN_COUNTDOWN', 'YELLOW', 'RED_CLEARANCE']);
    expect(greenCdTime).toBeCloseTo(8.0, 1);
    expect(yellowTime).toBeCloseTo(3.0, 1);
    expect(sig.straightLamp).toBe('GREEN');
  });

  // Review Focus #1
  it('test_shunting_cancel_mid_countdown_never_jumps_back', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const approaching: PredictionOutput = {
      source: 'UPSTREAM_SENSOR',
      status: 'APPROACHING',
      etaToTrainSec: 50,
      etaToGateStartSec: 30,
    };
    const cancelled: PredictionOutput = {
      source: 'UPSTREAM_SENSOR',
      status: 'CANCELLED_SHUNTING',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };

    // Enter GREEN_COUNTDOWN and run 3s (remaining ~5s)
    for (let i = 0; i < 30; i += 1) {
      sig = stepSignalController(sig, approaching, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.leftTurnLamp).toBe('GREEN_COUNTDOWN');

    // Now shunting cancels alert mid-countdown: countdown MUST stay monotonic and pass YELLOW -> min RED -> GREEN_FREE
    let prevRemaining = sig.phaseRemainingSec;
    const transitions: string[] = [sig.leftTurnLamp];
    for (let i = 0; i < 160; i += 1) {
      sig = stepSignalController(sig, cancelled, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') {
        expect(sig.phaseRemainingSec).toBeLessThanOrEqual(prevRemaining + 1e-6);
        prevRemaining = sig.phaseRemainingSec;
      }
      if (transitions[transitions.length - 1] !== sig.leftTurnLamp) transitions.push(sig.leftTurnLamp);
    }
    expect(transitions).toEqual(['GREEN_COUNTDOWN', 'YELLOW', 'RED_CLEARANCE', 'GREEN_FREE']);
  });

  // Review Focus #2
  it('test_late_fallback_still_enforces_8s_green_and_3s_yellow', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const lateFallback: PredictionOutput = {
      source: 'LOCAL_BELL_FALLBACK',
      status: 'FALLBACK_LOCAL',
      etaToTrainSec: 25,
      etaToGateStartSec: 5,
    };
    const transitions: string[] = [sig.leftTurnLamp];
    let greenCd = 0;
    let yellow = 0;
    for (let i = 0; i < 130; i += 1) {
      const bar = i >= 50 ? closedBarrier : openBarrier;
      sig = stepSignalController(sig, lateFallback, bar, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') greenCd += 0.1;
      if (sig.leftTurnLamp === 'YELLOW') yellow += 0.1;
      if (transitions[transitions.length - 1] !== sig.leftTurnLamp) transitions.push(sig.leftTurnLamp);
    }
    expect(transitions.slice(0, 3)).toEqual(['GREEN_FREE', 'GREEN_COUNTDOWN', 'YELLOW']);
    expect(greenCd).toBeCloseTo(8.0, 1);
    expect(yellow).toBeCloseTo(3.0, 1);
  });

  it('keeps BASELINE left-turn lamp permanently GREEN_FREE without rail preemption', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const pred: PredictionOutput = {
      source: 'UPSTREAM_SENSOR',
      status: 'APPROACHING',
      etaToTrainSec: 30,
      etaToGateStartSec: 10,
    };
    sig = stepSignalController(sig, pred, closedBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'BASELINE');
    expect(sig.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('holds RED_RECOVERY for recoveryHoldSec after barrier reopens before returning to GREEN_FREE', () => {
    let sig: ReturnType<typeof createInitialSignal> = {
      ...createInitialSignal(DEFAULT_SIGNAL_CONFIG),
      leftTurnLamp: 'RED_GATE_CLOSED',
      phaseElapsedSec: 20,
      phaseRemainingSec: 0,
      redTotalElapsedSec: 40,
    };
    const clearPred: PredictionOutput = {
      source: 'NONE',
      status: 'CLEAR',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };
    sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.leftTurnLamp).toBe('RED_RECOVERY');
    for (let i = 0; i < 65; i += 1) {
      sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('never turns GREEN_FREE while barrier is active even past maxRedHoldSec, and recovers once barrier opens', () => {
    let sig: ReturnType<typeof createInitialSignal> = {
      ...createInitialSignal(DEFAULT_SIGNAL_CONFIG),
      leftTurnLamp: 'RED_GATE_CLOSED',
      phaseElapsedSec: 10,
      phaseRemainingSec: 0,
      redTotalElapsedSec: DEFAULT_SIGNAL_CONFIG.maxRedHoldSec - 0.5,
    };
    const clearPred: PredictionOutput = {
      source: 'NONE',
      status: 'CLEAR',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };

    for (let i = 0; i < 100; i += 1) {
      sig = stepSignalController(sig, clearPred, closedBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      expect(sig.leftTurnLamp).toBe('RED_GATE_CLOSED');
      expect(sig.straightLamp).toBe('GREEN');
    }
    expect(sig.failsafeTriggered).toBe(true);
    expect(sig.redTotalElapsedSec).toBeGreaterThan(DEFAULT_SIGNAL_CONFIG.maxRedHoldSec);

    // Once barrier opens and no train is approaching, safely transitions through RED_RECOVERY -> GREEN_FREE
    sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.leftTurnLamp).toBe('RED_RECOVERY');
    expect(sig.straightLamp).toBe('GREEN');
    for (let i = 0; i < 65; i += 1) {
      sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('prioritizes entering RED_GATE_CLOSED over maxRedHoldSec if barrier is active during RED_CLEARANCE', () => {
    const sig: ReturnType<typeof createInitialSignal> = {
      ...createInitialSignal(DEFAULT_SIGNAL_CONFIG),
      leftTurnLamp: 'RED_CLEARANCE',
      phaseElapsedSec: 20,
      phaseRemainingSec: 0,
      redTotalElapsedSec: DEFAULT_SIGNAL_CONFIG.maxRedHoldSec + 5,
    };
    const clearPred: PredictionOutput = {
      source: 'NONE',
      status: 'CLEAR',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };

    const next = stepSignalController(sig, clearPred, closedBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(next.leftTurnLamp).toBe('RED_GATE_CLOSED');
    expect(next.straightLamp).toBe('GREEN');
  });
});
