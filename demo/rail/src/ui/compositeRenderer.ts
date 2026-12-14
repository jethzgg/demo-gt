import { WORLD_GEOMETRY } from '../core/geometry';
import type { ComparisonState, WorldMetrics, WorldState } from '../core/types';
import { renderWorldCanvas, type RenderOptions } from './canvasRenderer';
import { THEME_TOKENS } from './themeTokens';

export type CompositeViewMode = 'split' | 'solution' | 'baseline';

export interface CompositeRenderConfig {
  readonly viewMode: CompositeViewMode;
  readonly reducedMotion: boolean;
}

export const MAP_PANEL_FRAME = {
  padPx: 10,
  gapPx: 12,
  radiusPx: 14,
  borderWidthPx: 2,
} as const;

const HEADER_BAND_PX = 62;
const BASELINE_TITLE = 'HIỆN TRẠNG • CHƯA DỰ BÁO';
const SOLUTION_TITLE = 'GIẢI PHÁP • ĐÈN XẢ RAY';

interface PanelRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function computeCanvasCssHeight(
  cssWidth: number,
  viewMode: CompositeViewMode,
  isStackedSplit: boolean,
): number {
  const worldAspect = WORLD_GEOMETRY.worldHeightM / WORLD_GEOMETRY.worldWidthM;
  const padTotal = MAP_PANEL_FRAME.padPx * 2;
  if (viewMode === 'split' && !isStackedSplit) {
    const naturalH = Math.round((cssWidth / 2) * worldAspect) + HEADER_BAND_PX;
    const viewportCap =
      typeof window !== 'undefined' && window.innerHeight > 0
        ? Math.max(320, Math.round(window.innerHeight * 0.48))
        : naturalH;
    return Math.min(naturalH, viewportCap) + padTotal;
  }
  if (isStackedSplit) {
    return (
      Math.round(cssWidth * worldAspect) * 2 +
      HEADER_BAND_PX * 2 +
      MAP_PANEL_FRAME.gapPx +
      padTotal
    );
  }
  return Math.round(cssWidth * worldAspect * 0.72) + HEADER_BAND_PX + padTotal;
}

function renderFramedMapPanel(
  ctx: CanvasRenderingContext2D,
  rect: PanelRect,
  world: WorldState,
  metrics: WorldMetrics,
  options: RenderOptions,
): void {
  const { radiusPx, borderWidthPx } = MAP_PANEL_FRAME;
  const inset = borderWidthPx / 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radiusPx);
  ctx.clip();
  ctx.translate(rect.x, rect.y);
  renderWorldCanvas(ctx, world, metrics, rect.w, rect.h, options);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle =
    world.mode === 'SOLUTION' ? THEME_TOKENS.signalGreenText : THEME_TOKENS.primaryRed;
  ctx.lineWidth = borderWidthPx;
  ctx.beginPath();
  ctx.roundRect(
    rect.x + inset,
    rect.y + inset,
    Math.max(0, rect.w - borderWidthPx),
    Math.max(0, rect.h - borderWidthPx),
    radiusPx,
  );
  ctx.stroke();
  ctx.restore();
}

function renderSplitPanels(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  state: ComparisonState,
  config: CompositeRenderConfig,
  isStackedSplit: boolean,
): void {
  const { padPx, gapPx } = MAP_PANEL_FRAME;
  const innerW = cssWidth - padPx * 2;
  const innerH = cssHeight - padPx * 2;

  if (isStackedSplit) {
    const topH = Math.floor((innerH - gapPx) / 2);
    const bottomH = innerH - gapPx - topH;
    renderFramedMapPanel(ctx, { x: padPx, y: padPx, w: innerW, h: topH }, state.baseline, state.baselineMetrics, {
      panelTitle: BASELINE_TITLE,
      reducedMotion: config.reducedMotion,
    });
    renderFramedMapPanel(
      ctx,
      { x: padPx, y: padPx + topH + gapPx, w: innerW, h: bottomH },
      state.solution,
      state.solutionMetrics,
      { panelTitle: SOLUTION_TITLE, reducedMotion: config.reducedMotion },
    );
    return;
  }

  const leftW = Math.floor((innerW - gapPx) / 2);
  const rightW = innerW - gapPx - leftW;
  renderFramedMapPanel(ctx, { x: padPx, y: padPx, w: leftW, h: innerH }, state.baseline, state.baselineMetrics, {
    panelTitle: BASELINE_TITLE,
    reducedMotion: config.reducedMotion,
  });
  renderFramedMapPanel(
    ctx,
    { x: padPx + leftW + gapPx, y: padPx, w: rightW, h: innerH },
    state.solution,
    state.solutionMetrics,
    { panelTitle: SOLUTION_TITLE, reducedMotion: config.reducedMotion },
  );
}

function renderSinglePanel(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  state: ComparisonState,
  config: CompositeRenderConfig,
): void {
  const { padPx } = MAP_PANEL_FRAME;
  const singleRect: PanelRect = {
    x: padPx,
    y: padPx,
    w: cssWidth - padPx * 2,
    h: cssHeight - padPx * 2,
  };
  const isBaseline = config.viewMode === 'baseline';
  renderFramedMapPanel(
    ctx,
    singleRect,
    isBaseline ? state.baseline : state.solution,
    isBaseline ? state.baselineMetrics : state.solutionMetrics,
    {
      panelTitle: isBaseline ? BASELINE_TITLE : SOLUTION_TITLE,
      reducedMotion: config.reducedMotion,
    },
  );
}

export function renderCompositeCanvas(
  canvas: HTMLCanvasElement,
  containerWidth: number,
  state: ComparisonState,
  config: CompositeRenderConfig,
): void {
  const isStackedSplit = config.viewMode === 'split' && containerWidth < 960;
  const cssWidth = Math.max(320, containerWidth);
  const cssHeight = computeCanvasCssHeight(cssWidth, config.viewMode, isStackedSplit);

  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const pixelW = Math.round(cssWidth * dpr);
  const pixelH = Math.round(cssHeight * dpr);
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  canvas.style.height = `${cssHeight}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = THEME_TOKENS.surfaceCard;
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  if (config.viewMode === 'split') {
    renderSplitPanels(ctx, cssWidth, cssHeight, state, config, isStackedSplit);
  } else {
    renderSinglePanel(ctx, cssWidth, cssHeight, state, config);
  }

  ctx.restore();
}
