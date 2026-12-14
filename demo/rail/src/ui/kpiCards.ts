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

function formatReductionBadge(baseVal: number, solVal: number): string {
  if (baseVal <= 0 && solVal <= 0) {
    return '0 sự cố';
  }
  if (baseVal > 0 && solVal === 0) {
    return 'Giảm 100%';
  }
  const pct = Math.round(((solVal - baseVal) / Math.max(baseVal, 0.1)) * 100);
  return pct <= 0 ? `${pct}%` : `+${pct}%`;
}

export function createKpiGrid(): KpiGridHandle {
  const grid = document.createElement('section');
  grid.className = 'kpi-grid';
  grid.setAttribute('aria-label', 'Chỉ số đối chứng Trước và Sau');

  const trapCard = makeKpiCard('VÙNG RAY', 'warn', 'xe', 'Xe vùng ray / trước rào lúc hạ chắn');
  const blockCard = makeKpiCard('CẢN TRỞ', 'danger', 'giây', 'Thời gian chiều đi thẳng bị chắn');
  const stopCard = makeKpiCard('LƯU THÔNG', 'blue', 'xe', 'Số xe đi thẳng phải dừng');
  const delayCard = makeKpiCard('AN TOÀN', 'good', 'giây', 'Chờ TB rẽ trái & chuẩn 8s + 3s');

  grid.append(trapCard.card, blockCard.card, stopCard.card, delayCard.card);

  return {
    element: grid,
    update: (bm, sm) => {
      const bTraps = bm.vehiclesInTrapZoneAtGateClose;
      const sTraps = sm.vehiclesInTrapZoneAtGateClose;
      trapCard.valueEl.textContent = `${bTraps} → ${sTraps} xe`;
      trapCard.deltaEl.textContent = formatReductionBadge(bTraps, sTraps);
      trapCard.deltaEl.className = `kpi-delta ${sTraps === 0 ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(trapCard, bTraps, sTraps, 3);
      trapCard.noteEl.textContent =
        sTraps === 0 ? 'Vùng ray & khoảng đệm trống 100%' : 'Đang xả xe qua đường ray';

      blockCard.valueEl.textContent = `${bm.oppositeBlockedSec.toFixed(1)}s → ${sm.oppositeBlockedSec.toFixed(1)}s`;
      blockCard.deltaEl.textContent = formatReductionBadge(
        bm.oppositeBlockedSec,
        sm.oppositeBlockedSec,
      );
      blockCard.deltaEl.className = `kpi-delta ${sm.oppositeBlockedSec === 0 ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(blockCard, bm.oppositeBlockedSec, sm.oppositeBlockedSec, 10);
      blockCard.noteEl.textContent = 'Thời gian thùng xe chắn làn đi thẳng';

      stopCard.valueEl.textContent = `${bm.oppositeStoppedVehicles} → ${sm.oppositeStoppedVehicles} xe`;
      stopCard.deltaEl.textContent = formatReductionBadge(
        bm.oppositeStoppedVehicles,
        sm.oppositeStoppedVehicles,
      );
      stopCard.deltaEl.className = `kpi-delta ${sm.oppositeStoppedVehicles === 0 ? 'tone-good' : 'tone-warn'}`;
      setBarRatio(stopCard, bm.oppositeStoppedVehicles, sm.oppositeStoppedVehicles, 5);
      stopCard.noteEl.textContent = 'Xe đi thẳng đường chính buộc phanh';

      delayCard.valueEl.textContent = `${bm.leftTurnAvgDelaySec.toFixed(1)}s → ${sm.leftTurnAvgDelaySec.toFixed(1)}s`;
      setBarRatio(delayCard, bm.leftTurnAvgDelaySec, sm.leftTurnAvgDelaySec, 10);

      const greenObs = sm.minGreenCountdownObservedSec;
      const yellowObs = sm.minYellowObservedSec;
      const verified =
        greenObs !== null &&
        greenObs >= 7.9 &&
        (yellowObs === null || yellowObs >= 2.9);

      delayCard.deltaEl.textContent = verified ? 'Đạt chuẩn 8s+3s' : '8s + 3s';
      delayCard.deltaEl.className = `kpi-delta ${verified ? 'tone-good' : 'tone-neutral'}`;

      delayCard.noteEl.replaceChildren();
      if (verified) {
        delayCard.noteEl.append(
          createSvgIcon('shieldCheck', { size: 16, className: 'kpi-safe-icon' }),
          document.createTextNode(
            `Đã giữ ≥ ${greenObs.toFixed(1)}s xanh + ${(yellowObs ?? 3).toFixed(1)}s vàng`,
          ),
        );
      } else {
        delayCard.noteEl.textContent = 'Bắt buộc: 8s cuối xanh + 3s vàng';
      }
    },
  };
}
