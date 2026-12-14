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
  '1. Lưu thông',
  '2. Sóng dâng ngược',
  '3. 8s xanh • 3s vàng • 2s đỏ',
  '4. Giữ đỏ • Sạch nút A',
  '5. Giải tỏa & phục hồi',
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

function createHeaderSection(onSelectViewMode: (mode: ViewMode) => void): {
  readonly header: HTMLElement;
  readonly viewBtns: Map<ViewMode, HTMLButtonElement>;
} {
  const header = createEl('header', 'app-header');
  const titleWrap = createEl('div', 'title-wrap');
  const titleRow = createEl('div', 'title-row');
  titleRow.append(
    createSvgIcon('signal', { size: 20, className: 'brand-icon' }),
    createEl('h1', 'app-title', 'Đèn Biết Nhìn Xa'),
    createEl('span', 'header-pill', 'MÔ PHỎNG'),
  );
  titleWrap.append(
    titleRow,
    createEl(
      'p',
      'app-subtitle',
      '2 camera đo 10 ô 10m → 8s xanh (3s cuối kích đỏ cắt 8s) + 3s vàng + 2s toàn đỏ giữ sạch lòng nút A',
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
    btn.addEventListener('click', () => onSelectViewMode(def.id));
    viewBtns.set(def.id, btn);
    viewGroup.appendChild(btn);
  }
  header.appendChild(viewGroup);
  return { header, viewBtns };
}

function createSettingsSection(callbacks: AppCallbacks): {
  readonly settingsCard: HTMLElement;
  readonly startBtn: HTMLButtonElement;
  readonly stopBtn: HTMLButtonElement;
  readonly speedBtns: Map<0.5 | 1 | 2, HTMLButtonElement>;
  readonly scenarioBtns: Map<ScenarioId, HTMLButtonElement>;
} {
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

  transportGroup.append(startBtn, stopBtn, createEl('span', 'shortcut-hint', 'Space: chạy / dừng'));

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
    { id: 'peak-corridor', label: '1. Cao điểm chuẩn (PWBP)' },
    { id: 'camera-offline', label: '2. Mất camera (Fail-safe)' },
    { id: 'heavy-surge', label: '3. Cao điểm kéo dài (Chống đói pha)' },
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
  return { settingsCard, startBtn, stopBtn, speedBtns, scenarioBtns };
}

function createNarrationPanel(): {
  readonly narrationBox: HTMLElement;
  readonly stepEls: readonly HTMLDivElement[];
  readonly badgeEl: HTMLSpanElement;
  readonly headlineEl: HTMLElement;
  readonly subtitleEl: HTMLParagraphElement;
} {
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
  return { narrationBox, stepEls, badgeEl, headlineEl, subtitleEl };
}

function createStageSection(onSeek: (timeSec: number) => void): {
  readonly stageCard: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly timelineBar: ReturnType<typeof mountTimelineBar>;
} {
  const stageCard = createEl('section', 'stage-card');
  const canvas = createEl('canvas', 'sim-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Mô phỏng chống khóa cứng nút giao song song Hiện trạng và Giải pháp',
  );
  const timelineBar = mountTimelineBar(onSeek);
  stageCard.append(canvas, timelineBar.element, createLegendBar());
  return { stageCard, canvas, timelineBar };
}

function syncControlsUi(
  ui: UiSnapshot,
  viewBtns: Map<ViewMode, HTMLButtonElement>,
  startBtn: HTMLButtonElement,
  stopBtn: HTMLButtonElement,
  speedBtns: Map<0.5 | 1 | 2, HTMLButtonElement>,
  scenarioBtns: Map<ScenarioId, HTMLButtonElement>,
): void {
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
}

export function mountAppShell(root: HTMLElement, callbacks: AppCallbacks): AppShellHandle {
  root.replaceChildren();
  const shell = createEl('div', 'app-shell');

  const skipLink = createEl('a', 'skip-link', 'Bỏ qua tới mô phỏng');
  skipLink.href = '#sim-stage';
  const { header, viewBtns } = createHeaderSection(callbacks.onSelectViewMode);
  const main = createEl('main', 'workspace');
  main.id = 'sim-stage';
  main.tabIndex = -1;

  const { stageCard, canvas, timelineBar } = createStageSection(callbacks.onSeek);
  const { settingsCard, startBtn, stopBtn, speedBtns, scenarioBtns } = createSettingsSection(callbacks);
  const telemetryRow = createEl('section', 'telemetry-row');
  telemetryRow.setAttribute('aria-label', 'Trạng thái chu kỳ và số liệu đối chứng');
  const narration = createNarrationPanel();
  const kpiGrid = createKpiGrid();
  telemetryRow.append(narration.narrationBox, kpiGrid.element);
  main.append(stageCard, settingsCard, telemetryRow);

  shell.append(skipLink, header, main);
  root.appendChild(shell);

  let lastStatusKey = '';
  return {
    canvas,
    stageContainer: stageCard,
    update: (state, ui) => {
      syncControlsUi(ui, viewBtns, startBtn, stopBtn, speedBtns, scenarioBtns);
      const activeWorld = ui.viewMode === 'baseline' ? state.baseline : state.solution;
      const narr = describePhase(activeWorld);
      narration.stepEls.forEach((el, idx) => {
        el.classList.toggle('active', idx === narr.phaseIndex);
        el.classList.toggle('done', idx < narr.phaseIndex);
      });
      const statusKey = `${narr.badge}|${narr.headline}|${narr.subtitle}`;
      if (statusKey !== lastStatusKey) {
        lastStatusKey = statusKey;
        narration.badgeEl.className = `phase-badge tone-${narr.tone}`;
        narration.badgeEl.textContent = narr.badge;
        narration.headlineEl.textContent = narr.headline;
        narration.subtitleEl.textContent = narr.subtitle;
      }
      timelineBar.update(state);
      kpiGrid.update(state.baselineMetrics, state.solutionMetrics);
    },
  };
}
