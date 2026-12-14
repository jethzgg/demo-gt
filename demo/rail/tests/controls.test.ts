import { describe, expect, it, vi } from 'vitest';
import { createComparison } from '../src/core/comparisonRunner';
import { mountAppShell, type AppCallbacks, type UiSnapshot } from '../src/ui/controls';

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
  scenarioId: 'peak-standard',
  playing: false,
  speedMultiplier: 1,
  reducedMotion: false,
};

describe('minimal light-mode controls shell', () => {
  // Review Focus #1
  it('test_controls_render_only_requested_minimal_settings_and_legends', () => {
    const root = document.createElement('div');
    const cbs = makeCallbacks();
    const shell = mountAppShell(root, cbs);
    shell.update(createComparison('peak-standard'), baseUi);

    expect(root.querySelector('main')).not.toBeNull();
    expect(root.querySelector('a.skip-link')).not.toBeNull();

    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]');
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]');
    expect(startBtn?.textContent).toContain('Bắt đầu mô phỏng');
    expect(stopBtn?.textContent).toContain('Dừng mô phỏng');

    startBtn!.click();
    expect(cbs.onStart).toHaveBeenCalledTimes(1);

    const speed2x = root.querySelector<HTMLButtonElement>('button[data-speed="2"]');
    speed2x!.click();
    expect(cbs.onSetSpeed).toHaveBeenCalledWith(2);

    const scenarioBtns = root.querySelectorAll<HTMLButtonElement>('.scenario-bar button[data-scenario]');
    expect(scenarioBtns.length).toBe(4);
    const shuntingBtn = root.querySelector<HTMLButtonElement>('button[data-scenario="shunting-van-dien"]');
    shuntingBtn!.click();
    expect(cbs.onSelectScenario).toHaveBeenCalledWith('shunting-van-dien');

    // Must NOT contain recording, screenshot, presentation, jump buttons, or old place names
    const fullText = root.textContent ?? '';
    expect(fullText).not.toMatch(/Ghi Video|Chụp Slide|Quay Video|Ngọc Hồi|Phan Trọng Tuệ|Văn Điển/i);
    expect(root.querySelectorAll('input[type="range"]').length).toBe(1); // Only the time scrubber

    // Legend items contain short names only (no long descriptions)
    const legendLabels = Array.from(root.querySelectorAll('.legend-item')).map((el) =>
      el.textContent?.trim(),
    );
    expect(legendLabels).toEqual(['Xe tải', 'Xe con', 'Xe máy', 'Tàu hỏa', 'Vùng xả ray']);
  });

  // Review Focus #4
  it('test_status_live_region_only_updates_on_phase_change', () => {
    const root = document.createElement('div');
    const shell = mountAppShell(root, makeCallbacks());
    const state = createComparison('peak-standard');
    shell.update(state, baseUi);

    const statusEl = root.querySelector('[role="status"]');
    expect(statusEl).not.toBeNull();
    expect(statusEl?.getAttribute('aria-atomic')).toBe('true');
    const initial = statusEl!.textContent;
    shell.update(state, baseUi);
    expect(statusEl!.textContent).toBe(initial);
  });
});
