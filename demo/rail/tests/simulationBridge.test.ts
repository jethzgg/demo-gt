import { describe, expect, it } from 'vitest';
import { getScenario } from '../src/core/scenarios';
import { getPhaseTrackSegments, seekComparisonToTime } from '../src/ui/simulationBridge';

describe('simulationBridge deterministic scrubber', () => {
  it('test_seek_to_time_is_deterministic_and_clamped', () => {
    const sc = getScenario('peak-standard');
    const params = {
      trainSpeedKmh: sc.trainSpeedKmh,
      clearanceWindowSec: 24,
      recoveryHoldSec: 6,
    };

    expect(seekComparisonToTime('peak-standard', params, -5).solution.timeSec).toBe(0);

    const a = seekComparisonToTime('peak-standard', params, 28);
    const b = seekComparisonToTime('peak-standard', params, 28);
    expect(a.solution.timeSec).toBeCloseTo(28, 1);
    expect(a.solution.signal.leftTurnLamp).toBe('RED_CLEARANCE');
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);

    expect(seekComparisonToTime('peak-standard', params, 999).solution.timeSec).toBeCloseTo(
      sc.durationSec,
      1,
    );
  });

  it('produces phase track segments covering 0..100% of the scenario timeline', () => {
    const sc = getScenario('peak-standard');
    const segs = getPhaseTrackSegments('peak-standard', {
      trainSpeedKmh: sc.trainSpeedKmh,
      clearanceWindowSec: 24,
      recoveryHoldSec: 6,
    });
    const total = segs.reduce((sum, s) => sum + s.widthPct, 0);
    expect(segs.length).toBe(5);
    expect(total).toBeCloseTo(100, 1);
  });
});
