import { isVehicleBlockingOpposite, WORLD_GEOMETRY } from '../core/geometry';
import type { LampState, WorldMetrics, WorldState } from '../core/types';
import { drawRailRadar } from './railRadarLayer';
import {
  drawBarrier,
  drawRoadsAndTracks,
  drawTrain,
  drawZoneGuides,
} from './sceneLayers';
import { THEME_TOKENS } from './themeTokens';

export interface RenderOptions {
  readonly panelTitle: string;
  readonly reducedMotion?: boolean;
}

function drawArrowPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  kind: 'straight' | 'left',
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'straight') {
    ctx.moveTo(cx, cy + size * 0.45);
    ctx.lineTo(cx, cy - size * 0.42);
    ctx.moveTo(cx - size * 0.28, cy - size * 0.14);
    ctx.lineTo(cx, cy - size * 0.45);
    ctx.lineTo(cx + size * 0.28, cy - size * 0.14);
  } else {
    ctx.moveTo(cx + size * 0.24, cy + size * 0.45);
    ctx.lineTo(cx + size * 0.24, cy - size * 0.05);
    ctx.quadraticCurveTo(cx + size * 0.24, cy - size * 0.3, cx - size * 0.05, cy - size * 0.3);
    ctx.lineTo(cx - size * 0.36, cy - size * 0.3);
    ctx.moveTo(cx - size * 0.16, cy - size * 0.5);
    ctx.lineTo(cx - size * 0.4, cy - size * 0.3);
    ctx.lineTo(cx - size * 0.16, cy - size * 0.1);
  }
  ctx.stroke();
  ctx.restore();
}

