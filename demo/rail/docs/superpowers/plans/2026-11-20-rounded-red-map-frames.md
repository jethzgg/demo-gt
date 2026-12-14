# Demo Rail — Rounded Red Map Frames Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đồng bộ khung viền đỏ bo góc phân cách từng bản đồ demo (`HIỆN TRẠNG • CHƯA DỰ BÁO` và `GIẢI PHÁP • ĐÈN XẢ RAY`, kể cả chế độ xem đơn) và bo góc các khung viền nội bộ trong `demo/rail/` theo đúng **Phương án A** đã chốt cùng `demo/gridlock/`.

**Architecture:** Giữ nguyên kiến trúc 1 `<canvas>` trong `demo/rail/src/ui/compositeRenderer.ts`; phủ nền `#FFFFFF`, chừa đệm ngoài `10px` và rãnh phân cách `12px`, `clip` từng panel map theo `roundRect(14px)` và vẽ viền đỏ `#D93025` (`2px`, thụt vào `1px`) bao quanh từng bản đồ. Đồng thời bo góc khung vùng cảnh báo `drawZoneGuides` trong `sceneLayers.ts`, bỏ đường viền đỏ phẳng trên đỉnh `.stage-card` trong `main.css` và thêm `overflow: hidden` cho `.kpi-card` trong `telemetry.css`. Không thay đổi lõi điều khiển đèn xả ray (`src/core/`) vì `demo/rail` không có pha đường cắt luân phiên đỏ ↔ xanh.

**Tech Stack:** TypeScript 5 (`strict`, `noUncheckedIndexedAccess`), Vite 6 (`base: './'`), HTML5 Canvas 2D, CSS Custom Properties Light Mode, Vitest 3 (`jsdom`, `@vitest/coverage-v8`).

**Spec:** [`../../../gridlock/docs/superpowers/specs/2026-11-20-synchronized-red-countdown-and-map-frames-design.md`](../../../gridlock/docs/superpowers/specs/2026-11-20-synchronized-red-countdown-and-map-frames-design.md) (mục Khung viền đỏ bo góc — Phương án A)

---

## Global Constraints

- **Thông số khung viền đỏ bo góc đồng nhất 100% với `demo/gridlock`:** `MAP_PANEL_FRAME = { padPx: 10, gapPx: 12, radiusPx: 14, borderWidthPx: 2 } as const`, màu viền `THEME_TOKENS.primaryRed` (`#D93025`), nền canvas `THEME_TOKENS.surfaceCard` (`#FFFFFF`).
- **Áp dụng đủ 4 bố cục:** `split` ngang (`>= 960px`), `split` dọc (`< 960px`), `solution`, `baseline`; xóa bỏ đường kẻ xám `2px` chia đôi cũ.
- **Không hồi quy giao diện, nội dung & lõi mô phỏng:** Giữ nguyên `src/core/*`, giữ nguyên bộ điều khiển tối giản và 5 nhãn legend, tuyệt đối không xuất hiện địa danh cấm (`Ngọc Hồi`, `Phan Trọng Tuệ`, `Văn Điển`, `QL1A`, `TL70`), giữ `prefers-reduced-motion`, mọi file nguồn `< 400` dòng, coverage `src/core/` ≥ `80%`.

---

## Review Focus

1. **Viền đỏ bo góc không bị cắt nét ở rìa canvas và giữ đúng rãnh `12px` ở cả `split` ngang (`1280px`) lẫn xếp dọc (`640px` / `375px`):** Mỗi panel map phải được clip bằng `roundRect(14px)` và vẽ viền `#D93025` thụt vào `1px` (`lineWidth = 2`), không còn vạch xám `2px` giữa hai map. *(Pin test: Task 1 — `test_rail_composite_renderer_frames_each_map_with_rounded_red_border_in_all_modes`)*
2. **Đổi `drawZoneGuides` sang `roundRect` không làm hỏng lớp gạch chéo 45° an toàn mù màu hoặc ảnh chụp `reducedMotion`:** Vùng cảnh báo kẹt ray vẫn phải clip và vẽ đủ `>= 4` nét gạch chéo 45° ở trạng thái nguy hiểm và không nhấp nháy dưới `prefers-reduced-motion: reduce`. *(Pin tests: existing `tests/canvasRenderer.test.ts` — `test_abstreet_canvas_renders_radar_and_colorblind_safe_zone` & `test_reduced_motion_disables_strobe_flashing`)*

