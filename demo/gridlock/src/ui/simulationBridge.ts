import { createComparison, stepComparison } from '../core/comparisonRunner';
import { getScenario } from '../core/scenarios';
import type { ComparisonState, ScenarioId } from '../core/types';

export interface PhaseTrackSegment {
  readonly label: string;
  readonly startPct: number;
  readonly widthPct: number;
  readonly tone: 'neutral' | 'warning' | 'danger' | 'success';
}

const FIXED_DT = 1 / 60;
const STEPS_PER_KEYFRAME = 60;

const keyframeCache = new Map<ScenarioId, ComparisonState[]>();

function getOrBuildKeyframes(scenarioId: ScenarioId): ComparisonState[] {
  const existing = keyframeCache.get(scenarioId);
  if (existing) {
    return existing;
  }
  const initial = createComparison(scenarioId);
  const frames = [initial];
  keyframeCache.set(scenarioId, frames);
  return frames;
}

export function seekComparisonToTime(
  scenarioId: ScenarioId,
  targetSec: number,
): ComparisonState {
  const frames = getOrBuildKeyframes(scenarioId);
  const durationSec = frames[0]!.scenario.durationSec;
  const clampedTarget = Math.max(0, Math.min(durationSec, targetSec));
  const wholeSecond = Math.floor(clampedTarget + 1e-6);

  while (frames.length - 1 < wholeSecond) {
    let cursor = frames[frames.length - 1]!;
    for (let i = 0; i < STEPS_PER_KEYFRAME; i += 1) {
      cursor = stepComparison(cursor, FIXED_DT);
    }
    frames.push(cursor);
  }

  let state = frames[wholeSecond]!;
  const remainingSteps = Math.floor((clampedTarget - state.solution.timeSec + 1e-9) / FIXED_DT);
  for (let i = 0; i < remainingSteps; i += 1) {
    state = stepComparison(state, FIXED_DT);
  }
  const remainder = clampedTarget - state.solution.timeSec;
  if (remainder > 1e-4) {
    state = stepComparison(state, remainder);
  }
  return state;
}

export function getPhaseTrackSegments(
  scenarioId: ScenarioId,
): readonly PhaseTrackSegment[] {
  const scenario = getScenario(scenarioId);
  const duration = Math.max(1, scenario.durationSec);

  const bounds: readonly {
    readonly label: string;
    readonly start: number;
    readonly end: number;
    readonly tone: PhaseTrackSegment['tone'];
  }[] =
    scenarioId === 'camera-offline'
      ? [
          { label: 'Mất camera: Chu kỳ nền', start: 0, end: Math.min(duration, 34), tone: 'warning' },
          { label: '8s xanh + 3s vàng + 2s toàn đỏ', start: Math.min(duration, 34), end: Math.min(duration, 47), tone: 'warning' },
          { label: 'Pha ngang (chu kỳ cố định)', start: Math.min(duration, 47), end: Math.min(duration, 77), tone: 'danger' },
          { label: 'Phục hồi chu kỳ cố định', start: Math.min(duration, 77), end: duration, tone: 'neutral' },
        ]
      : scenarioId === 'heavy-surge'
        ? [
            { label: 'Lưu thông', start: 0, end: Math.min(duration, 18), tone: 'neutral' },
            { label: 'Sóng dâng kéo dài', start: Math.min(duration, 18), end: Math.min(duration, 28), tone: 'warning' },
            { label: '8s xanh + 3s vàng + 2s toàn đỏ', start: Math.min(duration, 28), end: Math.min(duration, 41), tone: 'warning' },
            { label: 'Chống đói pha & giữ nút A', start: Math.min(duration, 41), end: Math.min(duration, 82), tone: 'danger' },
            { label: 'Giải tỏa & phục hồi', start: Math.min(duration, 82), end: duration, tone: 'success' },
          ]
        : [
            { label: 'Lưu thông', start: 0, end: Math.min(duration, 18), tone: 'neutral' },
            { label: 'Sóng dâng ngược', start: Math.min(duration, 18), end: Math.min(duration, 25), tone: 'warning' },
            { label: '8s xanh + 3s vàng + 2s toàn đỏ', start: Math.min(duration, 25), end: Math.min(duration, 36), tone: 'warning' },
            { label: 'Đỏ luôn giữ nút A', start: Math.min(duration, 36), end: Math.min(duration, 58), tone: 'danger' },
            { label: 'Giải tỏa & phục hồi', start: Math.min(duration, 58), end: duration, tone: 'success' },
          ];

  return bounds.map((b) => ({
    label: b.label,
    startPct: (b.start / duration) * 100,
    widthPct: ((b.end - b.start) / duration) * 100,
    tone: b.tone,
  }));
}
