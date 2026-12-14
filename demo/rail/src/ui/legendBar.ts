export interface LegendItem {
  readonly id: string;
  readonly label: string;
  readonly swatchClass: string;
}

export const LEGEND_ITEMS: readonly LegendItem[] = [
  { id: 'truck', label: 'Xe tải', swatchClass: 'swatch-truck' },
  { id: 'car', label: 'Xe con', swatchClass: 'swatch-car' },
  { id: 'motorbike', label: 'Xe máy', swatchClass: 'swatch-moto' },
  { id: 'train', label: 'Tàu hỏa', swatchClass: 'swatch-train' },
  { id: 'trap-zone', label: 'Vùng xả ray', swatchClass: 'swatch-trap' },
];

export function createLegendBar(): HTMLElement {
  const bar = document.createElement('section');
  bar.className = 'legend-bar';
  bar.setAttribute('aria-label', 'Chú giải đối tượng trên bản đồ');

  for (const item of LEGEND_ITEMS) {
    const chip = document.createElement('span');
    chip.className = 'legend-item';

    const swatch = document.createElement('span');
    swatch.className = `legend-swatch ${item.swatchClass}`;
    swatch.setAttribute('aria-hidden', 'true');

    chip.append(swatch, document.createTextNode(item.label));
    bar.appendChild(chip);
  }

  return bar;
}
