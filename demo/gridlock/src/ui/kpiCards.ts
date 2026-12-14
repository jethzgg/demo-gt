import type { WorldMetrics } from '../core/types';
import { createSvgIcon } from './icons';

export interface KpiGridHandle {
  readonly element: HTMLElement;
  readonly update: (baseline: WorldMetrics, solution: WorldMetrics) => void;
}

type CategoryTone = 'warn' | 'danger' | 'blue' | 'good';

interface CardNodes {
  readonly card: HTMLElement;
  readonly valueEl: HTMLElement;
  readonly deltaEl: HTMLElement;
  readonly baseFill: HTMLElement;
  readonly solFill: HTMLElement;
  readonly noteEl: HTMLElement;
}

function makeKpiCard(
  category: string,
  tone: CategoryTone,
  unit: string,
  title: string,
): CardNodes {
  const card = document.createElement('article');
  card.className = 'kpi-card';

  const topRow = document.createElement('div');
  topRow.className = 'kpi-top-row';
  const categoryPill = document.createElement('span');
  categoryPill.className = `kpi-category-pill tone-${tone}`;
  categoryPill.textContent = category;
  const unitEl = document.createElement('span');
  unitEl.className = 'kpi-unit';
  unitEl.textContent = unit;
  topRow.append(categoryPill, unitEl);

  const head = document.createElement('div');
  head.className = 'kpi-head';
  const labelEl = document.createElement('span');
  labelEl.className = 'kpi-label';
  labelEl.textContent = title;
  const deltaEl = document.createElement('span');
  deltaEl.className = 'kpi-delta';
  head.append(labelEl, deltaEl);

  const valueEl = document.createElement('div');
  valueEl.className = 'kpi-value';

  const bars = document.createElement('div');
  bars.className = 'kpi-bars';
  bars.setAttribute('aria-hidden', 'true');

  const makeRow = (tag: string, barClass: string) => {
    const row = document.createElement('div');
    row.className = 'kpi-bar-row';
    const tagEl = document.createElement('span');
    tagEl.className = 'kpi-bar-tag';
    tagEl.textContent = tag;
    const track = document.createElement('div');
    track.className = 'kpi-bar-track';
    const fill = document.createElement('div');
    fill.className = `kpi-bar-fill ${barClass}`;
    track.appendChild(fill);
    row.append(tagEl, track);
    bars.appendChild(row);
    return fill;
  };

  const baseFill = makeRow('Trước', 'is-baseline');
  const solFill = makeRow('Sau', 'is-solution');

  const noteEl = document.createElement('div');
  noteEl.className = 'kpi-note';

  card.append(topRow, head, valueEl, bars, noteEl);
  return { card, valueEl, deltaEl, baseFill, solFill, noteEl };
}

function setBarRatio(
  nodes: CardNodes,
  baseVal: number,
  solVal: number,
  minScale = 1,
): void {
  const maxVal = Math.max(minScale, baseVal, solVal);
  nodes.baseFill.style.width = `${Math.min(100, (baseVal / maxVal) * 100).toFixed(1)}%`;
  nodes.solFill.style.width = `${Math.min(100, (solVal / maxVal) * 100).toFixed(1)}%`;
}

function formatDeltaBadge(
  baseVal: number,
  solVal: number,
  options: { readonly higherIsBetter?: boolean; readonly unitLabel?: string; readonly zeroText?: string } = {},
): string {
  const { higherIsBetter = false, unitLabel = '', zeroText = '—' } = options;
  if (baseVal <= 0 && solVal <= 0) {
    return zeroText;
  }
  if (baseVal <= 0 && solVal > 0) {
    return unitLabel ? `+${Math.round(solVal)} ${unitLabel}` : `+${solVal.toFixed(1)}`;
  }
  if (!higherIsBetter && baseVal > 0 && solVal === 0) {
    return 'Giảm 100%';
  }
  const pct = Math.round(((solVal - baseVal) / Math.max(baseVal, 0.1)) * 100);
  if (higherIsBetter) {
    return pct >= 0 ? `+${pct}%` : `${pct}%`;
  }
  return pct <= 0 ? `${pct}%` : `+${pct}%`;
}

