import { WORLD_GEOMETRY } from '../core/geometry';
import { THEME_TOKENS } from './themeTokens';

interface BuildingBlock {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

// Placed strictly outside road/rail corridors, signal card, and text labels
const ARCHITECTURAL_BLOCKS: readonly BuildingBlock[] = [
  { x: 6, y: 7, w: 22, h: 14 },
  { x: 33, y: 9, w: 19, h: 12 },
  { x: 8, y: 25, w: 19, h: 11 },
  { x: 33, y: 25, w: 16, h: 10 },
  { x: 75, y: 7, w: 11, h: 16 },
  { x: 75, y: 27, w: 11, h: 13 },
  { x: 140, y: 6, w: 15, h: 13 },
  { x: 123, y: 24, w: 15, h: 16 },
  { x: 141, y: 26, w: 14, h: 14 },
  { x: 6, y: 69, w: 23, h: 13 },
  { x: 34, y: 69, w: 22, h: 11 },
  { x: 8, y: 85, w: 19, h: 11 },
  { x: 75, y: 71, w: 11, h: 15 },
  { x: 75, y: 90, w: 11, h: 14 },
];

function drawArchitecturalBlocks(ctx: CanvasRenderingContext2D, scale: number): void {
  ctx.save();
  for (const b of ARCHITECTURAL_BLOCKS) {
    const bx = b.x * scale;
    const by = b.y * scale;
    const bw = b.w * scale;
    const bh = b.h * scale;
    const shadow = 0.85 * scale;

    ctx.fillStyle = THEME_TOKENS.buildingShadow;
    ctx.beginPath();
    ctx.roundRect(bx + shadow, by + shadow, bw, bh, 0.9 * scale);
    ctx.fill();

    ctx.fillStyle = THEME_TOKENS.buildingFill;
    ctx.strokeStyle = THEME_TOKENS.buildingStroke;
    ctx.lineWidth = Math.max(0.8, 0.18 * scale);
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 0.9 * scale);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoadArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  dir: 'down' | 'up' | 'left',
): void {
  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(1.2, size * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (dir === 'down') {
    ctx.moveTo(cx, cy - size * 0.6);
    ctx.lineTo(cx, cy + size * 0.6);
    ctx.moveTo(cx - size * 0.35, cy + size * 0.25);
    ctx.lineTo(cx, cy + size * 0.6);
    ctx.lineTo(cx + size * 0.35, cy + size * 0.25);
  } else if (dir === 'up') {
    ctx.moveTo(cx, cy + size * 0.6);
    ctx.lineTo(cx, cy - size * 0.6);
    ctx.moveTo(cx - size * 0.35, cy - size * 0.25);
    ctx.lineTo(cx, cy - size * 0.6);
    ctx.lineTo(cx + size * 0.35, cy - size * 0.25);
  } else {
    ctx.moveTo(cx + size * 0.2, cy + size * 0.6);
    ctx.lineTo(cx + size * 0.2, cy - size * 0.1);
    ctx.quadraticCurveTo(cx + size * 0.2, cy - size * 0.4, cx - size * 0.2, cy - size * 0.4);
    ctx.lineTo(cx - size * 0.5, cy - size * 0.4);
    ctx.moveTo(cx - size * 0.25, cy - size * 0.65);
    ctx.lineTo(cx - size * 0.55, cy - size * 0.4);
    ctx.lineTo(cx - size * 0.25, cy - size * 0.15);
  }
  ctx.stroke();
  ctx.restore();
}

function drawZebraCrosswalk(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  orientation: 'horizontal' | 'vertical',
  scale: number,
): void {
  ctx.save();
  ctx.fillStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.72;
  if (orientation === 'horizontal') {
    const step = 2.1 * scale;
    const stripeW = 1.05 * scale;
    for (let sx = x; sx + stripeW <= x + w; sx += step) {
      ctx.fillRect(sx, y, stripeW, h);
    }
  } else {
    const step = 2.1 * scale;
    const stripeH = 1.05 * scale;
    for (let sy = y; sy + stripeH <= y + h; sy += step) {
      ctx.fillRect(x, sy, w, stripeH);
    }
  }
  ctx.restore();
}

export function drawRoadsAndTracks(ctx: CanvasRenderingContext2D, scale: number): void {
  const w = WORLD_GEOMETRY.worldWidthM * scale;
  const h = WORLD_GEOMETRY.worldHeightM * scale;
  const extLeft = -120 * scale;

  ctx.fillStyle = THEME_TOKENS.grass;
  ctx.fillRect(extLeft, 0, w - extLeft + 120 * scale, h);
  drawArchitecturalBlocks(ctx, scale);

  const pttTop = WORLD_GEOMETRY.phanTrongTueMinY * scale;
  const pttH = (WORLD_GEOMETRY.phanTrongTueMaxY - WORLD_GEOMETRY.phanTrongTueMinY) * scale;
  const nhLeft = WORLD_GEOMETRY.ngocHoiMinX * scale;
  const nhRight = WORLD_GEOMETRY.ngocHoiMaxX * scale;
  const nhW = nhRight - nhLeft;
  const sidewalkW = 2.4 * scale;

  ctx.fillStyle = THEME_TOKENS.curb;
  ctx.fillRect(extLeft, pttTop - sidewalkW - 0.3 * scale, nhRight - extLeft, pttH + (sidewalkW + 0.3 * scale) * 2);
  ctx.fillRect(nhLeft - sidewalkW - 0.3 * scale, 0, nhW + (sidewalkW + 0.3 * scale) * 2, h);

  ctx.fillStyle = THEME_TOKENS.sidewalk;
  ctx.fillRect(extLeft, pttTop - sidewalkW, nhRight - extLeft, pttH + sidewalkW * 2);
  ctx.fillRect(nhLeft - sidewalkW, 0, nhW + sidewalkW * 2, h);

  ctx.fillStyle = THEME_TOKENS.asphalt;
  ctx.fillRect(extLeft, pttTop, nhRight - extLeft, pttH);
  ctx.fillRect(nhLeft, 0, nhW, h);

  drawZebraCrosswalk(ctx, 93.2 * scale, 44.6 * scale, 21.6 * scale, 2.4 * scale, 'horizontal', scale);
  drawZebraCrosswalk(ctx, 93.2 * scale, 70.0 * scale, 21.6 * scale, 2.4 * scale, 'horizontal', scale);
  drawZebraCrosswalk(ctx, 87.6 * scale, 49.0 * scale, 2.4 * scale, 12.0 * scale, 'vertical', scale);

  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneYellow;
  ctx.lineWidth = Math.max(1.2, 0.24 * scale);
  const nhCenter = 104 * scale;
  const gap = 0.36 * scale;
  ctx.beginPath();
  for (const offset of [-gap, gap]) {
    ctx.moveTo(nhCenter + offset, 0);
    ctx.lineTo(nhCenter + offset, 44.2 * scale);
    ctx.moveTo(nhCenter + offset, WORLD_GEOMETRY.stopLineY * scale);
    ctx.lineTo(nhCenter + offset, h);
  }
  ctx.stroke();

  ctx.setLineDash([2.2 * scale, 1.8 * scale]);
  ctx.lineWidth = Math.max(1.4, 0.32 * scale);
  ctx.beginPath();
  ctx.moveTo(extLeft, 55 * scale);
  ctx.lineTo(87 * scale, 55 * scale);
  ctx.stroke();

  ctx.strokeStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = Math.max(1, 0.22 * scale);
  ctx.setLineDash([1.6 * scale, 2.0 * scale]);
  for (const laneDividerX of [98, 110]) {
    ctx.beginPath();
    ctx.moveTo(laneDividerX * scale, 0);
    ctx.lineTo(laneDividerX * scale, 44.2 * scale);
    ctx.moveTo(laneDividerX * scale, WORLD_GEOMETRY.stopLineY * scale);
    ctx.lineTo(laneDividerX * scale, h);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(1, 0.22 * scale);
  ctx.setLineDash([1.5 * scale, 1.5 * scale]);
  ctx.beginPath();
  ctx.arc(
    91.5 * scale,
    WORLD_GEOMETRY.stopLineY * scale,
    WORLD_GEOMETRY.turnRadiusM * scale,
    0,
    -Math.PI / 2,
    true,
  );
  ctx.stroke();
  ctx.restore();

  drawRoadArrow(ctx, 95 * scale, 20 * scale, 2.5 * scale, 'down');
  drawRoadArrow(ctx, 101 * scale, 20 * scale, 2.5 * scale, 'down');
  drawRoadArrow(ctx, 107 * scale, 84 * scale, 2.5 * scale, 'left');
  drawRoadArrow(ctx, 113 * scale, 84 * scale, 2.5 * scale, 'up');

  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = Math.max(1, 0.25 * scale);
  ctx.beginPath();
  ctx.moveTo(78.5 * scale, 56.5 * scale);
  ctx.lineTo(82.5 * scale, 60.5 * scale);
  ctx.moveTo(82.5 * scale, 56.5 * scale);
  ctx.lineTo(78.5 * scale, 60.5 * scale);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = THEME_TOKENS.laneWhite;
  ctx.fillRect(104.2 * scale, WORLD_GEOMETRY.stopLineY * scale, 5.6 * scale, 0.8 * scale);

  const trackX = WORLD_GEOMETRY.railwayCenterX * scale;
  ctx.fillStyle = THEME_TOKENS.ballast;
  ctx.fillRect(trackX - 3.2 * scale, 0, 6.4 * scale, h);

  ctx.fillStyle = THEME_TOKENS.sleeper;
  for (let y = 1; y < WORLD_GEOMETRY.worldHeightM; y += 2.2) {
    ctx.fillRect(trackX - 2.4 * scale, y * scale, 4.8 * scale, 0.72 * scale);
  }

  ctx.fillStyle = THEME_TOKENS.railSteel;
  ctx.fillRect(trackX - 1.35 * scale, 0, 0.55 * scale, h);
  ctx.fillRect(trackX + 0.8 * scale, 0, 0.55 * scale, h);
  ctx.fillStyle = THEME_TOKENS.railHighlight;
  ctx.fillRect(trackX - 1.2 * scale, 0, 0.18 * scale, h);
  ctx.fillRect(trackX + 0.95 * scale, 0, 0.18 * scale, h);

  ctx.save();
  ctx.fillStyle = THEME_TOKENS.textPrimary;
  ctx.font = `700 ${Math.max(10, 2.35 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Đường nhánh', 4.5 * scale, 42.6 * scale, 54 * scale);
  ctx.fillText('Đường chính', 119.8 * scale, 14.5 * scale, 36 * scale);
  ctx.font = `700 ${Math.max(9.5, 2.1 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.fillText('Đường sắt', 36 * scale, 102 * scale, 26 * scale);
  ctx.restore();
}
