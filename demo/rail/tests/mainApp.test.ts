import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapApp } from '../src/main';

describe('main app lifecycle, scrubber, and reduced motion', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Review Focus #5
  it('test_reduced_motion_and_space_shortcut', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]');
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]');
    expect(startBtn?.disabled).toBe(false);
    expect(stopBtn?.disabled).toBe(true);

    // Space starts simulation
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
    expect(startBtn?.disabled).toBe(true);
    expect(stopBtn?.disabled).toBe(false);

    // Space inside range input must not hijack scrubbing
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]');
    scrubber?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(stopBtn?.disabled).toBe(false);
    cleanup();
  });

  // Review Focus #3
  it('test_start_restarts_from_zero_when_scenario_finished', () => {
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    scrubber.value = scrubber.max;
    scrubber.dispatchEvent(new Event('input'));

    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]')!;
    startBtn.click();
    expect(Number(scrubber.value)).toBeLessThan(1);
    cleanup();
  });

  // Review Focus #4
  it('test_hidden_tab_stops_simulation_cleanly', () => {
    const scheduledTicks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      scheduledTicks.push(cb);
      return scheduledTicks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const ctxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const initialCalls = ctxSpy.mock.calls.length;

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]');
    expect(stopBtn?.disabled).toBe(true);

    const callsAfterPause = ctxSpy.mock.calls.length;
    expect(callsAfterPause).toBeGreaterThan(initialCalls);

    // Subsequent RAF ticks while stopped must not thrash canvas renders
    scheduledTicks[scheduledTicks.length - 1]?.(1000);
    scheduledTicks[scheduledTicks.length - 1]?.(1016);
    expect(ctxSpy.mock.calls.length).toBe(callsAfterPause);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    cleanup();
  });

  it('switches scenario via UI selector and updates scrubber duration', () => {
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    expect(scrubber.max).toBe('105');

    const shuntingBtn = root.querySelector<HTMLButtonElement>('button[data-scenario="shunting-van-dien"]')!;
    shuntingBtn.click();
    expect(shuntingBtn.getAttribute('aria-pressed')).toBe('true');
    expect(scrubber.max).toBe('45');

    const fallbackBtn = root.querySelector<HTMLButtonElement>('button[data-scenario="sensor-outage-fallback"]')!;
    fallbackBtn.click();
    expect(fallbackBtn.getAttribute('aria-pressed')).toBe('true');
    expect(scrubber.max).toBe('85');
    cleanup();
  });
});
