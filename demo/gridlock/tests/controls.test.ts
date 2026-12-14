import { describe, expect, it, vi } from 'vitest';
import { createComparison } from '../src/core/comparisonRunner';
import { createInitialMetrics } from '../src/core/metrics';
import { mountAppShell, type AppCallbacks, type UiSnapshot } from '../src/ui/controls';
import { createKpiGrid } from '../src/ui/kpiCards';

function makeCallbacks(): AppCallbacks {
  return {
    onSelectViewMode: vi.fn(),
    onSelectScenario: vi.fn(),
    onStart: vi.fn(),
    onStop: vi.fn(),
    onSetSpeed: vi.fn(),
    onSeek: vi.fn(),
  };
}

const baseUi: UiSnapshot = {
  viewMode: 'split',
  scenarioId: 'peak-corridor',
  playing: false,
  speedMultiplier: 1,
  reducedMotion: false,
};

describe('gridlock minimal light-mode controls shell', () => {
  // Review Focus #4
  it('test_controls_render_only_requested_minimal_settings_and_legends', () => {
    const root = document.createElement('div');
    const cbs = makeCallbacks();
    const shell = mountAppShell(root, cbs);
    shell.update(createComparison('peak-corridor'), baseUi);

    expect(root.querySelector('main')).not.toBeNull();
    expect(root.querySelector('a.skip-link')).not.toBeNull();

    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]')!;
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]')!;
    expect(startBtn.textContent).toContain('Bắt đầu mô phỏng');
    expect(stopBtn.textContent).toContain('Dừng mô phỏng');

    startBtn.click();
    expect(cbs.onStart).toHaveBeenCalledTimes(1);

    root.querySelector<HTMLButtonElement>('button[data-speed="2"]')!.click();
    expect(cbs.onSetSpeed).toHaveBeenCalledWith(2);

    const scenarioBtns = root.querySelectorAll<HTMLButtonElement>('.scenario-bar button[data-scenario]');
    expect(scenarioBtns.length).toBe(3);
    root.querySelector<HTMLButtonElement>('button[data-scenario="camera-offline"]')!.click();
    expect(cbs.onSelectScenario).toHaveBeenCalledWith('camera-offline');

    const fullText = root.textContent ?? '';
    expect(fullText).toContain('3. 8s xanh • 3s vàng • 2s đỏ');
    expect(fullText).toContain('4. Giữ đỏ • Sạch nút A');
    expect(fullText).not.toMatch(
      /Ghi Video|Chụp Slide|Quay Video|Chùa Bộc|Tây Sơn|Ngã Tư Sở|Hàng Xanh|Hà Nội/i,
    );
    expect(root.querySelectorAll('input[type="range"]').length).toBe(1);

    const legendLabels = Array.from(root.querySelectorAll('.legend-item')).map((el) =>
      el.textContent?.trim(),
    );
    expect(legendLabels).toEqual(['Xe máy', 'Xe con', 'Xe buýt', 'Ô lưới 10m', 'Lòng nút A']);
  });

  it('updates role=status live region only when narration text actually changes', () => {
    const root = document.createElement('div');
    const shell = mountAppShell(root, makeCallbacks());
    const state = createComparison('peak-corridor');
    shell.update(state, baseUi);
    const statusEl = root.querySelector('[role="status"]')!;
    expect(statusEl.getAttribute('aria-atomic')).toBe('true');
    const initial = statusEl.textContent;
    shell.update(state, baseUi);
    expect(statusEl.textContent).toBe(initial);
  });

  it('test_kpi_cards_avoid_inflated_zero_base_percent_and_premature_8s_3s_verification', () => {
    const kpi = createKpiGrid();
    const bm = { ...createInitialMetrics(), crossAThroughput: 0 };
    const sm = {
      ...createInitialMetrics(),
      crossAThroughput: 19,
      minGreenCountdownObservedSec: 8.0,
      minYellowObservedSec: null,
    };

    kpi.update(bm, sm);
    const text = kpi.element.textContent ?? '';
    expect(text).not.toContain('19000%');
    expect(text).toContain('+19 xe');
    expect(text).not.toContain('Đạt chuẩn 8-3-2');

    kpi.update(bm, { ...sm, minYellowObservedSec: 3.0, minAllRedObservedSec: null });
    expect(kpi.element.textContent).not.toContain('Đạt chuẩn 8-3-2');
    expect(kpi.element.textContent).toContain('đang hoàn tất 2s toàn đỏ');

    kpi.update(bm, { ...sm, minYellowObservedSec: 3.0, minAllRedObservedSec: 2.0 });
    expect(kpi.element.textContent).toContain('Đạt chuẩn 8-3-2');
    expect(kpi.element.textContent).toContain('đỏ cắt đếm 8s');
  });
});
