import { createComparison, stepComparison } from '../core/comparisonRunner';
import { getScenario } from '../core/scenarios';
import { DEFAULT_SIGNAL_CONFIG } from '../core/signalController';
import { DEFAULT_PREDICTOR_CONFIG } from '../core/trainPredictor';
import type { ComparisonState, RuntimeParams, ScenarioId } from '../core/types';

export interface PhaseTrackSegment {
  readonly label: string;
  readonly startPct: number;
  readonly widthPct: number;
  readonly tone: 'neutral' | 'warning' | 'danger' | 'success';
}

const SEEK_STEP_SEC = 0.05;

export function seekComparisonToTime(
  scenarioId: ScenarioId,
  params: RuntimeParams,
  targetSec: number,
): ComparisonState {
  let state = createComparison(scenarioId, params);
  const clampedTarget = Math.max(0, Math.min(state.scenario.durationSec, targetSec));

  while (state.solution.timeSec + SEEK_STEP_SEC <= clampedTarget + 1e-6) {
    state = stepComparison(state, SEEK_STEP_SEC);
  }
  const remainder = clampedTarget - state.solution.timeSec;
  if (remainder > 1e-4) {
    state = stepComparison(state, remainder);
  }
  return state;
}

export function getPhaseTrackSegments(
  scenarioId: ScenarioId,
  params: RuntimeParams,
): readonly PhaseTrackSegment[] {
  const scenario = getScenario(scenarioId);
  const duration = Math.max(1, scenario.durationSec);
  const speedMps = Math.max(1, params.trainSpeedKmh / 3.6);
  const eta0 = scenario.trainStartDistanceM / speedMps;
  const gateStart = Math.max(0, Math.min(duration, eta0 - DEFAULT_PREDICTOR_CONFIG.gateStartLeadSec));
  const triggerLead =
    DEFAULT_SIGNAL_CONFIG.greenCountdownSec +
    DEFAULT_SIGNAL_CONFIG.yellowSec +
    params.clearanceWindowSec;

  const t1 = Math.max(0, Math.min(duration, gateStart - triggerLead));
  const t2 = Math.max(
    t1,
    Math.min(
      duration,
      t1 + DEFAULT_SIGNAL_CONFIG.greenCountdownSec + DEFAULT_SIGNAL_CONFIG.yellowSec,
    ),
  );
  const t3 = Math.max(t2, gateStart);
  const trainClear =
    eta0 +
    (scenario.trainLengthM + DEFAULT_PREDICTOR_CONFIG.gateOpenClearDistanceM) / speedMps +
    DEFAULT_PREDICTOR_CONFIG.gateRaiseDurationSec;
  const t4 = Math.max(t3, Math.min(duration, trainClear));

  const bounds: readonly {
    readonly label: string;
    readonly start: number;
    readonly end: number;
    readonly tone: PhaseTrackSegment['tone'];
  }[] = [
    { label: 'Bình thường', start: 0, end: t1, tone: 'neutral' },
    { label: '8s xanh + 3s vàng', start: t1, end: t2, tone: 'warning' },
    { label: 'Đỏ sớm xả ray', start: t2, end: t3, tone: 'warning' },
    { label: 'Đóng chắn & tàu qua', start: t3, end: t4, tone: 'danger' },
    { label: 'Mở chắn phục hồi', start: t4, end: duration, tone: 'success' },
  ];

  return bounds.map((b) => ({
    label: b.label,
    startPct: (b.start / duration) * 100,
    widthPct: ((b.end - b.start) / duration) * 100,
    tone: b.tone,
  }));
}