---

## File Structure

| Đường dẫn | Hành động | Trách nhiệm đơn lẻ |
|---|---|---|
| `demo/rail/src/ui/compositeRenderer.ts` | Modify | Xuất `MAP_PANEL_FRAME` và đóng khung từng panel map bằng `renderFramedMapPanel` (`roundRect(14)` + `clip` + viền đỏ `#D93025` `2px`, đệm `10px`, rãnh `12px`), bỏ đường kẻ xám cũ. |
| `demo/rail/src/ui/sceneLayers.ts` | Modify | Bo góc khung vùng cảnh báo/an toàn trong `drawZoneGuides` (`roundRect(..., 0.9 * scale)`). |
| `demo/rail/src/styles/main.css` | Modify | Bỏ `border-top: 3px solid var(--color-primary)` trên `.stage-card` để không bị chồng 2 lớp viền đỏ. |
| `demo/rail/src/styles/telemetry.css` | Modify | Thêm `overflow: hidden` cho `.kpi-card` để viền hover ôm tròn góc `16px`. |
| `demo/rail/tests/compositeRenderer.test.ts` | Create | Bộ test kiểm chứng khung viền đỏ bo góc và rãnh `12px` trên đủ 4 bố cục (`split` ngang, `split` dọc, `solution`, `baseline`). |
| `demo/rail/README.md` | Modify | Ghi chú ngắn đồng bộ khung viền đỏ bo góc phân tách các bản đồ demo. |

---

### Task 1: Rounded Red Map Panel Borders (`#D93025`) & Rounded Inner Borders for `demo/rail`

**Files:**
- Modify: `demo/rail/src/ui/compositeRenderer.ts:1-99`
- Modify: `demo/rail/src/ui/sceneLayers.ts:38-70`
- Modify: `demo/rail/src/styles/main.css:187-196`
- Modify: `demo/rail/src/styles/telemetry.css:250-272`
- Create: `demo/rail/tests/compositeRenderer.test.ts`
- Modify: `demo/rail/README.md`

**Interfaces:**
- Consumes: `renderWorldCanvas` from `demo/rail/src/ui/canvasRenderer.ts`; `THEME_TOKENS` from `demo/rail/src/ui/themeTokens.ts`
- Produces:
  - In `demo/rail/src/ui/compositeRenderer.ts`:
    - `export const MAP_PANEL_FRAME = { padPx: 10, gapPx: 12, radiusPx: 14, borderWidthPx: 2 } as const`
    - `renderCompositeCanvas(canvas: HTMLCanvasElement, containerWidth: number, state: ComparisonState, config: CompositeRenderConfig): void`

