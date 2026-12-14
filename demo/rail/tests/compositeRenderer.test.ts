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

function createTrackingCanvas() {
  const strokes: StrokeEvent[] = [];
  let lastRoundRect: RoundRectCall | null = null;
  const noop = () => {};

  const ctx = {
    save: noop,
    restore: noop,
    beginPath: () => {
      lastRoundRect = null;
    },
    closePath: noop,
    rect: noop,
    roundRect: (x: number, y: number, w: number, h: number, r: number) => {
      lastRoundRect = { x, y, w, h, r };
    },
    clip: noop,
    fill: noop,
    stroke: () => {
      strokes.push({
        strokeStyle: ctx.strokeStyle,
        lineWidth: ctx.lineWidth,
        lastRoundRect,
      });
    },
    fillRect: noop,
    strokeRect: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: noop,
    measureText: () => ({ width: 80 }),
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

  const canvas = {
    width: 0,
    height: 0,
    style: { height: '' },
    getContext: () => ctx as unknown as CanvasRenderingContext2D,
  } as unknown as HTMLCanvasElement;

  return { canvas, strokes };
}

describe('rail compositeRenderer semantic rounded map panel framing', () => {
  // Review Focus #1
  it('test_rail_composite_renderer_frames_each_map_with_semantic_rounded_border_in_all_modes', () => {
    const state = createComparison('peak-standard');

    const cases: readonly {
      readonly width: number;
      readonly mode: CompositeViewMode;
      readonly expectedRed: number;
      readonly expectedGreen: number;
      readonly stacked: boolean;
    }[] = [
      { width: 1280, mode: 'split', expectedRed: 1, expectedGreen: 1, stacked: false },
      { width: 640, mode: 'split', expectedRed: 1, expectedGreen: 1, stacked: true },
      { width: 1280, mode: 'solution', expectedRed: 0, expectedGreen: 1, stacked: false },
      { width: 1280, mode: 'baseline', expectedRed: 1, expectedGreen: 0, stacked: false },
    ];

    for (const c of cases) {
      const tracker = createTrackingCanvas();
      renderCompositeCanvas(tracker.canvas, c.width, state, {
        viewMode: c.mode,
        reducedMotion: false,
      });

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
      expect(redBorders.length).toBe(c.expectedRed);
      expect(greenBorders.length).toBe(c.expectedGreen);

      if (c.expectedRed === 1 && c.expectedGreen === 1) {
        const a = redBorders[0]!.lastRoundRect!;
        const b = greenBorders[0]!.lastRoundRect!;
        const gap = c.stacked
          ? (b.y - 1) - (a.y - 1 + a.h + 2)
          : (b.x - 1) - (a.x - 1 + a.w + 2);
        expect(gap).toBe(MAP_PANEL_FRAME.gapPx);
      }
    }
  });
});
