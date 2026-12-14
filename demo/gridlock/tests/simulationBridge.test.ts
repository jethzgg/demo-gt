import { describe, expect, it } from 'vitest';
import { createComparison, stepComparison } from '../src/core/comparisonRunner';
import { getScenario } from '../src/core/scenarios';
import { getPhaseTrackSegments, seekComparisonToTime } from '../src/ui/simulationBridge';

describe('gridlock deterministic time scrubber', () => {
  // Review Focus #5
  it('test_seek_to_time_is_deterministic_and_clamped', () => {
    const sc = getScenario('peak-corridor');
    expect(seekComparisonToTime('peak-corridor', -10).solution.timeSec).toBe(0);

    const a = seekComparisonToTime('peak-corridor', 48);
    const b = seekComparisonToTime('peak-corridor', 48);
    expect(a.solution.timeSec).toBeCloseTo(48, 1);
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);

    expect(seekComparisonToTime('peak-corridor', 999).solution.timeSec).toBeCloseTo(
      sc.durationSec,
      1,
    );
  }, 15_000);

  it('produces 5 phase track segments summing to 100%', () => {
    const segs = getPhaseTrackSegments('peak-corridor');
    const total = segs.reduce((sum, s) => sum + s.widthPct, 0);
    expect(segs.length).toBe(5);
    expect(total).toBeCloseTo(100, 1);
  });

  it('test_seek_matches_60hz_playback_exactly_and_reaches_gridlock_target', () => {
    let live = createComparison('peak-corridor');
    const dt = 1 / 60;
    for (let i = 0; i < 48 * 60; i += 1) {
      live = stepComparison(live, dt);
    }
    const sought = seekComparisonToTime('peak-corridor', 48);
    expect(sought.baselineMetrics.gridlockSec).toBeCloseTo(live.baselineMetrics.gridlockSec, 1);
    expect(sought.solutionMetrics.gridlockSec).toBe(0);
    expect(sought.baselineMetrics.peakVehiclesTrappedInBoxA).toBe(
      live.baselineMetrics.peakVehiclesTrappedInBoxA,
    );
  });
});
