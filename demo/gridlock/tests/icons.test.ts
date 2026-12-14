import { describe, expect, it } from 'vitest';
import { createSvgIcon, type IconName } from '../src/ui/icons';

describe('gridlock minimal SVG icon library', () => {
  it('renders crisp 1.75px stroke decorative SVG icons with aria-hidden', () => {
    const svg = createSvgIcon('play', { size: 16 });
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('stroke-width')).toBe('1.75');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('sets role=img and aria-label when meaningful label is passed', () => {
    const svg = createSvgIcon('shieldCheck', { size: 16, label: 'An toàn chuyển pha' });
    expect(svg.getAttribute('aria-hidden')).toBeNull();
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('An toàn chuyển pha');
  });

  it('builds non-empty vector primitives for all 8 required icons', () => {
    const icons: IconName[] = [
      'play',
      'stop',
      'speed',
      'splitView',
      'signal',
      'shieldCheck',
      'warning',
      'camera',
    ];
    for (const name of icons) {
      expect(createSvgIcon(name).children.length).toBeGreaterThan(0);
    }
  });
});
