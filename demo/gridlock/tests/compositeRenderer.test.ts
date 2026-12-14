import { describe, expect, it } from 'vitest';
import { createComparison } from '../src/core/comparisonRunner';
import {
  MAP_PANEL_FRAME,
  renderCompositeCanvas,
  type CompositeViewMode,
} from '../src/ui/compositeRenderer';
import { THEME_TOKENS } from '../src/ui/themeTokens';

interface RoundRectCall {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly r: number;
}

interface StrokeEvent {
  readonly strokeStyle: string;
  readonly lineWidth: number;
  readonly lastRoundRect: RoundRectCall | null;
}

interface FillRectEvent {
  readonly fillStyle: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const NOOP_METHODS = [
  'save', 'restore', 'closePath', 'rect', 'fill', 'strokeRect',
  'moveTo', 'lineTo', 'arc', 'translate', 'rotate', 'scale',
  'setLineDash', 'fillText',
] as const;

function createTrackingContext() {
  const roundRects: RoundRectCall[] = [];
  const strokes: StrokeEvent[] = [];
  const fillRects: FillRectEvent[] = [];
  let clipCount = 0;
  let lastRoundRect: RoundRectCall | null = null;
  const noop = () => {};
  const baseOps = Object.fromEntries(NOOP_METHODS.map((name) => [name, noop]));

  const ctx = {
    ...baseOps,
    measureText: () => ({ width: 80 }),
    beginPath: () => { lastRoundRect = null; },
    roundRect: (x: number, y: number, w: number, h: number, r: number) => {
      const rr = { x, y, w, h, r };
      roundRects.push(rr);
      lastRoundRect = rr;
    },
    clip: () => { clipCount += 1; },
    stroke: () => {
      strokes.push({ strokeStyle: ctx.strokeStyle, lineWidth: ctx.lineWidth, lastRoundRect });
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      fillRects.push({ fillStyle: ctx.fillStyle, x, y, w, h });
    },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
  };

  return { ctx, roundRects, strokes, fillRects, getClipCount: () => clipCount };
}

function createTrackingCanvas() {
  const tracker = createTrackingContext();
  const canvas = {
    width: 0,
    height: 0,
    style: { height: '' },
    getContext: () => tracker.ctx as unknown as CanvasRenderingContext2D,
  } as unknown as HTMLCanvasElement;

  return { canvas, ...tracker };
}

function assertFramedPanels(
  tracker: ReturnType<typeof createTrackingCanvas>,
  mode: CompositeViewMode,
  stacked: boolean,
): void {
  const half = MAP_PANEL_FRAME.borderWidthPx / 2;
  const expectedPanels = mode === 'split' ? 2 : 1;
  expect(tracker.fillRects[0]?.fillStyle).toBe(THEME_TOKENS.surfaceCard);
  expect(tracker.getClipCount()).toBeGreaterThanOrEqual(expectedPanels);

  const oldGrayDividers = tracker.fillRects.filter(
    (f) => f.fillStyle === THEME_TOKENS.borderLight && (f.w === 2 || f.h === 2),
  );
  expect(oldGrayDividers.length).toBe(0);

  const redBorders = tracker.strokes.filter(
    (s) =>
      s.strokeStyle === THEME_TOKENS.primaryRed &&
      s.lineWidth === MAP_PANEL_FRAME.borderWidthPx &&
      s.lastRoundRect !== null &&
      s.lastRoundRect.r === MAP_PANEL_FRAME.radiusPx,
  );
  const greenBorders = tracker.strokes.filter(
    (s) =>
      s.strokeStyle === THEME_TOKENS.signalGreenText &&
      s.lineWidth === MAP_PANEL_FRAME.borderWidthPx &&
      s.lastRoundRect !== null &&
      s.lastRoundRect.r === MAP_PANEL_FRAME.radiusPx,
  );
  expect(redBorders.length).toBe(mode === 'solution' ? 0 : 1);
  expect(greenBorders.length).toBe(mode === 'baseline' ? 0 : 1);

  const panelBorders = [...redBorders, ...greenBorders];
  for (const border of panelBorders) {
    const b = border.lastRoundRect!;
    const hasMatchingClip = tracker.roundRects.some(
      (rr) =>
        rr.x === b.x - half &&
        rr.y === b.y - half &&
        rr.w === b.w + MAP_PANEL_FRAME.borderWidthPx &&
        rr.h === b.h + MAP_PANEL_FRAME.borderWidthPx &&
        rr.r === MAP_PANEL_FRAME.radiusPx,
    );
    expect(hasMatchingClip).toBe(true);
  }

  const first = (mode === 'solution' ? greenBorders : redBorders)[0]!.lastRoundRect!;
  expect(first.x - half).toBe(MAP_PANEL_FRAME.padPx);
  expect(first.y - half).toBe(MAP_PANEL_FRAME.padPx);

  if (expectedPanels === 2) {
    const second = greenBorders[0]!.lastRoundRect!;
    const gap = stacked
      ? second.y - half - (first.y - half + first.h + MAP_PANEL_FRAME.borderWidthPx)
      : second.x - half - (first.x - half + first.w + MAP_PANEL_FRAME.borderWidthPx);
    expect(gap).toBe(MAP_PANEL_FRAME.gapPx);
  }
}

describe('compositeRenderer semantic rounded map panel framing', () => {
  // Review Focus #4
  it('test_composite_renderer_frames_each_map_with_semantic_rounded_border_in_all_modes', () => {
    const state = createComparison('peak-corridor');

    const cases: readonly {
      readonly width: number;
      readonly mode: CompositeViewMode;
      readonly stacked: boolean;
    }[] = [
      { width: 1280, mode: 'split', stacked: false },
      { width: 640, mode: 'split', stacked: true },
      { width: 1280, mode: 'solution', stacked: false },
      { width: 1280, mode: 'baseline', stacked: false },
    ];

    for (const c of cases) {
      const tracker = createTrackingCanvas();
      renderCompositeCanvas(tracker.canvas, c.width, state, {
        viewMode: c.mode,
        reducedMotion: false,
      });
      assertFramedPanels(tracker, c.mode, c.stacked);
    }
  });
});