function drawVehicles(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  for (const v of world.vehicles) {
    const blocking = isVehicleBlockingOpposite(v);
    const braking = v.speedMps < 0.5 && v.hasStopped;
    ctx.save();
    ctx.translate(v.pose.x * scale, v.pose.y * scale);
    ctx.rotate(v.pose.headingRad);

    const len = v.lengthM * scale;
    const wid = v.widthM * scale;

    // Subtle daylight contact shadow
    ctx.fillStyle = 'rgba(17, 24, 39, 0.18)';
    ctx.fillRect(-len + 0.25 * scale, -wid / 2 + 0.3 * scale, len, wid);

    if (v.kind === 'truck') {
      const cabLen = 2.6 * scale;
      ctx.fillStyle = THEME_TOKENS.truckBody;
      ctx.strokeStyle = blocking ? THEME_TOKENS.primaryRed : THEME_TOKENS.truckStroke;
      ctx.lineWidth = blocking ? Math.max(2.4, 0.42 * scale) : Math.max(1, 0.2 * scale);
      ctx.fillRect(-len, -wid / 2, len - cabLen - 0.3 * scale, wid);
      ctx.strokeRect(-len, -wid / 2, len - cabLen - 0.3 * scale, wid);

      ctx.fillStyle = THEME_TOKENS.truckCab;
      ctx.fillRect(-cabLen, -wid / 2, cabLen, wid);
      ctx.strokeRect(-cabLen, -wid / 2, cabLen, wid);

      // Windshield detail
      ctx.fillStyle = THEME_TOKENS.carStroke;
      ctx.fillRect(-cabLen * 0.46, -wid * 0.36, cabLen * 0.28, wid * 0.72);
    } else if (v.kind === 'motorbike') {
      ctx.fillStyle = THEME_TOKENS.motoBody;
      ctx.strokeStyle = THEME_TOKENS.motoStroke;
      ctx.lineWidth = Math.max(1, 0.16 * scale);
      ctx.beginPath();
      ctx.roundRect(-len, -wid / 2, len, wid, 0.25 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME_TOKENS.carStroke;
      ctx.beginPath();
      ctx.arc(-len * 0.42, 0, wid * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle =
        v.stream === 'SB_STRAIGHT' ? THEME_TOKENS.carOpposite : THEME_TOKENS.carMain;
      ctx.strokeStyle = THEME_TOKENS.carStroke;
      ctx.lineWidth = Math.max(1, 0.18 * scale);
      ctx.beginPath();
      ctx.roundRect(-len, -wid / 2, len, wid, 0.55 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME_TOKENS.carStroke;
      ctx.fillRect(-len * 0.36, -wid * 0.36, len * 0.2, wid * 0.72);
    }

    // Rear red brake lights on stopped vehicles
    if (braking) {
      ctx.fillStyle = THEME_TOKENS.signalRed;
      const lightW = Math.max(1.5, 0.35 * scale);
      const lightH = Math.max(1.5, wid * 0.22);
      ctx.fillRect(-len - 0.15 * scale, -wid * 0.42, lightW, lightH);
      ctx.fillRect(-len - 0.15 * scale, wid * 0.42 - lightH, lightW, lightH);
    }
    ctx.restore();

    if (blocking) {
      ctx.save();
      const calloutText = 'Thùng xe chắn chiều đi thẳng';
      ctx.font = `700 ${Math.max(9, 1.95 * scale)}px ${THEME_TOKENS.fontSans}`;
      const maxBadgeW = 46 * scale;
      const measuredW =
        typeof ctx.measureText === 'function' ? ctx.measureText(calloutText).width : maxBadgeW - 3.6 * scale;
      const badgeW = Math.min(maxBadgeW, Math.max(24 * scale, measuredW + 3.6 * scale));
      const badgeX = 87 * scale;
      const badgeY = 39.2 * scale;
      ctx.strokeStyle = THEME_TOKENS.primaryRed;
      ctx.lineWidth = Math.max(1.3, 0.24 * scale);
      ctx.beginPath();
      ctx.moveTo(badgeX + Math.min(10 * scale, badgeW * 0.35), badgeY + 5.2 * scale);
      ctx.lineTo(v.pose.x * scale + 2 * scale, v.pose.y * scale);
      ctx.stroke();

      ctx.fillStyle = THEME_TOKENS.primaryRed;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, 5.2 * scale, 1 * scale);
      ctx.fill();
      ctx.fillStyle = THEME_TOKENS.white;
      ctx.fillText(calloutText, badgeX + 1.8 * scale, badgeY + 3.4 * scale, badgeW - 3.6 * scale);
      ctx.restore();
    }
  }
}

function getLampColor(lamp: LampState): string {
  if (lamp === 'GREEN_FREE' || lamp === 'GREEN_COUNTDOWN') {
    return THEME_TOKENS.signalGreen;
  }
  if (lamp === 'YELLOW') {
    return THEME_TOKENS.signalYellow;
  }
  return THEME_TOKENS.signalRed;
}

function drawSignalGantry(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
  reducedMotion: boolean,
): void {
  const x = 120 * scale;
  const y = 71 * scale;
  const boxW = 35 * scale;
  const boxH = 27 * scale;

  ctx.save();
  ctx.fillStyle = THEME_TOKENS.buildingShadow;
  ctx.beginPath();
  ctx.roundRect(x + 0.6 * scale, y + 0.6 * scale, boxW, boxH, 1.8 * scale);
  ctx.fill();

  ctx.fillStyle = THEME_TOKENS.surfaceCard;
  ctx.strokeStyle = THEME_TOKENS.borderStrong;
  ctx.lineWidth = Math.max(1, 0.24 * scale);
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 1.8 * scale);
  ctx.fill();
  ctx.stroke();

  const lamp = world.signal.leftTurnLamp;
  const leftLabel =
    lamp === 'GREEN_FREE' || lamp === 'GREEN_COUNTDOWN'
      ? 'RẼ TRÁI • XANH'
      : lamp === 'YELLOW'
        ? 'RẼ TRÁI • VÀNG'
        : 'RẼ TRÁI • ĐỎ';
  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.font = `700 ${Math.max(8, 1.75 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.fillText('ĐI THẲNG', x + 2.2 * scale, y + 3.8 * scale, 12.5 * scale);
  ctx.fillText(leftLabel, x + 16.0 * scale, y + 3.8 * scale, 17.5 * scale);

  // Dark optical lamp housings keep green/yellow/red arrows crisp in daylight
  const sCx = x + 7.5 * scale;
  const sCy = y + 11.4 * scale;
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.beginPath();
  ctx.arc(sCx, sCy, 4.6 * scale, 0, Math.PI * 2);
  ctx.fill();
  drawArrowPath(ctx, sCx, sCy, 5.8 * scale, 'straight', THEME_TOKENS.signalGreen);

  const lCx = x + 24.0 * scale;
  const lCy = y + 11.4 * scale;
  const leftColor = getLampColor(world.signal.leftTurnLamp);
  ctx.save();
  if (!reducedMotion) {
    ctx.shadowColor = leftColor;
    ctx.shadowBlur = 3.5 * scale;
  }
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.beginPath();
  ctx.arc(lCx, lCy, 4.6 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawArrowPath(ctx, lCx, lCy, 5.8 * scale, 'left', leftColor);

  const ledX = x + 15.8 * scale;
  const ledY = y + 18.0 * scale;
  const ledW = 16.4 * scale;
  const ledH = 6.8 * scale;
  const ledMaxW = ledW - 1.6 * scale;
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.strokeStyle = THEME_TOKENS.borderStrong;
  ctx.lineWidth = Math.max(0.8, 0.14 * scale);
  ctx.beginPath();
  ctx.roundRect(ledX, ledY, ledW, ledH, 0.9 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lamp === 'GREEN_COUNTDOWN' || lamp === 'YELLOW') {
    const val = Math.max(1, Math.ceil(world.signal.phaseRemainingSec));
    const text = val < 10 ? `0${val}` : String(val);
    ctx.fillStyle =
      lamp === 'GREEN_COUNTDOWN' ? THEME_TOKENS.signalGreen : THEME_TOKENS.signalYellow;
    ctx.font = `700 ${Math.max(12, 4.6 * scale)}px ${THEME_TOKENS.fontMono}`;
    ctx.fillText(text, ledX + ledW / 2, ledY + ledH / 2 + 0.2 * scale, ledMaxW);
  } else if (lamp === 'GREEN_FREE') {
    ctx.fillStyle = THEME_TOKENS.railHighlight;
    ctx.font = `700 ${Math.max(8, 1.9 * scale)}px ${THEME_TOKENS.fontSans}`;
    ctx.fillText('TỰ DO', ledX + ledW / 2, ledY + ledH / 2, ledMaxW);
  } else {
    ctx.fillStyle = THEME_TOKENS.signalRed;
    ctx.font = `700 ${Math.max(9, 1.95 * scale)}px ${THEME_TOKENS.fontSans}`;
    const redLabel =
      lamp === 'RED_GATE_CLOSED'
        ? 'ĐÓNG CHẮN'
        : lamp === 'RED_RECOVERY'
          ? `PHỤC HỒI ${Math.max(1, Math.ceil(world.signal.phaseRemainingSec))}s`
          : 'ĐỎ XẢ';
    ctx.fillText(redLabel, ledX + ledW / 2, ledY + ledH / 2, ledMaxW);
  }

  ctx.fillStyle = THEME_TOKENS.signalGreenText;
  ctx.font = `700 ${Math.max(8, 1.9 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.fillText('XANH', sCx, ledY + ledH / 2, 11 * scale);
  ctx.restore();
}

function drawTopHud(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  metrics: WorldMetrics,
  width: number,
  hudHeight: number,
  options: RenderOptions,
): void {
  ctx.save();
  ctx.fillStyle = THEME_TOKENS.surfaceHud;
  ctx.fillRect(0, 0, width, hudHeight);
  ctx.fillStyle = THEME_TOKENS.borderLight;
  ctx.fillRect(0, hudHeight - 1, width, 1);

  const isSol = world.mode === 'SOLUTION';
  const pillText = options.panelTitle;
  ctx.font = `700 ${width < 460 ? 10.5 : 11.5}px ${THEME_TOKENS.fontSans}`;
  const maxPillW = Math.min(Math.max(84, width * 0.44), 216);
  const measuredPillW =
    typeof ctx.measureText === 'function' ? ctx.measureText(pillText).width : maxPillW - 18;
  const pillW = Math.min(maxPillW, Math.max(76, measuredPillW + 20));
  const pillH = 22;
  const pillY = (hudHeight - pillH) / 2;
  ctx.fillStyle = isSol ? THEME_TOKENS.signalGreenSoft : THEME_TOKENS.signalRedSoft;
  ctx.beginPath();
  ctx.roundRect(10, pillY, pillW, pillH, 999);
  ctx.fill();

  ctx.fillStyle = isSol ? THEME_TOKENS.signalGreenText : THEME_TOKENS.signalRedText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, 20, hudHeight / 2, pillW - 18);

  ctx.textAlign = 'right';
  ctx.fillStyle =
    metrics.oppositeBlockedSec > 0 ? THEME_TOKENS.signalRedText : THEME_TOKENS.textSecondary;
  ctx.font = `600 ${width < 460 ? 10 : 11.5}px ${THEME_TOKENS.fontMono}`;
  const rightMaxW = Math.max(96, width - pillW - 30);
  ctx.fillText(
    `Chặn thẳng: ${metrics.oppositeBlockedSec.toFixed(1)}s | Dừng: ${metrics.oppositeStoppedVehicles} xe`,
    width - 10,
    hudHeight / 2,
    rightMaxW,
  );
  ctx.restore();
}

export function renderWorldCanvas(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  metrics: WorldMetrics,
  width: number,
  height: number,
  options: RenderOptions,
): void {
  const reducedMotion = options.reducedMotion ?? false;
  const hudHeight = 36;
  const radarHeight = 26;
  const headerBand = hudHeight + radarHeight;
  const availW = width;
  const availH = Math.max(100, height - headerBand);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  ctx.fillStyle = THEME_TOKENS.grass;
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min(
    availW / WORLD_GEOMETRY.worldWidthM,
    availH / WORLD_GEOMETRY.worldHeightM,
  );
  const offsetX = (availW - WORLD_GEOMETRY.worldWidthM * scale) / 2;
  const offsetY = headerBand + (availH - WORLD_GEOMETRY.worldHeightM * scale) / 2;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  drawRoadsAndTracks(ctx, scale);
  drawZoneGuides(ctx, world, scale);
  drawBarrier(ctx, world, scale, reducedMotion);
  drawTrain(ctx, world, scale);
  drawVehicles(ctx, world, scale);
  drawSignalGantry(ctx, world, scale, reducedMotion);
  ctx.restore();

  drawTopHud(ctx, world, metrics, width, hudHeight, options);
  drawRailRadar(ctx, world, 0, hudHeight, width, radarHeight);
  ctx.restore();
}
