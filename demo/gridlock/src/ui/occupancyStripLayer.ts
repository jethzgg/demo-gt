import type { WorldState } from '../core/types';
import { THEME_TOKENS } from './themeTokens';

const TRIGGER_PRESSURE_PCT = 34;

function getCellBarColor(ratio: number): string {
  if (ratio >= 0.68) return THEME_TOKENS.cellHigh;
  if (ratio >= 0.35) return THEME_TOKENS.cellMid;
  return THEME_TOKENS.cellLow;
}

function drawBaselineOccupancyStrip(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  x: number,
  midY: number,
  width: number,
): void {
  ctx.fillStyle = THEME_TOKENS.textMuted;
  ctx.font = `600 10.5px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'Đèn cố định • Chưa đo mật độ đoạn nối A → B',
    x + 10,
    midY,
    Math.max(120, width - 160),
  );
  ctx.textAlign = 'right';
  ctx.font = `600 10px ${THEME_TOKENS.fontMono}`;
  ctx.fillText(
    `Hàng chờ thực tế: ${Math.round(world.occupancy.queueLengthM)}m`,
    x + width - 10,
    midY,
    140,
  );
}

function drawOccupancyCellBars(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  cellsStart: number,
  midY: number,
  cellW: number,
  cellGap: number,
): void {
  const barH = 12;
  const barY = midY - barH / 2;
  const cellRadius = Math.min(2, cellW * 0.3);

  for (let i = 0; i < 10; i += 1) {
    const ratio = world.occupancy.cells[i]?.occupancyRatio ?? 0;
    const cx = cellsStart + i * (cellW + cellGap);
    ctx.fillStyle = THEME_TOKENS.borderLight;
    ctx.beginPath();
    ctx.roundRect(cx, barY, cellW, barH, cellRadius);
    ctx.fill();

    const fillH = Math.max(2, Math.round(ratio * barH));
    ctx.fillStyle = getCellBarColor(ratio);
    ctx.beginPath();
    ctx.roundRect(cx, barY + (barH - fillH), cellW, fillH, cellRadius);
    ctx.fill();

    if (i === 4) {
      ctx.fillStyle = THEME_TOKENS.telemetryBlue;
      ctx.fillRect(cx + cellW + 0.5, barY - 2, 1, barH + 4);
    }
  }
}

function drawPwbpReadout(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  rightEdgeX: number,
  midY: number,
  rightReadoutW: number,
  compact: boolean,
): void {
  const pressurePct = Math.round(world.occupancy.normalizedPressure * 100);
  const overTrigger = pressurePct >= TRIGGER_PRESSURE_PCT;
  ctx.textAlign = 'right';
  ctx.font = `700 ${compact ? 9 : 10.5}px ${THEME_TOKENS.fontMono}`;
  ctx.fillStyle = !world.occupancy.cameraOnline
    ? THEME_TOKENS.signalYellowText
    : overTrigger
      ? THEME_TOKENS.signalRedText
      : THEME_TOKENS.telemetryBlue;
  const rightText = !world.occupancy.cameraOnline
    ? compact
      ? 'Mất cam'
      : 'Mất camera • Cố định'
    : compact
      ? `PWBP: ${pressurePct}%`
      : `Áp lực PWBP: ${pressurePct}% / ${TRIGGER_PRESSURE_PCT}%`;
  ctx.fillText(rightText, rightEdgeX, midY, rightReadoutW);
}

function drawSolutionOccupancyStrip(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  x: number,
  midY: number,
  width: number,
): void {
  const compact = width < 540;
  const camALabel = compact ? 'Cam A 0–50m' : 'Cam A lối thoát (0–50m • wₖ cao)';
  const camBLabel = compact ? 'Cam B 50–100m' : 'Cam B lối vào (50–100m)';
  const rightReadoutW = compact ? 68 : 148;
  const labelLeftW = compact ? 66 : 146;
  const labelMidW = compact ? 74 : 118;

  ctx.fillStyle = THEME_TOKENS.telemetryBlue;
  ctx.font = `600 ${compact ? 9 : 10}px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'left';
  ctx.fillText(camALabel, x + 8, midY, labelLeftW);

  const cellsStart = x + labelLeftW + (compact ? 14 : 16);
  const cellsRight = x + width - rightReadoutW - labelMidW - (compact ? 26 : 30);
  const cellsSpan = Math.max(54, cellsRight - cellsStart);
  const cellGap = 2;
  const cellW = Math.max(3, (cellsSpan - cellGap * 9) / 10);
  const totalCellsW = 10 * cellW + 9 * cellGap;

  drawOccupancyCellBars(ctx, world, cellsStart, midY, cellW, cellGap);

  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.font = `600 ${compact ? 9 : 10}px ${THEME_TOKENS.fontSans}`;
  ctx.fillText(camBLabel, cellsStart + totalCellsW + 6, midY, labelMidW);

  drawPwbpReadout(ctx, world, x + width - 8, midY, rightReadoutW, compact);
}

export function drawOccupancyStrip(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.fillStyle = THEME_TOKENS.surfaceStrip;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = THEME_TOKENS.borderLight;
  ctx.fillRect(x, y + height - 1, width, 1);

  const midY = y + height / 2;
  ctx.textBaseline = 'middle';

  if (world.mode === 'BASELINE') {
    drawBaselineOccupancyStrip(ctx, world, x, midY, width);
  } else {
    drawSolutionOccupancyStrip(ctx, world, x, midY, width);
  }
  ctx.restore();
}