function updateSafeCard(safeCard: CardNodes, bm: WorldMetrics, sm: WorldMetrics): void {
  safeCard.valueEl.textContent = `${bm.avgDelaySec.toFixed(1)}s → ${sm.avgDelaySec.toFixed(1)}s`;
  setBarRatio(safeCard, bm.avgDelaySec, sm.avgDelaySec, 12);

  const greenObs = sm.minGreenCountdownObservedSec;
  const yellowObs = sm.minYellowObservedSec;
  const allRedObs = sm.minAllRedObservedSec;

  safeCard.noteEl.replaceChildren();
  if (
    greenObs !== null &&
    greenObs >= 7.9 &&
    yellowObs !== null &&
    yellowObs >= 2.9 &&
    allRedObs !== null &&
    allRedObs >= 1.9
  ) {
    safeCard.deltaEl.textContent = 'Đạt chuẩn 8-3-2';
    safeCard.deltaEl.className = 'kpi-delta tone-good';
    safeCard.noteEl.append(
      createSvgIcon('shieldCheck', { size: 16, className: 'kpi-safe-icon' }),
      document.createTextNode(
        `Đã giữ ≥ ${greenObs.toFixed(1)}s xanh + ${yellowObs.toFixed(1)}s vàng + ${allRedObs.toFixed(1)}s toàn đỏ (đỏ cắt đếm 8s)`,
      ),
    );
    return;
  }

  safeCard.deltaEl.textContent = '8s + 3s + 2s';
  safeCard.deltaEl.className = 'kpi-delta tone-neutral';
  if (greenObs !== null && greenObs >= 7.9 && yellowObs !== null && yellowObs >= 2.9) {
    safeCard.noteEl.textContent = `Đã giữ ≥ ${greenObs.toFixed(1)}s xanh + ${yellowObs.toFixed(1)}s vàng, đang hoàn tất 2s toàn đỏ`;
  } else if (greenObs !== null && greenObs >= 7.9) {
    safeCard.noteEl.textContent = `Đã giữ ≥ ${greenObs.toFixed(1)}s xanh, đang hoàn tất 3s vàng + 2s toàn đỏ`;
  } else {
    safeCard.noteEl.textContent = 'Bắt buộc: 8s xanh (3s cuối kích đỏ 8s) + 3s vàng + 2s toàn đỏ';
  }
}

export function createKpiGrid(): KpiGridHandle {
  const grid = document.createElement('section');
  grid.className = 'kpi-grid';
  grid.setAttribute('aria-label', 'Chỉ số đối chứng Trước và Sau');

  const lockCard = makeKpiCard('KHÓA NÚT', 'danger', 'giây', 'Thời gian lòng nút A bị khóa');
  const queueCard = makeKpiCard('HÀNG CHỜ', 'warn', 'mét', 'Hàng chờ P95 đoạn nối A → B');
  const flowCard = makeKpiCard('LƯU THÔNG', 'blue', 'xe', 'Xe thoát Đường cắt A');
  const safeCard = makeKpiCard('AN TOÀN', 'good', 'giây', 'Chờ TB toàn cụm & chuẩn 8-3-2');

  grid.append(lockCard.card, queueCard.card, flowCard.card, safeCard.card);

  return {
    element: grid,
    update: (bm, sm) => {
      lockCard.valueEl.textContent = `${bm.gridlockSec.toFixed(1)}s → ${sm.gridlockSec.toFixed(1)}s`;
      lockCard.deltaEl.textContent = formatDeltaBadge(bm.gridlockSec, sm.gridlockSec, {
        zeroText: '0 sự cố',
        unitLabel: 's',
      });
      lockCard.deltaEl.className = `kpi-delta ${sm.gridlockSec === 0 ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(lockCard, bm.gridlockSec, sm.gridlockSec, 10);
      lockCard.noteEl.textContent = `Xe kẹt đỉnh lòng nút A: ${bm.peakVehiclesTrappedInBoxA} → ${sm.peakVehiclesTrappedInBoxA} xe`;

      const bQ = Math.round(bm.p95QueueLengthM);
      const sQ = Math.round(sm.p95QueueLengthM);
      queueCard.valueEl.textContent = `${bQ}m → ${sQ}m`;
      queueCard.deltaEl.textContent = formatDeltaBadge(bm.p95QueueLengthM, sm.p95QueueLengthM, {
        unitLabel: 'm',
      });
      queueCard.deltaEl.className = `kpi-delta ${sQ <= bQ ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(queueCard, bm.p95QueueLengthM, sm.p95QueueLengthM, 100);
      queueCard.noteEl.textContent = `Đỉnh áp lực đoạn nối: ${Math.round(bm.peakOccupancyPct)}% → ${Math.round(sm.peakOccupancyPct)}%`;

      flowCard.valueEl.textContent = `${bm.crossAThroughput} → ${sm.crossAThroughput} xe`;
      flowCard.deltaEl.textContent = formatDeltaBadge(bm.crossAThroughput, sm.crossAThroughput, {
        higherIsBetter: true,
        unitLabel: 'xe',
      });
      flowCard.deltaEl.className = `kpi-delta ${sm.crossAThroughput >= bm.crossAThroughput ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(flowCard, bm.crossAThroughput, sm.crossAThroughput, 20);
      flowCard.noteEl.textContent = `Xe Đường cắt A phải dừng: ${bm.crossAStoppedVehicles} → ${sm.crossAStoppedVehicles} xe`;

      updateSafeCard(safeCard, bm, sm);
    },
  };
}
