import type { ComparisonState, ScenarioId } from '../core/types';
import { createSvgIcon, type IconName } from './icons';
import { createKpiGrid } from './kpiCards';
import { createLegendBar } from './legendBar';
import { describePhase } from './phaseNarrator';
import { mountTimelineBar } from './timelineBar';

export type ViewMode = 'split' | 'solution' | 'baseline';

export interface UiSnapshot {
  readonly viewMode: ViewMode;
  readonly scenarioId: ScenarioId;
  readonly playing: boolean;
  readonly speedMultiplier: 0.5 | 1 | 2;
  readonly reducedMotion: boolean;
}

export interface AppCallbacks {
  readonly onSelectViewMode: (mode: ViewMode) => void;
  readonly onSelectScenario: (scenarioId: ScenarioId) => void;
  readonly onStart: () => void;
  readonly onStop: () => void;
  readonly onSetSpeed: (speed: 0.5 | 1 | 2) => void;
  readonly onSeek: (timeSec: number) => void;
}

export interface AppShellHandle {
  readonly canvas: HTMLCanvasElement;
  readonly stageContainer: HTMLElement;
  readonly update: (state: ComparisonState, ui: UiSnapshot) => void;
}

const PHASE_STEPS = [
  '1. Bình thường',
  '2. 8s xanh + 3s vàng',
  '3. Đỏ sớm: Xả xe cũ',
  '4. Đóng chắn',
  '5. Phục hồi',
] as const;

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function setBtnContent(btn: HTMLButtonElement, icon: IconName, label: string): void {
  btn.replaceChildren(createSvgIcon(icon, { size: 16 }), document.createTextNode(label));
}

