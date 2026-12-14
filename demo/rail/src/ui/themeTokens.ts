export const THEME_TOKENS = {
  // Light UI Tokens synchronized 1:1 with src/styles/tokens.css
  bgPage: '#FAF9F6',
  bgSubtle: '#F4F3EF',
  surfaceCard: '#FFFFFF',
  surfaceHud: '#FFFFFF',
  surfaceRadar: '#F8FAFC',
  surfacePanel: '#111827',
  primaryRed: '#D93025',
  primaryRedHover: '#B91C1C',

  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#5F6672',
  borderLight: '#E5E7EB',
  borderStrong: '#CBD5E1',

  telemetryBlue: '#1D4ED8',
  telemetryBlueSoft: '#EFF6FF',
  signalGreenText: '#15803D',
  signalGreenSoft: '#ECFDF5',
  signalYellowText: '#C2410C',
  signalYellowSoft: '#FFF7ED',
  signalRedText: '#B91C1C',
  signalRedSoft: '#FEF2F2',
  neutralPillBg: '#F3F4F6',

  // A/B Street Daylight Canvas 2D Palette
  grass: '#D7E4C8',
  buildingFill: '#E7E5DF',
  buildingStroke: '#C7C4BC',
  buildingShadow: 'rgba(17, 24, 39, 0.10)',
  sidewalk: '#CBD5E1',
  curb: '#94A3B8',
  asphalt: '#4B5563',
  laneYellow: '#FACC15',
  laneWhite: '#FFFFFF',
  ballast: '#D6D3CD',
  sleeper: '#78716C',
  railSteel: '#475569',
  railHighlight: '#E2E8F0',

  // Daylight Vehicles & Signal Lamps
  truckBody: '#EA580C',
  truckCab: '#FB923C',
  truckStroke: '#9A3412',
  carOpposite: '#2563EB',
  carMain: '#F8FAFC',
  carStroke: '#1E293B',
  motoBody: '#EAB308',
  motoStroke: '#713F12',
  trainBody: '#DC2626',
  trainCab: '#FACC15',

  signalGreen: '#22C55E',
  signalYellow: '#F59E0B',
  signalRed: '#EF4444',
  signalRedDark: '#7F1D1D',
  white: '#FFFFFF',

  fontSans: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
  fontMono: "'Fira Code', ui-monospace, monospace",
} as const;

function parseHexChannel(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const normalized = hex.startsWith('#') ? hex.slice(1) : hex;
  if (normalized.length !== 6) {
    throw new Error(`Expected 6-digit hex color, received: ${hex}`);
  }
  const r = parseHexChannel(normalized, 0);
  const g = parseHexChannel(normalized, 2);
  const b = parseHexChannel(normalized, 4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexForeground: string, hexBackground: string): number {
  const lumA = relativeLuminance(hexForeground);
  const lumB = relativeLuminance(hexBackground);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}
