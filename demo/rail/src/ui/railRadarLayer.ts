import type { WorldState } from '../core/types';
import { THEME_TOKENS } from './themeTokens';

const RADAR_MAX_DIST_M = 1200;
const SENSOR_B_DIST_M = 1000;
const LOCAL_BELL_DIST_M = 450;

export function drawRailRadar(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.fillStyle = THEME_TOKENS.surfaceRadar;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = THEME_TOKENS.borderLight;
  ctx.fillRect(x, y + height - 1, width, 1);

  const midY = y + height / 2;
  const compact = width < 460;
  const leftLabelW = compact ? 38 : 44;
  const rightEtaW = compact
    ? Math.min(118, Math.max(92, width * 0.3))
    : Math.min(180, Math.max(132, width * 0.31));
  const endTag = compact ? '0m' : 'Đường ngang';
  const endTagW = compact ? 22 : 66;
  const trackLeft = x + leftLabelW + 8;
  const trackRight = x + width - rightEtaW - endTagW - (compact ? 22 : 28);
  const trackSpan = Math.max(48, trackRight - trackLeft);

  // Left start distance ("1200m")
  ctx.fillStyle = THEME_TOKENS.textMuted;
  ctx.font = `600 10px ${THEME_TOKENS.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('1200m', x + 10, midY, leftLabelW);

  // Crossing end label ("Đường ngang" or "0m")
  ctx.fillStyle = THEME_TOKENS.textSecondary;
  ctx.font = `600 10px ${THEME_TOKENS.fontSans}`;
  ctx.fillText(endTag, trackRight + 6, midY, endTagW);

  // Radar rail line (dashed gray when baseline or upstream sensor offline)
  const sensorOffline = !world.train.sensorOnline;
  const isBaseline = world.mode === 'BASELINE';
  ctx.save();
  ctx.strokeStyle =
    isBaseline || sensorOffline ? THEME_TOKENS.borderStrong : THEME_TOKENS.telemetryBlue;
  ctx.lineWidth = 2;
  if (isBaseline || sensorOffline) {
    ctx.setLineDash([4, 4]);
  }
  ctx.beginPath();
  ctx.moveTo(trackLeft, midY);
  ctx.lineTo(trackRight, midY);
  ctx.stroke();
  ctx.restore();

  // Sensor B (1000m) & local bell (450m) marker ticks
  for (const distM of [SENSOR_B_DIST_M, LOCAL_BELL_DIST_M]) {
    const ratio = 1 - distM / RADAR_MAX_DIST_M;
    const tx = trackLeft + ratio * trackSpan;
    ctx.fillStyle =
      distM === LOCAL_BELL_DIST_M ? THEME_TOKENS.signalYellow : THEME_TOKENS.textMuted;
    ctx.fillRect(tx - 1, midY - 4, 2, 8);
  }

  // Train cursor on radar (approaching 1200m -> 0m)
  const clampedDist = Math.max(0, Math.min(RADAR_MAX_DIST_M, world.train.distanceToCrossingM));
  const trainRatio = 1 - clampedDist / RADAR_MAX_DIST_M;
  const trainX = trackLeft + trainRatio * trackSpan;
  const isShunting = world.prediction.status === 'CANCELLED_SHUNTING';
  const isPassing = world.prediction.status === 'TRAIN_PASSING';
  const markerColor = isShunting
    ? THEME_TOKENS.signalYellow
    : isPassing
      ? THEME_TOKENS.primaryRedHover
      : isBaseline
        ? THEME_TOKENS.textMuted
        : THEME_TOKENS.primaryRed;

  ctx.fillStyle = markerColor;
  ctx.beginPath();
  if (isShunting) {
    ctx.moveTo(trainX - 6, midY);
    ctx.lineTo(trainX + 4, midY - 4.5);
    ctx.lineTo(trainX + 4, midY + 4.5);
  } else {
    ctx.moveTo(trainX + 6, midY);
    ctx.lineTo(trainX - 4, midY - 4.5);
    ctx.lineTo(trainX - 4, midY + 4.5);
  }
  ctx.closePath();
  ctx.fill();

  // Rightmost T_ETA / sensor status badge
  let statusText = 'T_ETA: Chờ tàu';
  let statusColor: string = THEME_TOKENS.textMuted;
  if (isBaseline) {
    statusText =
      world.prediction.etaToTrainSec !== null && !compact
        ? `Tàu ~${Math.ceil(world.prediction.etaToTrainSec)}s (Chưa nối)`
        : compact
          ? 'Chưa nối đèn'
          : 'Chưa nối cảm biến dự báo';
  } else if (isShunting) {
    statusText = 'Dồn toa lùi (Hủy cảnh báo)';
    statusColor = THEME_TOKENS.signalYellowText;
  } else if (isPassing) {
    statusText = 'Tàu đang qua đường ray';
    statusColor = THEME_TOKENS.signalRedText;
  } else if (
    world.prediction.source === 'LOCAL_BELL_FALLBACK' &&
    world.prediction.etaToTrainSec !== null
  ) {
    statusText = `Chuông nút • T_ETA ${Math.ceil(world.prediction.etaToTrainSec)}s`;
    statusColor = THEME_TOKENS.signalYellowText;
  } else if (sensorOffline) {
    statusText = 'Mất cảm biến xa (Chờ chuông)';
    statusColor = THEME_TOKENS.signalYellowText;
  } else if (world.prediction.etaToTrainSec !== null) {
    statusText = `T_ETA: ${Math.ceil(world.prediction.etaToTrainSec)}s (${Math.round(world.train.distanceToCrossingM)}m)`;
    statusColor = THEME_TOKENS.telemetryBlue;
  } else if (world.train.hasPassedCrossing) {
    statusText = 'Tàu đã thoát đường ngang';
    statusColor = THEME_TOKENS.signalGreenText;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = statusColor;
  ctx.font = `600 10.5px ${THEME_TOKENS.fontMono}`;
  ctx.fillText(statusText, x + width - 10, midY, rightEtaW);
  ctx.restore();
}
