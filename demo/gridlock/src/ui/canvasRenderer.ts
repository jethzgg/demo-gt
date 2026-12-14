import { WORLD_GEOMETRY } from '../core/geometry';
import type {
  IntersectionSignalState,
  PhaseLampState,
  Vehicle,
  WorldMetrics,
  WorldState,
} from '../core/types';
import { drawOccupancyStrip } from './occupancyStripLayer';
import { drawCorridorMap } from './roadMapLayer';
import {
  drawAdvisoryLedBoard,
  drawBoxAStatusOverlay,
  drawCellOccupancyOverlay,
} from './sceneLayers';
import { THEME_TOKENS } from './themeTokens';

export interface RenderOptions {
  readonly panelTitle: string;
  readonly reducedMotion?: boolean;
}

function getLampColor(lamp: PhaseLampState): string {
  if (lamp === 'GREEN_FREE' || lamp === 'GREEN_COUNTDOWN') {
    return THEME_TOKENS.signalGreen;
  }
  if (lamp === 'YELLOW') {
    return THEME_TOKENS.signalYellow;
  }
  return THEME_TOKENS.signalRed;
}

function drawStopLineSignalBars(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  scale: number,
): void {
  const drawPair = (
    boxMinX: number,
    boxMaxX: number,
    node: IntersectionSignalState,
  ): void => {
    ctx.fillStyle = getLampColor(node.mainLamp);
    ctx.fillRect((boxMinX - 3.9) * scale, 55.4 * scale, 0.9 * scale, 10.2 * scale);
    ctx.fillRect((boxMaxX + 3.0) * scale, 44.4 * scale, 0.9 * scale, 10.2 * scale);

    ctx.fillStyle = getLampColor(node.crossLamp);
    ctx.fillRect(boxMinX * scale + 0.5 * scale, 40.0 * scale, 7.0 * scale, 0.85 * scale);
    ctx.fillRect((boxMinX + 8.5) * scale, 69.2 * scale, 7.0 * scale, 0.85 * scale);
  };

  drawPair(WORLD_GEOMETRY.boxAMinX, WORLD_GEOMETRY.boxAMaxX, world.signal.nodeA);
  drawPair(WORLD_GEOMETRY.boxBMinX, WORLD_GEOMETRY.boxBMaxX, world.signal.nodeB);
}