export function mountAppShell(root: HTMLElement, callbacks: AppCallbacks): AppShellHandle {
  root.replaceChildren();
  const shell = createEl('div', 'app-shell');

  const skipLink = createEl('a', 'skip-link', 'Bỏ qua tới mô phỏng');
  skipLink.href = '#sim-stage';
  shell.appendChild(skipLink);

  // Clean Light-Mode Header
  const header = createEl('header', 'app-header');
  const titleWrap = createEl('div', 'title-wrap');
  const titleRow = createEl('div', 'title-row');
  const tagPill = createEl('span', 'header-pill', 'MÔ PHỎNG');
  titleRow.append(
    createSvgIcon('train', { size: 20, className: 'brand-icon' }),
    createEl('h1', 'app-title', 'Đèn Xả Ray'),
    tagPill,
  );
  titleWrap.append(
    titleRow,
    createEl(
      'p',
      'app-subtitle',
      'Dự báo giờ tàu tới → 8s cuối xanh + 3s vàng → Đỏ sớm xả dòng xe cũ qua đường ray',
    ),
  );
  header.appendChild(titleWrap);

  const viewGroup = createEl('div', 'segmented-group');
  viewGroup.setAttribute('role', 'group');
  viewGroup.setAttribute('aria-label', 'Chế độ hiển thị');
  const viewDefs: readonly { id: ViewMode; label: string }[] = [
    { id: 'split', label: 'Song song' },
    { id: 'solution', label: 'Giải pháp' },
    { id: 'baseline', label: 'Hiện trạng' },
  ];
  const viewBtns = new Map<ViewMode, HTMLButtonElement>();
  for (const def of viewDefs) {
    const btn = createEl('button', 'seg-btn', def.label);
    btn.type = 'button';
    btn.dataset.view = def.id;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => callbacks.onSelectViewMode(def.id));
    viewBtns.set(def.id, btn);
    viewGroup.appendChild(btn);
  }
  header.appendChild(viewGroup);
  shell.appendChild(header);

  // Main Simulation Stage Card
  const main = createEl('main', 'workspace');
  main.id = 'sim-stage';
  main.tabIndex = -1;

  const stageCard = createEl('section', 'stage-card');
  const canvas = createEl('canvas', 'sim-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Mô phỏng giao cắt đường sắt song song Hiện trạng và Giải pháp',
  );

  const timelineBar = mountTimelineBar(callbacks.onSeek);
  const legendBar = createLegendBar();
  stageCard.append(canvas, timelineBar.element, legendBar);
  main.appendChild(stageCard);

  // Minimal Settings Card (Start, Stop, Speed ONLY)
  const settingsCard = createEl('section', 'settings-card');
  settingsCard.setAttribute('aria-label', 'Cài đặt mô phỏng');

  const transportGroup = createEl('div', 'btn-row');
  const startBtn = createEl('button', 'ctrl-btn primary');
  startBtn.type = 'button';
  startBtn.dataset.action = 'start';
  setBtnContent(startBtn, 'play', 'Bắt đầu mô phỏng');
  startBtn.addEventListener('click', callbacks.onStart);

  const stopBtn = createEl('button', 'ctrl-btn');
  stopBtn.type = 'button';
  stopBtn.dataset.action = 'stop';
  setBtnContent(stopBtn, 'stop', 'Dừng mô phỏng');
  stopBtn.addEventListener('click', callbacks.onStop);

  const shortcutHint = createEl('span', 'shortcut-hint', 'Space: chạy / dừng');
  transportGroup.append(startBtn, stopBtn, shortcutHint);

  const speedWrap = createEl('div', 'speed-control');
  speedWrap.setAttribute('role', 'group');
  speedWrap.setAttribute('aria-label', 'Tốc độ mô phỏng');
  const speedLabel = createEl('span', 'speed-label');
  speedLabel.append(createSvgIcon('speed', { size: 16 }), document.createTextNode('Tốc độ:'));
  const speedPills = createEl('div', 'btn-row');
  const speedBtns = new Map<0.5 | 1 | 2, HTMLButtonElement>();
  for (const sp of [0.5, 1, 2] as const) {
    const btn = createEl('button', 'seg-btn speed-btn', `${sp}x`);
    btn.type = 'button';
    btn.dataset.speed = String(sp);
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => callbacks.onSetSpeed(sp));
    speedBtns.set(sp, btn);
    speedPills.appendChild(btn);
  }
  speedWrap.append(speedLabel, speedPills);

  const transportRow = createEl('div', 'settings-row');
  transportRow.append(transportGroup, speedWrap);

  const scenarioBar = createEl('div', 'scenario-bar');
  scenarioBar.setAttribute('role', 'group');
  scenarioBar.setAttribute('aria-label', 'Chọn kịch bản mô phỏng');
  const scenarioLabel = createEl('span', 'speed-label', 'Kịch bản:');
  const scenarioPills = createEl('div', 'btn-row scenario-pills');
  const scenarioDefs: readonly { readonly id: ScenarioId; readonly label: string }[] = [
    { id: 'peak-standard', label: '1. Cao điểm (54 km/h)' },
    { id: 'freight-vs-express', label: '2. Tàu hàng chậm (32 km/h)' },
    { id: 'shunting-van-dien', label: '3. Tàu dồn toa (Hủy an toàn)' },
    { id: 'sensor-outage-fallback', label: '4. Mất cảm biến (Dự phòng chuông)' },
  ];
  const scenarioBtns = new Map<ScenarioId, HTMLButtonElement>();
  for (const def of scenarioDefs) {
    const btn = createEl('button', 'seg-btn scenario-btn', def.label);
    btn.type = 'button';
    btn.dataset.scenario = def.id;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => callbacks.onSelectScenario(def.id));
    scenarioBtns.set(def.id, btn);
    scenarioPills.appendChild(btn);
  }
  scenarioBar.append(scenarioLabel, scenarioPills);

  settingsCard.append(transportRow, scenarioBar);
  main.appendChild(settingsCard);

  // Status + 4 Pastel KPI Cards
  const telemetryRow = createEl('section', 'telemetry-row');
  telemetryRow.setAttribute('aria-label', 'Trạng thái chu kỳ và số liệu đối chứng');

  const narrationBox = createEl('section', 'narration-panel');
  const stepBar = createEl('div', 'phase-steps');
  const stepEls = PHASE_STEPS.map((label) => {
    const item = createEl('div', 'phase-step', label);
    stepBar.appendChild(item);
    return item;
  });

  const captionBox = createEl('div', 'caption-text');
  captionBox.setAttribute('role', 'status');
  captionBox.setAttribute('aria-live', 'polite');
  captionBox.setAttribute('aria-atomic', 'true');
  const badgeEl = createEl('span', 'phase-badge');
  const headlineEl = createEl('strong', 'phase-headline');
  const subtitleEl = createEl('p', 'phase-sub');
  captionBox.append(badgeEl, headlineEl, subtitleEl);
  narrationBox.append(stepBar, captionBox);

  const kpiGrid = createKpiGrid();
  telemetryRow.append(narrationBox, kpiGrid.element);
  main.appendChild(telemetryRow);

  shell.appendChild(main);
  root.appendChild(shell);

  let lastStatusKey = '';

  return {
    canvas,
    stageContainer: stageCard,
    update: (state, ui) => {
      for (const [id, btn] of viewBtns.entries()) {
        const active = id === ui.viewMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      }

      startBtn.disabled = ui.playing;
      stopBtn.disabled = !ui.playing;

      for (const [sp, btn] of speedBtns.entries()) {
        const active = sp === ui.speedMultiplier;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      }

      for (const [id, btn] of scenarioBtns.entries()) {
        const active = id === ui.scenarioId;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      }

      const activeWorld = ui.viewMode === 'baseline' ? state.baseline : state.solution;
      const narration = describePhase(activeWorld);
      stepEls.forEach((el, idx) => {
        el.classList.toggle('active', idx === narration.phaseIndex);
        el.classList.toggle('done', idx < narration.phaseIndex);
      });

      const statusKey = `${narration.badge}|${narration.headline}|${narration.subtitle}`;
      if (statusKey !== lastStatusKey) {
        lastStatusKey = statusKey;
        badgeEl.className = `phase-badge tone-${narration.tone}`;
        badgeEl.textContent = narration.badge;
        headlineEl.textContent = narration.headline;
        subtitleEl.textContent = narration.subtitle;
      }

      timelineBar.update(state);
      kpiGrid.update(state.baselineMetrics, state.solutionMetrics);
    },
  };
}
