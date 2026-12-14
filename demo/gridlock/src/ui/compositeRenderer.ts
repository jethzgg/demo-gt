import { WORLD_GEOMETRY } from '../core/geometry';
import type { ComparisonState } from '../core/types';
import { renderWorldCanvas } from './canvasRenderer';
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
const BASELINE_TITLE = 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH';
const SOLUTION_TITLE = 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA';

interface PanelSpec {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly world: ComparisonState['baseline'];
  readonly metrics: ComparisonState['baselineMetrics'];
  readonly title: string;
}

function computeCanvasDimensions(
  containerWidth: number,
  viewMode: CompositeViewMode,
  isStackedSplit: boolean,
): { readonly cssWidth: number; readonly cssHeight: number } {
  const worldAspect = WORLD_GEOMETRY.worldHeightM / WORLD_GEOMETRY.worldWidthM;
  const { padPx, gapPx } = MAP_PANEL_FRAME;
  const cssWidth = Math.max(320, containerWidth);
  const innerW = cssWidth - padPx * 2;

  if (viewMode === 'split' && !isStackedSplit) {
    const naturalH =
      Math.round(((innerW - gapPx) / 2) * worldAspect) + HEADER_BAND_PX + padPx * 2;
    const viewportCap =
      typeof window !== 'undefined' && window.innerHeight > 0
        ? Math.max(320, Math.round(window.innerHeight * 0.5))
        : naturalH;
    return { cssWidth, cssHeight: Math.min(naturalH, viewportCap) };
  }

  if (isStackedSplit) {
    const singlePanelH = Math.round(innerW * worldAspect) + HEADER_BAND_PX;
    return { cssWidth, cssHeight: singlePanelH * 2 + padPx * 2 + gapPx };
  }

  const singleH = Math.round(innerW * worldAspect * 0.72) + HEADER_BAND_PX + padPx * 2;
  return { cssWidth, cssHeight: singleH };
}

function createPanel(
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'baseline' | 'solution',
  state: ComparisonState,
): PanelSpec {
  return kind === 'baseline'
    ? { x, y, w, h, world: state.baseline, metrics: state.baselineMetrics, title: BASELINE_TITLE }
    : { x, y, w, h, world: state.solution, metrics: state.solutionMetrics, title: SOLUTION_TITLE };
}

function buildPanelSpecs(
  cssWidth: number,
  cssHeight: number,
  isStackedSplit: boolean,
  state: ComparisonState,
  viewMode: CompositeViewMode,
): readonly PanelSpec[] {
  const { padPx, gapPx } = MAP_PANEL_FRAME;
  const innerW = cssWidth - padPx * 2;
  const innerH = cssHeight - padPx * 2;

  if (viewMode !== 'split') {
    return [createPanel(padPx, padPx, innerW, innerH, viewMode, state)];
  }
  if (isStackedSplit) {
    const topH = Math.floor((innerH - gapPx) / 2);
    return [
      createPanel(padPx, padPx, innerW, topH, 'baseline', state),
      createPanel(padPx, padPx + topH + gapPx, innerW, innerH - gapPx - topH, 'solution', state),
    ];
  }
  const leftW = Math.floor((innerW - gapPx) / 2);
  return [
    createPanel(padPx, padPx, leftW, innerH, 'baseline', state),
    createPanel(padPx + leftW + gapPx, padPx, innerW - gapPx - leftW, innerH, 'solution', state),
  ];
}

function renderFramedMapPanel(
  ctx: CanvasRenderingContext2D,
  panel: PanelSpec,
  reducedMotion: boolean,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(panel.x, panel.y, panel.w, panel.h, MAP_PANEL_FRAME.radiusPx);
  ctx.clip();
  ctx.translate(panel.x, panel.y);
  renderWorldCanvas(ctx, panel.world, panel.metrics, panel.w, panel.h, {
    panelTitle: panel.title,
    reducedMotion,
  });
  ctx.restore();

  const half = MAP_PANEL_FRAME.borderWidthPx / 2;
  ctx.save();
  ctx.strokeStyle =
    panel.world.mode === 'SOLUTION' ? THEME_TOKENS.signalGreenText : THEME_TOKENS.primaryRed;
  ctx.lineWidth = MAP_PANEL_FRAME.borderWidthPx;
  ctx.beginPath();
  ctx.roundRect(
    panel.x + half,
    panel.y + half,
    panel.w - MAP_PANEL_FRAME.borderWidthPx,
    panel.h - MAP_PANEL_FRAME.borderWidthPx,
    MAP_PANEL_FRAME.radiusPx,
  );
  ctx.stroke();
  ctx.restore();
}

export function renderCompositeCanvas(
  canvas: HTMLCanvasElement,
  containerWidth: number,
  state: ComparisonState,
  config: CompositeRenderConfig,
): void {
  const isStackedSplit = config.viewMode === 'split' && containerWidth < 960;
  const { cssWidth, cssHeight } = computeCanvasDimensions(
    containerWidth,
    config.viewMode,
    isStackedSplit,
  );

  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr = Math.min(2, Math.max(1, rawDpr));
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

  const panels = buildPanelSpecs(cssWidth, cssHeight, isStackedSplit, state, config.viewMode);
  for (const panel of panels) {
    renderFramedMapPanel(ctx, panel, config.reducedMotion);
  }

  ctx.restore();
}
