export type IconName =
  | 'play'
  | 'stop'
  | 'speed'
  | 'splitView'
  | 'signal'
  | 'shieldCheck'
  | 'warning'
  | 'camera';

export interface SvgIconOptions {
  readonly size?: 14 | 16 | 18 | 20;
  readonly label?: string;
  readonly className?: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

type PrimitiveShape =
  | { readonly tag: 'path'; readonly attrs: Record<string, string> }
  | { readonly tag: 'circle'; readonly attrs: Record<string, string> }
  | { readonly tag: 'rect'; readonly attrs: Record<string, string> };

const ICON_SHAPES: Record<IconName, readonly PrimitiveShape[]> = {
  play: [{ tag: 'path', attrs: { d: 'M7 5.5v13l11-6.5-11-6.5Z' } }],
  stop: [{ tag: 'rect', attrs: { x: '6.5', y: '6.5', width: '11', height: '11', rx: '2' } }],
  speed: [
    { tag: 'path', attrs: { d: 'M4.5 16a8.5 8.5 0 1 1 15 0' } },
    { tag: 'path', attrs: { d: 'm12 13 4-4' } },
    { tag: 'circle', attrs: { cx: '12', cy: '13', r: '1.2' } },
  ],
  splitView: [
    { tag: 'rect', attrs: { x: '3.5', y: '4.5', width: '17', height: '15', rx: '2' } },
    { tag: 'path', attrs: { d: 'M12 4.5v15' } },
  ],
  signal: [
    { tag: 'rect', attrs: { x: '7.5', y: '2.5', width: '9', height: '19', rx: '3' } },
    { tag: 'circle', attrs: { cx: '12', cy: '7', r: '1.6' } },
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.6' } },
    { tag: 'circle', attrs: { cx: '12', cy: '17', r: '1.6' } },
  ],
  shieldCheck: [
    { tag: 'path', attrs: { d: 'M12 3.5 5 6.5v5.5c0 4.4 3 7.8 7 8.8 4-1 7-4.4 7-8.8V6.5l-7-3Z' } },
    { tag: 'path', attrs: { d: 'm9 12.2 2.1 2.1 4-4.2' } },
  ],
  warning: [
    {
      tag: 'path',
      attrs: {
        d: 'M10.4 4.5 3.3 17a1.8 1.8 0 0 0 1.6 2.7h14.2a1.8 1.8 0 0 0 1.6-2.7L13.6 4.5a1.8 1.8 0 0 0-3.2 0Z',
      },
    },
    { tag: 'path', attrs: { d: 'M12 9.5v4M12 16.5h.01' } },
  ],
  camera: [
    {
      tag: 'path',
      attrs: {
        d: 'M4 8.5a2 2 0 0 1 2-2h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z',
      },
    },
    { tag: 'circle', attrs: { cx: '12', cy: '13', r: '3.2' } },
  ],
};

export function createSvgIcon(name: IconName, options: SvgIconOptions = {}): SVGSVGElement {
  const size = options.size ?? 16;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  if (options.className) {
    svg.setAttribute('class', options.className);
  }

  if (options.label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
  }

  for (const shape of ICON_SHAPES[name]) {
    const el = document.createElementNS(SVG_NS, shape.tag);
    for (const [key, val] of Object.entries(shape.attrs)) {
      el.setAttribute(key, val);
    }
    svg.appendChild(el);
  }

  return svg;
}
