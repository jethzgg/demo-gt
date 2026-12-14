import { WORLD_GEOMETRY } from '../core/geometry';
import { THEME_TOKENS } from './themeTokens';

interface BuildingBlock {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

// Placed strictly outside roads, signal widgets, LED board, and text labels
const ARCHITECTURAL_BLOCKS: readonly BuildingBlock[] = [
  { x: 5, y: 5, w: 25, h: 11 },
  { x: 6, y: 18, w: 21, h: 8 },
  { x: 78, y: 6, w: 18, h: 14 },
  { x: 99, y: 6, w: 18, h: 12 },
  { x: 120, y: 6, w: 15, h: 14 },
  { x: 68, y: 24, w: 20, h: 12 },
  { x: 118, y: 24, w: 21, h: 12 },
  { x: 180, y: 7, w: 16, h: 15 },
  { x: 181, y: 25, w: 15, h: 12 },
  { x: 67, y: 73, w: 23, h: 13 },
  { x: 96, y: 74, w: 20, h: 12 },
  { x: 66, y: 91, w: 25, h: 12 },
  { x: 180, y: 73, w: 16, h: 14 },
  { x: 180, y: 91, w: 15, h: 12 },
];

function drawArchitecturalBlocks(ctx: CanvasRenderingContext2D, scale: number): void {
  ctx.save();
  for (const b of ARCHITECTURAL_BLOCKS) {
    const bx = b.x * scale;
    const by = b.y * scale;
    const bw = b.w * scale;
    const bh = b.h * scale;
    const shadow = 0.8 * scale;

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
  dir: 'right' | 'left' | 'down' | 'up',
): void {
  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(1.1, size * 0.2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (dir === 'right') {
    ctx.moveTo(cx - size * 0.6, cy);
    ctx.lineTo(cx + size * 0.6, cy);
    ctx.moveTo(cx + size * 0.25, cy - size * 0.35);
    ctx.lineTo(cx + size * 0.6, cy);
    ctx.lineTo(cx + size * 0.25, cy + size * 0.35);
  } else if (dir === 'left') {
    ctx.moveTo(cx + size * 0.6, cy);
    ctx.lineTo(cx - size * 0.6, cy);
    ctx.moveTo(cx - size * 0.25, cy - size * 0.35);
    ctx.lineTo(cx - size * 0.6, cy);
    ctx.lineTo(cx - size * 0.25, cy + size * 0.35);
  } else if (dir === 'down') {
    ctx.moveTo(cx, cy - size * 0.6);
    ctx.lineTo(cx, cy + size * 0.6);
    ctx.moveTo(cx - size * 0.35, cy + size * 0.25);
    ctx.lineTo(cx, cy + size * 0.6);
    ctx.lineTo(cx + size * 0.35, cy + size * 0.25);
  } else {
    ctx.moveTo(cx, cy + size * 0.6);
    ctx.lineTo(cx, cy - size * 0.6);
    ctx.moveTo(cx - size * 0.35, cy - size * 0.25);
    ctx.lineTo(cx, cy - size * 0.6);
    ctx.lineTo(cx + size * 0.35, cy - size * 0.25);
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
  const step = 2.0 * scale;
  const stripe = 1.0 * scale;
  if (orientation === 'horizontal') {
    for (let sx = x; sx + stripe <= x + w; sx += step) {
      ctx.fillRect(sx, y, stripe, h);
    }
  } else {
    for (let sy = y; sy + stripe <= y + h; sy += step) {
      ctx.fillRect(x, sy, w, stripe);
    }
  }
  ctx.restore();
}

function drawKeepClearBoxA(ctx: CanvasRenderingContext2D, scale: number): void {
  const x0 = 38.8 * scale;
  const y0 = 44.8 * scale;
  const bw = 14.4 * scale;
  const bh = 20.4 * scale;
  const radius = 0.8 * scale;
  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneYellow;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = Math.max(0.9, 0.16 * scale);
  ctx.beginPath();
  ctx.roundRect(x0, y0, bw, bh, radius);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x0, y0, bw, bh, radius);
  ctx.clip();
  const step = 4.2 * scale;
  for (let offset = -bh; offset < bw + bh; offset += step) {
    ctx.beginPath();
    ctx.moveTo(x0 + offset, y0 + bh);
    ctx.lineTo(x0 + offset + bh, y0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIntersectionMarkings(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  scale: number,
): void {
  const w = (maxX - minX) * scale;
  drawZebraCrosswalk(ctx, minX * scale + 0.6 * scale, 41.2 * scale, w - 1.2 * scale, 2.2 * scale, 'horizontal', scale);
  drawZebraCrosswalk(ctx, minX * scale + 0.6 * scale, 66.6 * scale, w - 1.2 * scale, 2.2 * scale, 'horizontal', scale);
  drawZebraCrosswalk(ctx, (minX - 2.6) * scale, 45.2 * scale, 2.0 * scale, 19.6 * scale, 'vertical', scale);
  drawZebraCrosswalk(ctx, (maxX + 0.6) * scale, 45.2 * scale, 2.0 * scale, 19.6 * scale, 'vertical', scale);

  // White stop lines
  ctx.fillStyle = THEME_TOKENS.laneWhite;
  ctx.fillRect((minX - 3.6) * scale, 55.3 * scale, 0.6 * scale, 10.3 * scale);
  ctx.fillRect((maxX + 3.0) * scale, 44.4 * scale, 0.6 * scale, 10.3 * scale);
  ctx.fillRect(minX * scale + 0.4 * scale, 40.3 * scale, (w / 2) - 0.8 * scale, 0.55 * scale);
  ctx.fillRect(minX * scale + w / 2 + 0.4 * scale, 69.2 * scale, (w / 2) - 0.8 * scale, 0.55 * scale);
}

export function drawCorridorMap(ctx: CanvasRenderingContext2D, scale: number): void {
  const w = WORLD_GEOMETRY.worldWidthM * scale;
  const h = WORLD_GEOMETRY.worldHeightM * scale;
  const extX = -40 * scale;
  const extW = w + 80 * scale;

  ctx.fillStyle = THEME_TOKENS.grass;
  ctx.fillRect(extX, 0, extW, h);
  drawArchitecturalBlocks(ctx, scale);

  const mainTop = WORLD_GEOMETRY.mainRoadMinY * scale;
  const mainH = (WORLD_GEOMETRY.mainRoadMaxY - WORLD_GEOMETRY.mainRoadMinY) * scale;
  const aLeft = WORLD_GEOMETRY.boxAMinX * scale;
  const aW = (WORLD_GEOMETRY.boxAMaxX - WORLD_GEOMETRY.boxAMinX) * scale;
  const bLeft = WORLD_GEOMETRY.boxBMinX * scale;
  const bW = (WORLD_GEOMETRY.boxBMaxX - WORLD_GEOMETRY.boxBMinX) * scale;
  const sw = 2.0 * scale;

  // Curbs & sidewalks
  ctx.fillStyle = THEME_TOKENS.curb;
  ctx.fillRect(extX, mainTop - sw - 0.3 * scale, extW, mainH + (sw + 0.3 * scale) * 2);
  ctx.fillRect(aLeft - sw - 0.3 * scale, 0, aW + (sw + 0.3 * scale) * 2, h);
  ctx.fillRect(bLeft - sw - 0.3 * scale, 0, bW + (sw + 0.3 * scale) * 2, h);

  ctx.fillStyle = THEME_TOKENS.sidewalk;
  ctx.fillRect(extX, mainTop - sw, extW, mainH + sw * 2);
  ctx.fillRect(aLeft - sw, 0, aW + sw * 2, h);
  ctx.fillRect(bLeft - sw, 0, bW + sw * 2, h);

  // Asphalt carriageways
  ctx.fillStyle = THEME_TOKENS.asphalt;
  ctx.fillRect(extX, mainTop, extW, mainH);
  ctx.fillRect(aLeft, 0, aW, h);
  ctx.fillRect(bLeft, 0, bW, h);

  drawKeepClearBoxA(ctx, scale);
  drawIntersectionMarkings(ctx, WORLD_GEOMETRY.boxAMinX, WORLD_GEOMETRY.boxAMaxX, scale);
  drawIntersectionMarkings(ctx, WORLD_GEOMETRY.boxBMinX, WORLD_GEOMETRY.boxBMaxX, scale);

  // Yellow double centerline on main & cross roads
  ctx.save();
  ctx.strokeStyle = THEME_TOKENS.laneYellow;
  ctx.lineWidth = Math.max(1.0, 0.2 * scale);
  const gap = 0.32 * scale;
  const mainMid = WORLD_GEOMETRY.mainCenterY * scale;
  ctx.beginPath();
  for (const offset of [-gap, gap]) {
    ctx.moveTo(extX, mainMid + offset);
    ctx.lineTo(35.2 * scale, mainMid + offset);
    ctx.moveTo(56.8 * scale, mainMid + offset);
    ctx.lineTo(155.2 * scale, mainMid + offset);
    ctx.moveTo(176.8 * scale, mainMid + offset);
    ctx.lineTo(extX + extW, mainMid + offset);
  }
  for (const crossCenter of [46 * scale, 166 * scale]) {
    for (const offset of [-gap, gap]) {
      ctx.moveTo(crossCenter + offset, 0);
      ctx.lineTo(crossCenter + offset, 41.0 * scale);
      ctx.moveTo(crossCenter + offset, 69.0 * scale);
      ctx.lineTo(crossCenter + offset, h);
    }
  }
  ctx.stroke();

  // Subtle dashed sub-lane dividers
  ctx.strokeStyle = THEME_TOKENS.laneWhite;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(0.8, 0.16 * scale);
  ctx.setLineDash([1.6 * scale, 2.0 * scale]);
  ctx.beginPath();
  for (const laneY of [49.3 * scale, 58.9 * scale, 62.1 * scale]) {
    ctx.moveTo(extX, laneY);
    ctx.lineTo(35 * scale, laneY);
    ctx.moveTo(57 * scale, laneY);
    ctx.lineTo(155 * scale, laneY);
    ctx.moveTo(177 * scale, laneY);
    ctx.lineTo(extX + extW, laneY);
  }
  ctx.stroke();
  ctx.restore();

  // Road arrows
  drawRoadArrow(ctx, 20 * scale, 60.5 * scale, 2.2 * scale, 'right');
  drawRoadArrow(ctx, 100 * scale, 60.5 * scale, 2.2 * scale, 'right');
  drawRoadArrow(ctx, 100 * scale, 49.3 * scale, 2.2 * scale, 'left');
  drawRoadArrow(ctx, 42 * scale, 22 * scale, 2.0 * scale, 'down');
  drawRoadArrow(ctx, 50 * scale, 88 * scale, 2.0 * scale, 'up');
  drawRoadArrow(ctx, 162 * scale, 22 * scale, 2.0 * scale, 'down');
  drawRoadArrow(ctx, 170 * scale, 88 * scale, 2.0 * scale, 'up');

  // Neutral labels (no specific street or city names)
  ctx.save();
  ctx.fillStyle = THEME_TOKENS.textPrimary;
  ctx.font = `700 ${Math.max(9.5, 2.1 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Trục chính', 5.5 * scale, 41.2 * scale, 21 * scale);
  ctx.fillText('Đường cắt A', 57 * scale, 14 * scale, 19 * scale);
  ctx.fillText('Đường cắt B', 137 * scale, 14 * scale, 18 * scale);

  ctx.font = `700 ${Math.max(9, 1.85 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.fillText('Nút A', 57 * scale, 41.2 * scale, 14 * scale);
  ctx.fillText('Nút B', 177.5 * scale, 41.2 * scale, 14 * scale);
  ctx.restore();
}
