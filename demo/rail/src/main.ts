import './styles/main.css';
import { createComparison, stepComparison } from './core/comparisonRunner';
import type { ComparisonState, ScenarioId } from './core/types';
import { renderCompositeCanvas } from './ui/compositeRenderer';
import { mountAppShell, type UiSnapshot } from './ui/controls';
import { seekComparisonToTime } from './ui/simulationBridge';

const FIXED_DT = 1 / 60;
const MAX_FRAME_DELTA = 0.1;
const REDUCED_MOTION_SNAPSHOT_SEC = 24;
const DEFAULT_SCENARIO_ID: ScenarioId = 'peak-standard';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function bootstrapApp(root: HTMLElement): () => void {
  const prefersReducedMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  let activeScenarioId: ScenarioId = DEFAULT_SCENARIO_ID;
  const baseState = createComparison(activeScenarioId);
  let state: ComparisonState = prefersReducedMotion
    ? seekComparisonToTime(activeScenarioId, baseState.params, REDUCED_MOTION_SNAPSHOT_SEC)
    : baseState;

  let ui: UiSnapshot = {
    viewMode: 'split',
    scenarioId: activeScenarioId,
    playing: !prefersReducedMotion,
    speedMultiplier: 1,
    reducedMotion: prefersReducedMotion,
  };

  let dirty = true;
  let accumulator = 0;
  let lastTimestamp = 0;
  let rafId = 0;

  let shell!: ReturnType<typeof mountAppShell>;

  const syncUi = (): void => {
    shell.update(state, ui);
    const width = shell.stageContainer.clientWidth || 1180;
    renderCompositeCanvas(shell.canvas, width, state, ui);
    dirty = false;
  };

  const startSimulation = (): void => {
    if (state.solution.timeSec >= state.scenario.durationSec - 0.1) {
      state = createComparison(activeScenarioId, state.params);
    }
    accumulator = 0;
    lastTimestamp = 0;
    ui = { ...ui, playing: true };
    dirty = true;
    syncUi();
  };

  const stopSimulation = (): void => {
    if (!ui.playing) {
      return;
    }
    accumulator = 0;
    lastTimestamp = 0;
    ui = { ...ui, playing: false };
    dirty = true;
    syncUi();
  };

  shell = mountAppShell(root, {
    onSelectViewMode: (viewMode) => {
      ui = { ...ui, viewMode };
      dirty = true;
      syncUi();
    },
    onSelectScenario: (scenarioId) => {
      activeScenarioId = scenarioId;
      const fresh = createComparison(activeScenarioId);
      const snapshotSec = Math.min(REDUCED_MOTION_SNAPSHOT_SEC, fresh.scenario.durationSec * 0.5);
      state = prefersReducedMotion
        ? seekComparisonToTime(activeScenarioId, fresh.params, snapshotSec)
        : fresh;
      accumulator = 0;
      lastTimestamp = 0;
      ui = { ...ui, scenarioId: activeScenarioId, playing: !prefersReducedMotion };
      dirty = true;
      syncUi();
    },
    onStart: startSimulation,
    onStop: stopSimulation,
    onSetSpeed: (speedMultiplier) => {
      ui = { ...ui, speedMultiplier };
      dirty = true;
      syncUi();
    },
    onSeek: (targetSec) => {
      state = seekComparisonToTime(activeScenarioId, state.params, targetSec);
      accumulator = 0;
      lastTimestamp = 0;
      if (state.solution.timeSec >= state.scenario.durationSec - 0.1) {
        ui = { ...ui, playing: false };
      }
      dirty = true;
      syncUi();
    },
  });

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey || isEditableTarget(event.target)) {
      return;
    }
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      if (ui.playing) {
        stopSimulation();
      } else {
        startSimulation();
      }
    }
  };

  const onVisibilityChange = (): void => {
    if (document.hidden && ui.playing) {
      stopSimulation();
    }
  };

  const onResize = (): void => {
    dirty = true;
    syncUi();
  };

  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVisibilityChange);
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  resizeObserver?.observe(shell.stageContainer);
  window.addEventListener('resize', onResize);

  const tick = (timestamp: number): void => {
    if (ui.playing) {
      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }
      const rawDelta = Math.min(MAX_FRAME_DELTA, Math.max(0, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;
      accumulator += rawDelta * ui.speedMultiplier;

      while (accumulator >= FIXED_DT) {
        if (state.solution.timeSec < state.scenario.durationSec) {
          state = stepComparison(state, FIXED_DT);
          dirty = true;
        } else {
          ui = { ...ui, playing: false };
          accumulator = 0;
          dirty = true;
          break;
        }
        accumulator -= FIXED_DT;
      }
    } else {
      lastTimestamp = 0;
    }

    if (dirty) {
      syncUi();
    }
    rafId = window.requestAnimationFrame(tick);
  };

  syncUi();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', onResize);
    resizeObserver?.disconnect();
  };
}

if (typeof document !== 'undefined') {
  const rootEl = document.getElementById('app');
  if (rootEl) {
    bootstrapApp(rootEl);
  }
}
