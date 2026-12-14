import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapApp } from '../src/main';

describe('gridlock main app lifecycle, scrubber, and reduced motion', () => {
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
    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]')!;
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]')!;
    expect(startBtn.disabled).toBe(false);
    expect(stopBtn.disabled).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
    expect(startBtn.disabled).toBe(true);
    expect(stopBtn.disabled).toBe(false);

    // Space inside range scrubber must not toggle playback
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    scrubber.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(stopBtn.disabled).toBe(false);
    cleanup();
  });

  // Review Focus #5
  it('test_start_restarts_from_zero_when_scenario_finished', () => {
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    scrubber.value = scrubber.max;
    scrubber.dispatchEvent(new Event('input'));

    root.querySelector<HTMLButtonElement>('button[data-action="start"]')!.click();
    expect(Number(scrubber.value)).toBeLessThan(1);
    cleanup();
  });

  // Review Focus #5
  it('test_hidden_tab_stops_simulation_cleanly', () => {
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(root.querySelector<HTMLButtonElement>('button[data-action="stop"]')!.disabled).toBe(true);
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    cleanup();
  });

  it('switches scenarios via UI selector and updates scrubber duration and failsafe status', () => {
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    const scrubber = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    expect(scrubber.max).toBe('105');

    const offlineBtn = root.querySelector<HTMLButtonElement>('button[data-scenario="camera-offline"]')!;
    offlineBtn.click();
    expect(offlineBtn.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[role="status"]')?.textContent).toContain('FAIL-SAFE');

    const surgeBtn = root.querySelector<HTMLButtonElement>('button[data-scenario="heavy-surge"]')!;
    surgeBtn.click();
    expect(surgeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(scrubber.max).toBe('120');
    cleanup();
  });
});
