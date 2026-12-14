# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Đèn Xả Ray Light (`demo/rail/`)
**Style:** Swiss Card + A/B Street Daylight (Light Mode)
**Design Dials:** Variance 3/10 (Centered / Minimal) | Motion 3/10 (Subtle) | Density 5/10 (Standard)

---

## Global Rules

### Color Palette (Synchronized 1:1 with `src/styles/tokens.css` & `src/ui/themeTokens.ts`)

| Role | Hex | CSS Variable |
|---|---|---|
| Page Background | `#FAF9F6` | `--color-bg` |
| Card Surface | `#FFFFFF` | `--color-surface` |
| Subtle Surface | `#F4F3EF` | `--color-surface-subtle` |
| Hairline Border | `#E5E7EB` | `--color-border` |
| Strong Border | `#CBD5E1` | `--color-border-strong` |
| Primary Action | `#D93025` (hover `#B91C1C`) | `--color-primary` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Text Primary | `#111827` | `--color-text` |
| Text Secondary | `#4B5563` | `--color-text-secondary` |
| Text Muted | `#5F6672` | `--color-text-muted` |
| Focus Ring | `#111827` | `--color-ring` |
| Success (Text / Soft) | `#15803D` / `#ECFDF5` | `--color-success-text` / `--color-success-soft` |
| Warning (Text / Soft) | `#C2410C` / `#FFF7ED` | `--color-warning-text` / `--color-warning-soft` |
| Danger (Text / Soft) | `#B91C1C` / `#FEF2F2` | `--color-danger-text` / `--color-danger-soft` |
| Telemetry (Text / Soft) | `#1D4ED8` / `#EFF6FF` | `--color-telemetry` / `--color-telemetry-soft` |

**Canvas Map Palette (A/B Street Daylight):**
- Grass `#D7E4C8`, Buildings `#E7E5DF` (stroke `#C7C4BC`), Sidewalks `#CBD5E1` (curb `#94A3B8`), Asphalt `#4B5563`, Railway ballast `#D6D3CD`, Sleepers `#78716C`, Steel rails `#475569`.
- Vehicles & Signals: Truck `#EA580C`, Opposite car `#2563EB`, Main car `#F8FAFC`, Motorbike `#EAB308`, Train `#DC2626`, Signal Green `#22C55E`, Yellow `#F59E0B`, Red `#EF4444`.
- **Semantic Map Framing:** Baseline panel uses `#D93025` (`primaryRed`); Solution panel uses `#15803D` (`signalGreenText`), both with `14px` rounded border (`2px`) and `12px` split gap.

### Typography

- **UI & Headlines:** `'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Telemetry & Monospace:** `'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace` (`font-variant-numeric: tabular-nums` for `T_ETA`, LED `08 → 01` / `03 → 01`, timeline clock, and KPI values).
- **Google Fonts:**
  `https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Fira+Code:wght@500;600;700&display=swap`

### Spacing & Radius Tokens

*Density: 5/10 — Standard*

| Token | Value | Usage |
|---|---|---|
| `--space-1` | `4px` | Tight inline gaps |
| `--space-2` | `8px` | Compact control rows & pill gaps |
| `--space-3` | `12px` | Card gaps & panel padding |
| `--space-4` | `16px` | Horizontal card padding |
| `--space-5` | `20px` | Section padding |
| `--space-6` | `24px` | Major spacing |
| `--radius-sm` | `6px` | Phase steps |
| `--radius-md` | `10px` | Buttons & inputs |
| `--radius-lg` | `16px` | Top-level cards |
| `--radius-full` | `999px` | Status pills & progress bars |

### Shadow Depths

| Token | Value | Usage |
|---|---|---|
| `--shadow-sm` | `0 1px 3px rgba(17, 24, 39, 0.05)` | Header, settings, narration & KPI cards |
| `--shadow-md` | `0 10px 24px rgba(17, 24, 39, 0.08)` | Main simulation stage card |

---

## Component Specs

- **Interactive Buttons (`.seg-btn`, `.ctrl-btn`):** `cursor: pointer`, `150ms cubic-bezier(0.2, 0.8, 0.2, 1)` transitions on background/border/color, `min-height: 36px` desktop (`44px` on `<= 768px`), visible `2px solid #111827` focus ring.
- **Scenario Bar (`.scenario-bar`):** Compact single-row horizontal scroll on mobile (`<= 768px`) with `white-space: nowrap` pills so KPI cards stay reachable without page horizontal overflow.
- **Read-Only Cards (`.kpi-card`, `.narration-panel`):** Static surfaces with **no hover lift or interactive border flash** (prevents false affordance).
- **Motion:** Honor `@media (prefers-reduced-motion: reduce)` in both CSS and JS (`matchMedia`).

---

## Anti-Patterns (Do NOT Use)

- ❌ Pure white `#FFFFFF` page backgrounds (use `#FAF9F6` cream canvas)
- ❌ Dark-mode boilerplate tokens mixed into light-mode UI
- ❌ Emojis as UI icons (use custom linear SVG icons in `src/ui/icons.ts`)
- ❌ Hover lifts (`translateY`) or interactive cues on non-clickable KPI cards
- ❌ Using `#D93025` red borders on both Baseline and Solution map frames simultaneously
- ❌ Low contrast text (`< 4.5:1`), invisible focus states, or horizontal page scroll at `375px`

---

## Pre-Delivery Checklist

- [x] No emojis used as icons (linear SVG icon set in `src/ui/icons.ts`)
- [x] `cursor: pointer` on all clickable elements; static hover on read-only KPI cards
- [x] Hover transitions `150ms–220ms` with `prefers-reduced-motion` support
- [x] Light mode contrast $\ge 5.2:1$ (`#111827`, `#4B5563`, `#5F6672` on `#FFFFFF`/`#FAF9F6`)
- [x] Visible `:focus-visible` states (`2px solid #111827`) and `skip-link`
- [x] Semantic map borders (`#D93025` Baseline vs `#15803D` Solution)
- [x] Responsive across `375px`, `768px`, `1024px`, `1440px` without horizontal page scroll
