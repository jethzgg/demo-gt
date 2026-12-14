import {
  isVehicleInBufferZone,
  isVehicleInTrackZone,
  WORLD_GEOMETRY,
} from '../core/geometry';
import type { WorldState } from '../core/types';
import { drawRoadsAndTracks } from './roadMapLayer';
import { THEME_TOKENS } from './themeTokens';

export { drawRoadsAndTracks };

function drawZoneDangerHatch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  boxW: number,
  boxH: number,
  zoneRadius: number,
  scale: number,
): void {
  // Colorblind-safe 45-degree red diagonal hatch in danger state
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, zoneRadius);
  ctx.clip();
  ctx.strokeStyle = 'rgba(217, 48, 37, 0.42)';
  ctx.lineWidth = Math.max(1.2, 0.26 * scale);
  const step = 3.2 * scale;
  for (let offset = -boxH; offset < boxW + boxH; offset += step) {
    ctx.beginPath();
    ctx.moveTo(x0 + offset, y0 + boxH);
    ctx.lineTo(x0 + offset + boxH, y0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawZoneBox(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  boxW: number,
  boxH: number,
  scale: number,
  dangerNow: boolean,
): void {
  const zoneRadius = 0.9 * scale;
  ctx.fillStyle = dangerNow ? 'rgba(217, 48, 37, 0.18)' : 'rgba(21, 128, 61, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, zoneRadius);
  ctx.fill();

  if (dangerNow) {
    drawZoneDangerHatch(ctx, x0, y0, boxW, boxH, zoneRadius, scale);
  }

  ctx.strokeStyle = dangerNow ? THEME_TOKENS.primaryRed : THEME_TOKENS.signalGreenText;
  ctx.lineWidth = Math.max(1.6, 0.36 * scale);
  ctx.setLineDash([1.6 * scale, 1.2 * scale]);
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, zoneRadius);
  ctx.stroke();

  if (!dangerNow) {
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(1, 0.2 * scale);
    ctx.beginPath();
    ctx.roundRect(
      x0 + 0.85 * scale,
      y0 + 0.85 * scale,
      boxW - 1.7 * scale,
      boxH - 1.7 * scale,
      zoneRadius,
    );
    ctx.stroke();
  }
}

function drawZonePill(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y1: number,
  boxW: number,
  scale: number,
  dangerNow: boolean,
): void {
  ctx.setLineDash([]);
  const label = dangerNow ? 'Còn xe vùng ray / trước rào' : 'Vùng trước rào đã trống';
  const pillW = Math.max(boxW + 10 * scale, 38 * scale);
  const pillH = 4.8 * scale;
  const pillX = x0 - 2 * scale;
  const pillY = y1 + 1.4 * scale;

  ctx.fillStyle = THEME_TOKENS.surfaceHud;
  ctx.strokeStyle = dangerNow ? THEME_TOKENS.primaryRed : THEME_TOKENS.signalGreenText;
  ctx.lineWidth = Math.max(0.8, 0.18 * scale);
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 0.9 * scale);
  ctx.fill();
  ctx.stroke();

  const iconX = pillX + 2.2 * scale;
  const iconY = pillY + pillH / 2;
  ctx.strokeStyle = dangerNow ? THEME_TOKENS.signalRedText : THEME_TOKENS.signalGreenText;
  ctx.lineWidth = Math.max(1.4, 0.28 * scale);
  ctx.beginPath();
  if (dangerNow) {
    ctx.moveTo(iconX, iconY - 1.1 * scale);
    ctx.lineTo(iconX - 1.0 * scale, iconY + 0.8 * scale);
    ctx.lineTo(iconX + 1.0 * scale, iconY + 0.8 * scale);
    ctx.closePath();
  } else {
    ctx.moveTo(iconX - 1.0 * scale, iconY);
    ctx.lineTo(iconX - 0.2 * scale, iconY + 0.8 * scale);
    ctx.lineTo(iconX + 1.1 * scale, iconY - 0.9 * scale);
  }
  ctx.stroke();

  ctx.font = `700 ${Math.max(8.5, 1.85 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.fillStyle = dangerNow ? THEME_TOKENS.signalRedText : THEME_TOKENS.signalGreenText;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pillX + 4.4 * scale, iconY, pillW - 5.4 * scale);
}

export function drawZoneGuides(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  const hasTrap = world.vehicles.some(
    (v) => isVehicleInTrackZone(v) || isVehicleInBufferZone(v),
  );
  const dangerNow = hasTrap && (world.barrier.phase !== 'OPEN' || world.mode === 'BASELINE');
  const clearedSolution =
    !hasTrap &&
    world.mode === 'SOLUTION' &&
    (world.signal.leftTurnLamp === 'RED_CLEARANCE' ||
      world.signal.leftTurnLamp === 'RED_GATE_CLOSED');

  if (!dangerNow && !clearedSolution) {
    return;
  }

  const x0 = WORLD_GEOMETRY.westBarrierX * scale;
  const x1 = WORLD_GEOMETRY.ngocHoiMinX * scale;
  const y0 = WORLD_GEOMETRY.phanTrongTueMinY * scale;
  const y1 = WORLD_GEOMETRY.phanTrongTueMaxY * scale;

  ctx.save();
  drawZoneBox(ctx, x0, y0, x1 - x0, y1 - y0, scale, dangerNow);
  drawZonePill(ctx, x0, y1, x1 - x0, scale, dangerNow);
  ctx.restore();
}

export function drawBarrier(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
  reducedMotion = false,
): void {
  const { closeRatio, bellFlashing } = world.barrier;
  const yTop = WORLD_GEOMETRY.phanTrongTueMinY * scale;
  const spanY = (WORLD_GEOMETRY.phanTrongTueMaxY - WORLD_GEOMETRY.phanTrongTueMinY) * scale;
  const angle = (-Math.PI / 2) * (1 - closeRatio);

  for (const bxM of [WORLD_GEOMETRY.eastBarrierX, WORLD_GEOMETRY.westBarrierX]) {
    const bx = bxM * scale;
    ctx.save();
    ctx.translate(bx, yTop);
    ctx.rotate(angle);

    ctx.fillStyle = THEME_TOKENS.primaryRed;
    ctx.fillRect(-0.55 * scale, 0, 1.1 * scale, spanY);
    ctx.fillStyle = THEME_TOKENS.white;
    for (let s = 1.5 * scale; s < spanY; s += 3.2 * scale) {
      ctx.fillRect(-0.55 * scale, s, 1.1 * scale, 1.5 * scale);
    }
    ctx.restore();

    ctx.fillStyle = THEME_TOKENS.surfacePanel;
    ctx.beginPath();
    ctx.arc(bx, yTop - 0.8 * scale, 1.0 * scale, 0, Math.PI * 2);
    ctx.fill();

    if (bellFlashing) {
      if (reducedMotion) {
        ctx.save();
        ctx.strokeStyle = THEME_TOKENS.primaryRed;
        ctx.lineWidth = Math.max(1.2, 0.25 * scale);
        ctx.beginPath();
        ctx.arc(bx, yTop - 0.8 * scale, 1.35 * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = THEME_TOKENS.primaryRed;
        ctx.beginPath();
        ctx.arc(bx, yTop - 0.8 * scale, 0.75 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const pulseOn = Math.floor(world.timeSec * 4) % 2 === 0;
        ctx.fillStyle = pulseOn ? THEME_TOKENS.signalRed : THEME_TOKENS.signalRedDark;
        ctx.beginPath();
        ctx.arc(bx, yTop - 0.8 * scale, 0.75 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawTrain(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  const crossingY = 55;
  const noseY = crossingY - world.train.distanceToCrossingM;
  const tailY = noseY - world.train.trainLengthM;
  if (noseY < -5 || tailY > WORLD_GEOMETRY.worldHeightM + 5) {
    return;
  }

  const drawTop = Math.max(-5, tailY) * scale;
  const drawBottom = Math.min(WORLD_GEOMETRY.worldHeightM + 5, noseY) * scale;
  const cx = WORLD_GEOMETRY.railwayCenterX * scale;
  const w = 3.8 * scale;

  ctx.save();
  ctx.fillStyle = THEME_TOKENS.buildingShadow;
  ctx.fillRect(cx - w / 2 + 0.5 * scale, drawTop + 0.5 * scale, w, drawBottom - drawTop);

  ctx.fillStyle = THEME_TOKENS.trainBody;
  ctx.strokeStyle = THEME_TOKENS.signalRedDark;
  ctx.lineWidth = Math.max(1.4, 0.24 * scale);
  ctx.fillRect(cx - w / 2, drawTop, w, drawBottom - drawTop);
  ctx.strokeRect(cx - w / 2, drawTop, w, drawBottom - drawTop);

  if (noseY >= -2 && noseY <= WORLD_GEOMETRY.worldHeightM + 4) {
    ctx.fillStyle = THEME_TOKENS.trainCab;
    ctx.fillRect(cx - w * 0.4, (noseY - 2.3) * scale, w * 0.8, 2.1 * scale);
  }
  ctx.restore();
}
