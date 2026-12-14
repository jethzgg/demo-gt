import { describe, expect, it } from 'vitest';
import { DEFAULT_OCCUPANCY_CONFIG } from '../src/core/occupancySensor';
import {
  DEFAULT_SIGNAL_CONFIG,
  createInitialCorridorSignal,
  stepCorridorSignal,
} from '../src/core/signalController';
import type { OccupancyReading } from '../src/core/types';

function makeReading(normalizedPressure: number, cameraOnline = true): OccupancyReading {
  return {
    cells: [],
    weightedQueue: normalizedPressure * 16.4,
    normalizedPressure,
    cameraAExitOccupancy: normalizedPressure,
    cameraBEntryOccupancy: normalizedPressure,
    queueLengthM: normalizedPressure * 100,
    cameraOnline,
    advisoryNoEntry: cameraOnline && normalizedPressure >= DEFAULT_OCCUPANCY_CONFIG.triggerPressure,
  };
}

describe('safety-invariant corridor signal controller (8s green + 3s yellow + 2s all-red -> RED)', () => {
  it('transitions A_MAIN through 8s green (last 3s triggers cross red 8->6) -> 3s yellow (5->3) -> 2s all-red (2->1) -> cross GREEN_FREE', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 130; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    sig = stepCorridorSignal(sig, makeReading(0.42), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
    expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(8, 1);
    expect(sig.nodeA.crossRedCountdownSec).toBeNull();

    // First 4.9s of green countdown (remaining 3.1s -> display 04): cross red stays uncounted
    for (let i = 0; i < 49; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
    expect(sig.nodeA.crossRedCountdownSec).toBeNull();

    // Exact 5.0s elapsed (remaining 3.0s -> display 03): cross red starts at 8.0s
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
    expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(3.0, 2);
    expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(8.0, 2);

    // Remaining 3.0s of green -> enters YELLOW (3.0s) with cross red at 5.0s
    for (let i = 0; i < 30; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('YELLOW');
    expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(3.0, 2);
    expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(5.0, 2);
    expect(sig.nodeA.completedGreenCountdownSec).toBeGreaterThanOrEqual(7.9);

    // 3.0s YELLOW -> enters 2.0s ALL_RED (both RED, allRedNextAxis = 'CROSS', cross red = 2.0s)
    for (let i = 0; i < 30; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
    expect(sig.nodeA.crossLamp).toBe('RED');
    expect(sig.nodeA.allRedNextAxis).toBe('CROSS');
    expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(2.0, 2);
    expect(sig.nodeA.mainRedCountdownSec).toBeNull();
    expect(sig.nodeA.completedYellowSec).toBeGreaterThanOrEqual(2.9);

    // 2.0s ALL_RED -> CROSS opens GREEN_FREE, countdowns cleared
    for (let i = 0; i < 20; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
    expect(sig.nodeA.allRedNextAxis).toBeNull();
    expect(sig.nodeA.crossRedCountdownSec).toBeNull();
    expect(sig.nodeA.completedAllRedSec).toBeGreaterThanOrEqual(1.9);
  });

  // Review Focus #1
  it('test_red_countdown_starts_at_exact_last_3s_of_green_without_fp_glitch_09_at_60hz', () => {
    const dt = 1 / 60;
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 13 * 60; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    sig = stepCorridorSignal(sig, makeReading(0.45), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

    const seenRedDigits: number[] = [];
    let activatedGreenDigit: number | null = null;
    for (let i = 0; i < 14 * 60; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      const red = sig.nodeA.crossRedCountdownSec;
      if (red !== null) {
        const digit = Math.max(1, Math.ceil(red - 1e-6));
        if (activatedGreenDigit === null && sig.nodeA.mainLamp === 'GREEN_COUNTDOWN') {
          activatedGreenDigit = Math.max(1, Math.ceil(sig.nodeA.phaseRemainingSec - 1e-6));
        }
        if (seenRedDigits[seenRedDigits.length - 1] !== digit) {
          seenRedDigits.push(digit);
        }
      }
      if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
    }

    expect(activatedGreenDigit).toBe(3);
    expect(seenRedDigits).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
  });

  // Review Focus #2
  it('test_pressure_drop_mid_countdown_keeps_monotonic_red_8_to_1_and_all_red_2s', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 130; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');

    let prevRed = Number.POSITIVE_INFINITY;
    let sawAllRed = false;
    for (let i = 0; i < 135; i += 1) {
      // Drop pressure to 0.05 right after starting countdown
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.nodeA.crossRedCountdownSec !== null) {
        expect(sig.nodeA.crossRedCountdownSec).toBeLessThanOrEqual(prevRed + 1e-6);
        prevRed = sig.nodeA.crossRedCountdownSec;
      }
      if (sig.nodeA.allRedNextAxis === 'CROSS') sawAllRed = true;
      if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
    }
    expect(sawAllRed).toBe(true);
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
    expect(sig.nodeA.completedAllRedSec).toBeGreaterThanOrEqual(1.9);
  });

  // Review Focus #3 (controller symmetry)
  it('test_cross_to_main_transition_mirrors_3s_to_8s_red_countdown', () => {
    let sig = createInitialCorridorSignal();
    // Advance to CROSS GREEN_FREE on nodeA
    for (let i = 0; i < 300; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.5), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
    }
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');

    // Drop pressure below releasePressure (0.20) to trigger CROSS -> MAIN
    let mainRedAtGreen3: number | null = null;
    let sawAllRedToMain = false;
    for (let i = 0; i < 300; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (
        sig.nodeA.crossLamp === 'GREEN_COUNTDOWN' &&
        sig.nodeA.phaseRemainingSec <= 3.05 &&
        mainRedAtGreen3 === null
      ) {
        mainRedAtGreen3 = sig.nodeA.mainRedCountdownSec;
      }
      if (sig.nodeA.allRedNextAxis === 'MAIN') {
        sawAllRedToMain = true;
        expect(sig.nodeA.mainLamp).toBe('RED');
        expect(sig.nodeA.crossLamp).toBe('RED');
      }
      if (sig.nodeA.mainLamp === 'GREEN_FREE') break;
    }
    expect(mainRedAtGreen3).toBeCloseTo(8.0, 1);
    expect(sawAllRedToMain).toBe(true);
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');
  });

  // Review Focus #5
  it('test_camera_outage_falls_back_with_8s_3s_2s_and_red_countdown', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 140; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.failsafeFallbackActive).toBe(true);
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');

    // Step through fixed-cycle cutoff (34s) + 8s green + 3s yellow + 2s all-red -> 47s
    let sawRed8 = false;
    let sawAllRed = false;
    for (let i = 0; i < 340; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.nodeA.crossRedCountdownSec !== null && Math.ceil(sig.nodeA.crossRedCountdownSec - 1e-6) === 8) {
        sawRed8 = true;
      }
      if (sig.nodeA.allRedNextAxis === 'CROSS') sawAllRed = true;
      if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
    }
    expect(sawRed8).toBe(true);
    expect(sawAllRed).toBe(true);
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
  });

  it('enforces same 3s->8s red countdown and 2s all-red symmetrically for Node B and BASELINE mode', () => {
    let sig = createInitialCorridorSignal();
    // Node B starts CROSS GREEN_FREE for bInitialRedHoldSec = 36s (25s free + 8s green + 3s yellow), then 2s all-red -> 38s
    let sawNodeBRed8AtGreen3 = false;
    let sawNodeBAllRed = false;
    for (let i = 0; i < 390; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.6), 0.1, DEFAULT_SIGNAL_CONFIG, 'BASELINE');
      if (
        sig.nodeB.crossLamp === 'GREEN_COUNTDOWN' &&
        Math.ceil(sig.nodeB.phaseRemainingSec - 1e-6) === 3 &&
        sig.nodeB.mainRedCountdownSec !== null &&
        Math.ceil(sig.nodeB.mainRedCountdownSec - 1e-6) === 8
      ) {
        sawNodeBRed8AtGreen3 = true;
      }
      if (sig.nodeB.allRedNextAxis === 'MAIN') {
        sawNodeBAllRed = true;
        expect(sig.nodeB.mainLamp).toBe('RED');
        expect(sig.nodeB.crossLamp).toBe('RED');
      }
      if (sig.nodeB.mainLamp === 'GREEN_FREE') break;
    }
    expect(sawNodeBRed8AtGreen3).toBe(true);
    expect(sawNodeBAllRed).toBe(true);
    expect(sig.nodeB.mainLamp).toBe('GREEN_FREE');
    expect(sig.nodeB.completedAllRedSec).toBeGreaterThanOrEqual(1.9);
  });

  // Review Focus #1
  it('test_pressure_drop_mid_countdown_never_jumps_back_to_green_free', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 130; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

    for (let i = 0; i < 40; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

    for (let i = 0; i < 40; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('YELLOW');

    for (let i = 0; i < 30; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
  });

  // Review Focus #2
  it('test_camera_outage_falls_back_to_fixed_cycle_with_8s_3s_invariant', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 140; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.failsafeFallbackActive).toBe(true);
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');

    for (let i = 0; i < 205; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
  });

  // Review Focus #2 anti-starvation guard
  it('enforces maxCrossGreenSec cap so A_MAIN is never starved permanently during prolonged downstream congestion', () => {
    let sig = createInitialCorridorSignal();
    // Advance until A_CROSS reaches GREEN_FREE (12s min + 8s green + 3s yellow + 2s all-red = 25s)
    for (let i = 0; i < 300; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.55), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');

    // Keep pressure above releasePressure (0.20) for maxCrossGreenSec (42s) + allRedSec (2s) = 44s
    for (let i = 0; i < 445; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.55), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');
    expect(sig.nodeA.crossLamp).toBe('RED');
  });
});
