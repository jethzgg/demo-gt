import { WORLD_GEOMETRY } from '../core/geometry';
import type { WorldState } from '../core/types';
import { THEME_TOKENS } from './themeTokens';

function getOccupancyFillColor(ratio: number): string {
  if (ratio >= 0.65) {
    return `rgba(239, 68, 68, ${(0.16 + ratio * 0.28).toFixed(2)})`;
  }
  if (ratio >= 0.35) {
    return `rgba(245, 158, 11, ${(0.14 + ratio * 0.24).toFixed(2)})`;
  }
  return `rgba(34, 197, 94, ${(0.08 + ratio * 0.16).toFixed(2)})`;
}

export function drawCellOccupancyOverlay(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  if (world.mode !== 'SOLUTION' || !world.occupancy.cameraOnline) {
    return;
  }

  const yTop = (WORLD_GEOMETRY.mainCenterY + 0.5) * scale;
  const bandH = (WORLD_GEOMETRY.mainRoadMaxY - WORLD_GEOMETRY.mainCenterY - 0.8) * scale;

  ctx.save();
  for (const cell of world.occupancy.cells) {
    const cx = cell.minX * scale;
    const cw = (cell.maxX - cell.minX) * scale;
    ctx.fillStyle = getOccupancyFillColor(cell.occupancyRatio);
    ctx.fillRect(cx, yTop, cw, bandH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(0.6, 0.1 * scale);
    ctx.strokeRect(cx, yTop, cw, bandH);
  }

  // Camera split line at 50m (x = 104m) + camera head markers at x=54 and x=154
  ctx.strokeStyle = THEME_TOKENS.telemetryBlue;
  ctx.lineWidth = Math.max(1.2, 0.22 * scale);
  ctx.setLineDash([1.4 * scale, 1.2 * scale]);
  ctx.beginPath();
  ctx.moveTo(WORLD_GEOMETRY.cameraSplitX * scale, (WORLD_GEOMETRY.mainRoadMinY - 1) * scale);
  ctx.lineTo(WORLD_GEOMETRY.cameraSplitX * scale, (WORLD_GEOMETRY.mainRoadMaxY + 1) * scale);
  ctx.stroke();

  ctx.setLineDash([]);
  for (const camX of [WORLD_GEOMETRY.linkMinX, WORLD_GEOMETRY.linkMaxX]) {
    const px = camX * scale;
    const py = (WORLD_GEOMETRY.mainRoadMaxY + 1.6) * scale;
    ctx.fillStyle = THEME_TOKENS.telemetryBlue;
    ctx.beginPath();
    ctx.arc(px, py, 1.0 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBlockedBoxAFrame(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  boxW: number,
  boxH: number,
  scale: number,
  timeSec: number,
  reducedMotion: boolean,
): void {
  const radius = 0.9 * scale;
  const pulseOn = reducedMotion ? false : Math.floor(timeSec * 4) % 2 === 0;
  const fillAlpha = reducedMotion ? 0.18 : pulseOn ? 0.22 : 0.14;
  ctx.fillStyle = `rgba(217, 48, 37, ${fillAlpha})`;
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, radius);
  ctx.fill();

  // Colorblind-safe 45-degree red hatch inside box A
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, radius);
  ctx.clip();
  ctx.strokeStyle = 'rgba(217, 48, 37, 0.45)';
  ctx.lineWidth = Math.max(1.1, 0.24 * scale);
  const step = 3.2 * scale;
  for (let offset = -boxH; offset < boxW + boxH; offset += step) {
    ctx.beginPath();
    ctx.moveTo(x0 + offset, y0 + boxH);
    ctx.lineTo(x0 + offset + boxH, y0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = THEME_TOKENS.primaryRed;
  ctx.lineWidth = Math.max(1.5, 0.34 * scale);
  ctx.setLineDash([1.6 * scale, 1.2 * scale]);
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, radius);
  ctx.stroke();
}

function drawClearedBoxAFrame(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  boxW: number,
  boxH: number,
  scale: number,
): void {
  const radius = 0.9 * scale;
  ctx.fillStyle = 'rgba(21, 128, 61, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, radius);
  ctx.fill();

  ctx.strokeStyle = THEME_TOKENS.signalGreenText;
  ctx.lineWidth = Math.max(1.5, 0.32 * scale);
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, radius);
  ctx.stroke();

  ctx.lineWidth = Math.max(0.9, 0.18 * scale);
  ctx.beginPath();
  ctx.roundRect(x0 + 0.8 * scale, y0 + 0.8 * scale, boxW - 1.6 * scale, boxH - 1.6 * scale, radius);
  ctx.stroke();
}

function drawBoxAPillLabel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  boxW: number,
  scale: number,
  dangerNow: boolean,
): void {
  const label = dangerNow ? 'Khóa cứng lòng nút A' : 'Lòng nút A thông thoáng';
  const pillW = 31 * scale;
  const pillH = 4.6 * scale;
  const pillX = x0 + boxW / 2 - pillW / 2;
  const pillY = y0 - pillH - 4.6 * scale;

  ctx.fillStyle = THEME_TOKENS.surfaceHud;
  ctx.strokeStyle = dangerNow ? THEME_TOKENS.primaryRed : THEME_TOKENS.signalGreenText;
  ctx.lineWidth = Math.max(0.8, 0.18 * scale);
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 0.9 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = dangerNow ? THEME_TOKENS.signalRedText : THEME_TOKENS.signalGreenText;
  ctx.font = `700 ${Math.max(8, 1.75 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2, pillW - 2.4 * scale);
}

export function drawBoxAStatusOverlay(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
  reducedMotion: boolean,
): void {
  const hasBlocked = world.vehicles.some((v) => v.blockedInBoxA);
  const dangerNow =
    hasBlocked && (world.mode === 'BASELINE' || world.signal.nodeA.mainLamp === 'RED');
  const clearedSolution =
    !hasBlocked &&
    world.mode === 'SOLUTION' &&
    world.signal.nodeA.mainLamp === 'RED';

  if (!dangerNow && !clearedSolution) {
    return;
  }

  const x0 = WORLD_GEOMETRY.boxAMinX * scale;
  const y0 = WORLD_GEOMETRY.mainRoadMinY * scale;
  const boxW = (WORLD_GEOMETRY.boxAMaxX - WORLD_GEOMETRY.boxAMinX) * scale;
  const boxH = (WORLD_GEOMETRY.mainRoadMaxY - WORLD_GEOMETRY.mainRoadMinY) * scale;

  ctx.save();
  if (dangerNow) {
    drawBlockedBoxAFrame(ctx, x0, y0, boxW, boxH, scale, world.timeSec, reducedMotion);
  } else {
    drawClearedBoxAFrame(ctx, x0, y0, boxW, boxH, scale);
  }
  ctx.setLineDash([]);
  drawBoxAPillLabel(ctx, x0, y0, boxW, scale, dangerNow);
  ctx.restore();
}

export function drawAdvisoryLedBoard(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  if (world.mode !== 'SOLUTION' || !world.occupancy.advisoryNoEntry) {
    return;
  }

  const bx = 4.5 * scale;
  const by = 28.0 * scale;
  const bw = 31 * scale;
  const bh = 5.2 * scale;

  ctx.save();
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.strokeStyle = THEME_TOKENS.signalYellow;
  ctx.lineWidth = Math.max(1, 0.2 * scale);
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 0.9 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = THEME_TOKENS.signalYellow;
  ctx.font = `700 ${Math.max(7.5, 1.55 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LỐI RA ĐÃ KÍN – KHÔNG VÀO NÚT', bx + bw / 2, by + bh / 2, bw - 2 * scale);
  ctx.restore();
}