- [ ] **Step 1: Viết failing test trong `demo/rail/tests/compositeRenderer.test.ts` (Review Focus #1)**

```ts
import { describe, expect, it } from 'vitest';
import { createComparison } from '../src/core/comparisonRunner';
import {
  MAP_PANEL_FRAME,
  renderCompositeCanvas,
  type CompositeViewMode,
} from '../src/ui/compositeRenderer';
import { THEME_TOKENS } from '../src/ui/themeTokens';

interface RoundRectCall {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly r: number;
}

interface StrokeEvent {
  readonly strokeStyle: string;
  readonly lineWidth: number;
  readonly lastRoundRect: RoundRectCall | null;
}

function createTrackingCanvas() {
  const strokes: StrokeEvent[] = [];
  let lastRoundRect: RoundRectCall | null = null;
  const noop = () => {};

  const ctx = {
    save: noop,
    restore: noop,
    beginPath: () => {
      lastRoundRect = null;
    },
    closePath: noop,
    rect: noop,
    roundRect: (x: number, y: number, w: number, h: number, r: number) => {
      lastRoundRect = { x, y, w, h, r };
    },
    clip: noop,
    fill: noop,
    stroke: () => {
      strokes.push({
        strokeStyle: ctx.strokeStyle,
        lineWidth: ctx.lineWidth,
        lastRoundRect,
      });
    },
    fillRect: noop,
    strokeRect: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: noop,
    measureText: () => ({ width: 80 }),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
  };

  const canvas = {
    width: 0,
    height: 0,
    style: { height: '' },
    getContext: () => ctx as unknown as CanvasRenderingContext2D,
  } as unknown as HTMLCanvasElement;

  return { canvas, strokes };
}

describe('rail compositeRenderer rounded red map panel framing', () => {
  // Review Focus #1
  it('test_rail_composite_renderer_frames_each_map_with_rounded_red_border_in_all_modes', () => {
    const state = createComparison('peak-standard');

    const cases: readonly {
      readonly width: number;
      readonly mode: CompositeViewMode;
      readonly expectedPanels: number;
      readonly stacked: boolean;
    }[] = [
      { width: 1280, mode: 'split', expectedPanels: 2, stacked: false },
      { width: 640, mode: 'split', expectedPanels: 2, stacked: true },
      { width: 1280, mode: 'solution', expectedPanels: 1, stacked: false },
      { width: 1280, mode: 'baseline', expectedPanels: 1, stacked: false },
    ];

    for (const c of cases) {
      const tracker = createTrackingCanvas();
      renderCompositeCanvas(tracker.canvas, c.width, state, {
        viewMode: c.mode,
        reducedMotion: false,
      });

      const redBorders = tracker.strokes.filter(
        (s) =>
          s.strokeStyle === THEME_TOKENS.primaryRed &&
          s.lineWidth === MAP_PANEL_FRAME.borderWidthPx &&
          s.lastRoundRect !== null &&
          s.lastRoundRect.r === MAP_PANEL_FRAME.radiusPx,
      );
      expect(redBorders.length).toBe(c.expectedPanels);

      if (c.expectedPanels === 2) {
        const a = redBorders[0]!.lastRoundRect!;
        const b = redBorders[1]!.lastRoundRect!;
        const gap = c.stacked
          ? (b.y - 1) - (a.y - 1 + a.h + 2)
          : (b.x - 1) - (a.x - 1 + a.w + 2);
        expect(gap).toBe(MAP_PANEL_FRAME.gapPx);
      }
    }
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/rail && npx vitest run tests/compositeRenderer.test.ts`
Expected: FAIL do chưa xuất `MAP_PANEL_FRAME` và chưa vẽ khung viền đỏ bo góc cho từng panel map.

- [ ] **Step 3: Triển khai khung viền đỏ bo góc & bo góc nội bộ trong `demo/rail/`**

1. **`demo/rail/src/ui/compositeRenderer.ts`**:
   - Xuất `MAP_PANEL_FRAME = { padPx: 10, gapPx: 12, radiusPx: 14, borderWidthPx: 2 } as const`.
   - Cộng `padPx * 2` (và `+ gapPx` khi `isStackedSplit`) vào `cssHeight`, phủ nền `THEME_TOKENS.surfaceCard` (`#FFFFFF`).
   - Thêm helper `renderFramedMapPanel(ctx, x, y, w, h, world, metrics, options)` thực hiện `roundRect(..., 14)` + `clip()` + `renderWorldCanvas(...)`, sau đó vẽ viền đỏ `THEME_TOKENS.primaryRed` (`lineWidth = 2`, thụt vào `1px`, `radius = 14`).
   - Áp dụng cho cả `split` ngang (`>= 960px`), `split` dọc (`< 960px`), `baseline`, `solution`; xóa vạch xám `THEME_TOKENS.borderLight` chia đôi cũ.
2. **`demo/rail/src/ui/sceneLayers.ts`** (`drawZoneGuides`): thay `fillRect` / `rect` / `strokeRect` của vùng cảnh báo kẹt ray bằng `ctx.beginPath(); ctx.roundRect(..., 0.9 * scale)` cho cả nền, clip gạch chéo 45°, viền nét đứt và viền xanh đôi.
3. **`demo/rail/src/styles/main.css` & `telemetry.css`**: bỏ `border-top: 3px solid var(--color-primary);` ở `.stage-card` và thêm `overflow: hidden;` vào `.kpi-card`.
4. **`demo/rail/README.md`**: cập nhật ghi chú khung viền đỏ bo góc phân cách từng map demo.

- [ ] **Step 4: Chạy toàn bộ test, coverage, typecheck và production build cho `demo/rail` xác nhận PASS**

Run:
```bash
cd demo/rail && npm run typecheck && npm run test:coverage && npm run build
```
Expected:
- `typecheck`: exit 0.
- `test:coverage`: 100% test files (13 files) PASS, coverage vùng `src/core/` ≥ `80%`.
- `build`: Vite build tĩnh ra `demo/rail/dist/` thành công không lỗi.