function drawSingleVehicle(
  ctx: CanvasRenderingContext2D,
  v: Vehicle,
  scale: number,
): void {
  const braking = v.speedMps < 0.6 && v.hasStopped;
  ctx.save();
  ctx.translate(v.x * scale, v.y * scale);
  ctx.rotate(v.headingRad);

  const len = v.lengthM * scale;
  const wid = v.widthM * scale;

  ctx.fillStyle = 'rgba(17, 24, 39, 0.18)';
  ctx.fillRect(-len + 0.25 * scale, -wid / 2 + 0.28 * scale, len, wid);

  if (v.kind === 'bus') {
    ctx.fillStyle = THEME_TOKENS.busBody;
    ctx.strokeStyle = v.blockedInBoxA ? THEME_TOKENS.primaryRed : THEME_TOKENS.busStroke;
    ctx.lineWidth = v.blockedInBoxA ? Math.max(2.2, 0.36 * scale) : Math.max(1, 0.18 * scale);
    ctx.beginPath();
    ctx.roundRect(-len, -wid / 2, len, wid, 0.45 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME_TOKENS.busRoof;
    ctx.fillRect(-len * 0.88, -wid * 0.38, len * 0.65, wid * 0.76);
    ctx.fillStyle = THEME_TOKENS.carStroke;
    ctx.fillRect(-len * 0.16, -wid * 0.38, len * 0.12, wid * 0.76);
  } else if (v.kind === 'motorbike') {
    ctx.fillStyle = THEME_TOKENS.motoBody;
    ctx.strokeStyle = v.blockedInBoxA ? THEME_TOKENS.primaryRed : THEME_TOKENS.motoStroke;
    ctx.lineWidth = Math.max(0.9, 0.15 * scale);
    ctx.beginPath();
    ctx.roundRect(-len, -wid / 2, len, wid, 0.25 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME_TOKENS.carStroke;
    ctx.beginPath();
    ctx.arc(-len * 0.42, 0, wid * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const isCross = v.stream !== 'MAIN_EB' && v.stream !== 'MAIN_WB';
    ctx.fillStyle = isCross ? THEME_TOKENS.carCross : THEME_TOKENS.carMain;
    ctx.strokeStyle = v.blockedInBoxA ? THEME_TOKENS.primaryRed : THEME_TOKENS.carStroke;
    ctx.lineWidth = v.blockedInBoxA ? Math.max(2.0, 0.32 * scale) : Math.max(1, 0.18 * scale);
    ctx.beginPath();
    ctx.roundRect(-len, -wid / 2, len, wid, 0.5 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME_TOKENS.carStroke;
    ctx.fillRect(-len * 0.36, -wid * 0.36, len * 0.2, wid * 0.72);
  }

  if (braking) {
    ctx.fillStyle = THEME_TOKENS.signalRed;
    const lightW = Math.max(1.4, 0.32 * scale);
    const lightH = Math.max(1.4, wid * 0.22);
    ctx.fillRect(-len - 0.12 * scale, -wid * 0.42, lightW, lightH);
    ctx.fillRect(-len - 0.12 * scale, wid * 0.42 - lightH, lightW, lightH);
  }
  ctx.restore();
}

export function formatCountdownDigits(sec: number): string {
  const whole = Math.max(1, Math.ceil(sec - 1e-6));
  return String(whole).padStart(2, '0');
}

interface LedReadout {
  readonly text: string;
  readonly color: string;
  readonly isDigits: boolean;
}

function resolveAxisLedReadout(
  lamp: PhaseLampState,
  phaseRemainingSec: number,
  redCountdownSec: number | null,
): LedReadout {
  if (lamp === 'GREEN_COUNTDOWN') {
    return {
      text: formatCountdownDigits(phaseRemainingSec),
      color: THEME_TOKENS.signalGreen,
      isDigits: true,
    };
  }
  if (lamp === 'YELLOW') {
    return {
      text: formatCountdownDigits(phaseRemainingSec),
      color: THEME_TOKENS.signalYellow,
      isDigits: true,
    };
  }
  if (lamp === 'GREEN_FREE') {
    return { text: 'XANH', color: THEME_TOKENS.signalGreen, isDigits: false };
  }
  if (redCountdownSec !== null) {
    return {
      text: formatCountdownDigits(redCountdownSec),
      color: THEME_TOKENS.signalRed,
      isDigits: true,
    };
  }
  return { text: 'ĐỎ', color: THEME_TOKENS.signalRed, isDigits: false };
}

function drawLampCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  scale: number,
  reducedMotion: boolean,
): void {
  ctx.save();
  if (!reducedMotion) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 2.8 * scale;
  }
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.0 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 2.5 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawAxisLedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number,
  lamp: PhaseLampState,
  phaseRemainingSec: number,
  redCountdownSec: number | null,
): void {
  ctx.fillStyle = THEME_TOKENS.surfacePanel;
  ctx.strokeStyle = THEME_TOKENS.borderStrong;
  ctx.lineWidth = Math.max(0.8, 0.14 * scale);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 0.85 * scale);
  ctx.fill();
  ctx.stroke();

  const readout = resolveAxisLedReadout(lamp, phaseRemainingSec, redCountdownSec);
  ctx.fillStyle = readout.color;
  ctx.font = readout.isDigits
    ? `700 ${Math.max(10.5, 3.0 * scale)}px ${THEME_TOKENS.fontMono}`
    : `700 ${Math.max(8.5, 1.85 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textY = readout.isDigits ? y + h / 2 + 0.15 * scale : y + h / 2;
  ctx.fillText(readout.text, x + w / 2, textY, w - 1.8 * scale);
}

function drawSignalCardFrame(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  scale: number,
): void {
  ctx.fillStyle = THEME_TOKENS.buildingShadow;
  ctx.beginPath();
  ctx.roundRect(x + 0.5 * scale, y + 0.5 * scale, boxW, boxH, 1.5 * scale);
  ctx.fill();

  ctx.fillStyle = THEME_TOKENS.surfaceCard;
  ctx.strokeStyle = THEME_TOKENS.borderStrong;
  ctx.lineWidth = Math.max(1, 0.22 * scale);
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 1.5 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.font = `700 ${Math.max(8, 1.65 * scale)}px ${THEME_TOKENS.fontSans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label} • TRỤC`, x + 1.8 * scale, y + 3.4 * scale, 13.5 * scale);
  ctx.fillText('CẮT NGANG', x + 16.5 * scale, y + 3.4 * scale, 13 * scale);
}

function drawSignalWidget(
  ctx: CanvasRenderingContext2D,
  label: string,
  node: IntersectionSignalState,
  xM: number,
  yM: number,
  scale: number,
  reducedMotion: boolean,
): void {
  const x = xM * scale;
  const y = yM * scale;
  const ledY = y + 16.8 * scale;
  const ledW = 13.0 * scale;
  const ledH = 7.2 * scale;
  const axes = [
    { offsetX: 1.8, lampX: 8.0, lamp: node.mainLamp, redSec: node.mainRedCountdownSec },
    { offsetX: 16.2, lampX: 23.0, lamp: node.crossLamp, redSec: node.crossRedCountdownSec },
  ] as const;

  ctx.save();
  drawSignalCardFrame(ctx, label, x, y, 31 * scale, 26 * scale, scale);
  for (const axis of axes) {
    drawLampCircle(ctx, x + axis.lampX * scale, y + 10.6 * scale, getLampColor(axis.lamp), scale, reducedMotion);
    drawAxisLedBox(
      ctx,
      x + axis.offsetX * scale,
      ledY,
      ledW,
      ledH,
      scale,
      axis.lamp,
      node.phaseRemainingSec,
      axis.redSec,
    );
  }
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
  ctx.font = `700 ${width < 460 ? 10 : 11.5}px ${THEME_TOKENS.fontSans}`;
  const maxPillW = Math.min(Math.max(90, width * 0.48), 240);
  const measuredW =
    typeof ctx.measureText === 'function' ? ctx.measureText(pillText).width : maxPillW - 18;
  const pillW = Math.min(maxPillW, Math.max(80, measuredW + 20));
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

  const pressurePct = Math.round(world.occupancy.normalizedPressure * 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = metrics.gridlockSec > 0 ? THEME_TOKENS.signalRedText : THEME_TOKENS.textSecondary;
  ctx.font = `600 ${width < 460 ? 10 : 11.5}px ${THEME_TOKENS.fontMono}`;
  const rightMaxW = Math.max(96, width - pillW - 30);
  ctx.fillText(
    `PWBP: ${pressurePct}% | Khóa nút: ${metrics.gridlockSec.toFixed(1)}s`,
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
  const stripHeight = 26;
  const headerBand = hudHeight + stripHeight;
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
  drawCorridorMap(ctx, scale);
  drawCellOccupancyOverlay(ctx, world, scale);
  drawStopLineSignalBars(ctx, world, scale);
  for (const vehicle of world.vehicles) {
    drawSingleVehicle(ctx, vehicle, scale);
  }
  drawBoxAStatusOverlay(ctx, world, scale, reducedMotion);
  drawAdvisoryLedBoard(ctx, world, scale);
  drawSignalWidget(ctx, 'Nút A', world.signal.nodeA, 4, 71, scale, reducedMotion);
  drawSignalWidget(ctx, 'Nút B', world.signal.nodeB, 122, 71, scale, reducedMotion);
  ctx.restore();

  drawTopHud(ctx, world, metrics, width, hudHeight, options);
  drawOccupancyStrip(ctx, world, 0, hudHeight, width, stripHeight);
  ctx.restore();
}
