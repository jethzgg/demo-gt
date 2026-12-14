# Đèn Xả Ray — Light-Mode A/B Street UI/UX Redesign Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thiết kế lại hoàn toàn giao diện Web Demo `demo/` theo phong cách **nền sáng tối giản dạng card trắng điểm nhấn đỏ** (theo ảnh tham chiếu) kết hợp **bản đồ mô phỏng đô thị ban ngày kiểu A/B Street** trên Canvas 2D — tinh gọn toàn bộ phần điều khiển chỉ giữ **Bắt đầu mô phỏng, Dừng mô phỏng, Set tốc độ (`0.5x / 1x / 2x`), Thanh tua thời gian**, chạy **01 kịch bản chuẩn duy nhất**, **bỏ toàn bộ địa danh cụ thể** (*Ngọc Hồi, Phan Trọng Tuệ, Văn Điển*), **bỏ nút ghi hình / chụp ảnh / nhảy mốc**, và **Legend chỉ hiển thị tên**.

**Architecture:** Giữ nguyên 100% lõi mô phỏng vật lý và máy trạng thái an toàn `8s xanh cuối + 3s vàng` trong `demo/src/core/` (không phá vỡ logic đã kiểm chứng). Làm mới toàn bộ tầng trình bày (`demo/index.html`, `demo/design-system/`, `demo/src/styles/`, `demo/src/ui/`, `demo/src/main.ts`) trên stack **Vite + TypeScript + HTML5 Canvas 2D + 3-Layer CSS Design Tokens** theo skill `ui-ux-pro-max` (*Minimalism & Swiss Style — Light Mode*) và `design-system`.

**Tech Stack:** TypeScript 5 (strict), Vite 6, HTML5 Canvas 2D (A/B Street daylight vector style), CSS Custom Properties (Primitive → Semantic → Component), Inline Phosphor-style SVG Icons, Vitest 3 (`jsdom`).

**Spec & Yêu cầu đã chốt từ người dùng + Skill:**
- **Ngôn ngữ UI bên ngoài (từ ảnh tham chiếu + `ui-ux-pro-max` Minimalism & Swiss Light Mode):**
  - Nền trang trắng ấm `#FAF9F6` (tránh nền trắng gắt, nổi rõ khối card); card trắng tinh `#FFFFFF` bo `16px`, viền mảnh `#E5E7EB`, bóng đổ nhẹ; card trọng tâm nhấn viền đỉnh đỏ `#D93025`.
  - Màu hành động chính đỏ gạch `#D93025` (hover `#B91C1C`, chữ `#FFFFFF`) dùng cho nút **Bắt đầu mô phỏng** và pill đang chọn (`1x`, chế độ xem).
  - Huy hiệu trạng thái dạng **Pastel Pill** kèm icon SVG mảnh (`#EFF6FF`/`#1D4ED8`, `#ECFDF5`/`#15803D`, `#FFF7ED`/`#C2410C`, `#FEF2F2`/`#B91C1C`).
  - Typography: `Be Vietnam Pro` (tiếng Việt sắc nét) + `Fira Code` (`font-variant-numeric: tabular-nums` cho đồng hồ, `T_ETA`, LED `08 → 01`, KPI).
- **Ngôn ngữ bản đồ Canvas 2D (theo A/B Street — `github.com/a-b-street/abstreet`):**
  - Bản đồ đô thị góc nhìn từ trên xuống ban ngày: thảm cỏ/đất dịu (`#D7E4C8`), khối nhà kiến trúc (`#E7E5DF` có viền & bóng đổ mảnh) ở các góc ngoài hành lang giao thông, vỉa hè bê tông sáng (`#CBD5E1`) bo góc giao lộ, mặt đường nhựa xám đậm sắc nét (`#4B5563`) với vạch sang đường zebra trắng, vạch phân làn rõ từng làn, mũi tên sơn mặt đường (`↓`, `↰`, `↑`) và cung dẫn hướng rẽ trái nét đứt.
  - Tuyến đường sắt ban ngày (nền đá dăm sáng `#D6D3CD`, tà vẹt gỗ `#78716C`, ray thép kép, cần chắn sọc đỏ–trắng) kèm dải **Radar đường sắt thượng lưu (`1200m → 0m`)** sáng rõ ngay trên khung bản đồ để theo dõi `T_ETA`.
  - Phương tiện cách điệu A/B Street màu tươi ban ngày có kính lái, bóng đổ nhẹ và **đèn phanh đỏ sáng** khi xe bị dừng chờ.
- **Quyết định cắt gọn tính năng (bắt buộc tuân thủ đúng yêu cầu):**
  1. **Xóa hoàn toàn:** nút Ghi Video (`.webm`), nút Chụp Slide (`.png`), nút Chế độ Quay Video (16:9), thanh chọn 4 kịch bản, các nút nhảy tới mốc, các thanh slider tinh chỉnh tốc độ tàu / cửa sổ xả / phục hồi, checkbox ẩn/hiện vùng.
  2. **Giữ đúng cụm Setting tối giản:** **Bắt đầu mô phỏng**, **Dừng mô phỏng**, **Set tốc độ (`0.5x / 1x / 2x`)**, cùng **Thanh tua thời gian** (scrubber) và cụm chuyển góc nhìn (`Song song` | `Giải pháp` | `Hiện trạng`).
  3. **Chạy duy nhất 01 kịch bản chuẩn** (lấy từ `peak-standard` trong `src/core/scenarios.ts`, không hiển thị bộ chọn 4 kịch bản).
  4. **Xóa sạch địa danh cụ thể:** không hiển thị *"Ngọc Hồi"*, *"Phan Trọng Tuệ"*, *"QL1A"*, *"TL70"*, *"Văn Điển"*, *"Bắc – Nam"* trên giao diện, Canvas, hay phụ đề. Đổi sang nhãn phổ quát: **`Đường chính`**, **`Đường nhánh`**, **`Đường sắt`**.
  5. **Legends chỉ hiển thị TÊN:** `[mẫu màu/hình mini] + Tên` (`Xe tải`, `Xe con`, `Xe máy`, `Tàu hỏa`, `Vùng xả ray`), tuyệt đối không có câu chú thích mô tả dài.

## Global Constraints

- **Không thay đổi logic mô phỏng trong `demo/src/core/`:** Toàn bộ 26 test lõi hiện có (bất biến `8s xanh cuối + 3s vàng`, vật lý chắn làn, đối chứng công bằng) phải tiếp tục PASS nguyên vẹn.
- **Tương phản WCAG 2.2 AA trên nền sáng:** Mọi chữ thường trên `#FFFFFF` và `#FAF9F6` đạt **≥ 4.5:1** (`#111827`, `#4B5563`, `#6B7280`); nút đỏ `#D93025` với chữ trắng `#FFFFFF` đạt **≥ 5.0:1**; viền, icon, đèn tín hiệu đạt **≥ 3:1**; không truyền đạt trạng thái chỉ bằng màu sắc.
- **Kiến trúc token 3 tầng (`design-system`):** Mọi giá trị màu, khoảng cách 4/8px, bo góc, bóng đổ, chữ, focus ring nằm tập trung trong `tokens.css` và đồng bộ 1:1 sang `themeTokens.ts` cho Canvas 2D.
- **Không dùng emoji hoặc ký tự thô (`✓`) làm icon UI:** Dùng inline SVG phong cách Phosphor (`viewBox="0 0 24 24"`, `stroke-width="1.75"`, `aria-hidden="true"` khi đi kèm nhãn).
- **Chống rung số & tối ưu hiệu năng:** Dùng `Fira Code` + `tabular-nums` cho mọi số biến động; render theo cờ `dirty` (không ghi đè DOM 60 FPS khi đã bấm Dừng mô phỏng) và tự dừng khi chuyển tab (`document.hidden`).
- **Tôn trọng `prefers-reduced-motion: reduce`:** Tắt transition CSS, tắt nháy chuông 4Hz trên Canvas, và khởi tạo ở khung hình chụp rõ ràng (`t = 24s`, trạng thái dừng) để người dùng chủ động bấm *Bắt đầu mô phỏng*.
- **Responsive 4 mốc:** Kiểm tra hiển thị gọn gàng không tràn ngang ở `1440px`, `1024px`, `768px`, `375px`; trên laptop `1440×900` / `1280×800`, khung mô phỏng song song + thanh tua + Setting + KPI hiển thị gọn gàng, sạch sẽ.

## Review Focus

1. **Lộ lại địa danh cũ hoặc nút/chú thích thừa ngoài phạm vi yêu cầu:** Tuyệt đối không còn chữ *"Ngọc Hồi"*, *"Phan Trọng Tuệ"*, *"Văn Điển"* trên HTML/Canvas/phụ đề; không có nút ghi hình, chụp ảnh, quay 16:9, chọn 4 kịch bản, hay nút nhảy mốc; mỗi mục Legend chỉ gồm 1 tên ngắn không kèm câu giải thích. *(Pin test: Task 3 — `test_canvas_and_narrator_omit_place_names` & Task 5 — `test_controls_render_only_requested_minimal_settings_and_legends`)*
2. **Tương phản nền sáng không đạt WCAG AA hoặc vùng xả ray chỉ phân biệt bằng màu đỏ–lục:** Mọi cặp màu chữ/nền trong `THEME_TOKENS` phải vượt `contrastRatio >= 4.5`; vùng xả ray trên bản đồ A/B Street phải kết hợp gạch chéo 45° + viền nét đứt + nhãn ngắn để người mù màu vẫn đọc chuẩn xác. *(Pin test: Task 1 — `test_light_theme_tokens_meet_wcag_aa_contrast` & Task 3 — `test_abstreet_canvas_renders_radar_and_colorblind_safe_zone`)*
3. **Kéo thanh tua (`scrubber`) làm lệch đồng bộ Hiện trạng vs Giải pháp hoặc không khởi chạy lại được khi hết kịch bản:** `seekComparisonToTime` phải tính tất định cùng mốc cho cả `baseline` và `solution`, clamp trong `[0, durationSec]`; khi chạy hết thời lượng, bấm *Bắt đầu mô phỏng* phải tự chạy lại từ `0s`. *(Pin test: Task 4 — `test_seek_to_time_is_deterministic_and_clamped` & Task 6 — `test_start_restarts_from_zero_when_scenario_finished`)*
4. **Render 60 FPS khi đang dừng hoặc khi tab bị ẩn làm tốn CPU và giật thanh tua:** `main.ts` chỉ chạy `syncUi()` khi có thay đổi (`dirty`), tạm dừng khi `document.hidden`, và `role="status"` chỉ cập nhật text khi thực sự đổi pha. *(Pin test: Task 5 — `test_status_live_region_only_updates_on_phase_change` & Task 6 — `test_hidden_tab_stops_simulation_cleanly`)*
5. **Thiếu `prefers-reduced-motion: reduce` hoặc thiếu chuẩn bàn phím / focus ring trên nền trắng:** Dưới `prefers-reduced-motion: reduce`, trang mở ở ảnh tĩnh `t = 24s` ở trạng thái dừng và chuông đường ngang không nháy 4Hz; mọi nút có `aria-pressed` hoặc `disabled` đúng ngữ nghĩa, vòng focus tối `#111827`, phím `Space` bắt đầu/dừng mô phỏng mà không ảnh hưởng khi đang tương tác với thanh tua. *(Pin test: Task 3 — `test_reduced_motion_disables_strobe_flashing` & Task 6 — `test_reduced_motion_and_space_shortcut`)*

---

## File Structure

| Đường dẫn | Thao tác | Trách nhiệm đơn lẻ |
|---|---|---|
| `demo/design-system/den-xa-ray-light/MASTER.md` | Create | Nguồn chân lý hệ thống thiết kế Light Mode sinh bằng `ui-ux-pro-max --persist`. |
| `demo/index.html` | Modify | Nạp font `Be Vietnam Pro` + `Fira Code` (subset Vietnamese), `theme-color: #FAF9F6`, tiêu đề trung lập `Đèn Xả Ray – Mô phỏng Giao cắt Đường sắt`. |
| `demo/src/styles/tokens.css` | Create | 3 tầng token Light Mode (`#FAF9F6`, `#FFFFFF`, `#D93025`, pastel pills, chữ `#111827`/`#4B5563`/`#6B7280`, spacing 4/8px, bo góc `16px`, bóng đổ nhẹ, focus ring `#111827`). |
| `demo/src/ui/themeTokens.ts` | Create | Bảng màu đồng bộ 1:1 giữa Light UI và bản đồ A/B Street ban ngày + hàm `contrastRatio`. |
| `demo/src/ui/icons.ts` | Create | Bộ icon Inline SVG phong cách Phosphor mảnh cho đúng các thành phần giữ lại (`play`, `stop`, `speed`, `splitView`, `train`, `shieldCheck`, `warning`). |
| `demo/src/ui/railRadarLayer.ts` | Create | Thanh Radar đường sắt thượng lưu ban ngày (`1200m → 0m`, Cảm biến A/B, mốc chuông 30s, biểu tượng tàu + nhãn `T_ETA`). |
| `demo/src/ui/sceneLayers.ts` | Modify | Vẽ bản đồ đô thị ban ngày kiểu **A/B Street**: nền cỏ dịu, khối nhà kiến trúc, vỉa hè bo góc, vạch zebra, mặt đường nhựa xám, mũi tên làn `↓ ↰ ↑`, cung rẽ trái, đường sắt, vùng xả ray có gạch chéo chống mù màu, nhãn trung lập `Đường chính` / `Đường nhánh` / `Đường sắt`. |
| `demo/src/ui/canvasRenderer.ts` | Modify | Vẽ xe phong cách A/B Street (kính lái, bóng đổ, đèn phanh đỏ, xe tải 12m cam nổi bật), hộp đèn tín hiệu sáng sắc nét có `08 → 01` / `03 → 01`, và Top HUD sáng gọn. |
| `demo/src/ui/phaseNarrator.ts` | Modify | Cập nhật lời diễn giải pha gọn gàng, xóa sạch địa danh *Ngọc Hồi*, *Phan Trọng Tuệ*, *ga Văn Điển*. |
| `demo/src/ui/simulationBridge.ts` | Create | Hàm thuần `seekComparisonToTime` cho thanh tua thời gian tất định. |
| `demo/src/ui/timelineBar.ts` | Create | Thanh tua duy nhất (`<input type="range">` trên dải màu 5 pha + nhãn `MM:SS / MM:SS`), **không có nút nhảy mốc**. |
| `demo/src/ui/legendBar.ts` | Create | Dải chú giải tối giản **chỉ gồm mẫu hình + tên ngắn** (`Xe tải`, `Xe con`, `Xe máy`, `Tàu hỏa`, `Vùng xả ray`), không chú thích. |
| `demo/src/ui/controls.ts` | Modify | Giao diện card trắng tối giản theo ảnh mẫu: bỏ toàn bộ ghi hình/chụp ảnh/quay 16:9/4 kịch bản/slider thừa; giữ đúng **Bắt đầu mô phỏng**, **Dừng mô phỏng**, **Set tốc độ (`0.5x / 1x / 2x`)**, thanh tua, legend chỉ tên, trạng thái pha và 4 card KPI pastel. |
| `demo/src/styles/main.css` | Modify | Import `tokens.css`, layout Light Mode card trắng viền mảnh `#E5E7EB`, nút đỏ `#D93025`, card nổi bật viền đỉnh đỏ, hover/focus-visible chuẩn, responsive `1440/1024/768/375px`, `prefers-reduced-motion`. |
| `demo/src/main.ts` | Modify | Gỡ hoàn toàn logic recorder/presentation/4-scenario; chạy 01 kịch bản chuẩn, nối `onStart` / `onStop` / `onSetSpeed` / `onSeek`, render theo cờ `dirty`, `ResizeObserver`, `visibilitychange`, `prefers-reduced-motion`. |
| `demo/README.md` | Modify | Cập nhật tài liệu vận hành khớp giao diện Light Mode tối giản mới. |

---

### Task 1: Light-Mode Design System & 3-Layer Tokens (`#FAF9F6` / `#FFFFFF` / `#D93025` + A/B Street Palette)

**Files:**
- Create: `demo/design-system/den-xa-ray-light/MASTER.md`
- Create: `demo/src/styles/tokens.css`
- Create: `demo/src/ui/themeTokens.ts`
- Modify: `demo/index.html`
- Test: `demo/tests/themeTokens.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `demo/src/styles/tokens.css`: 3-layer Light Mode tokens (`--raw-*` → `--color-bg: #FAF9F6`, `--color-surface: #FFFFFF`, `--color-primary: #D93025`, `--color-text: #111827`, `--color-text-secondary: #4B5563`, `--color-text-muted: #6B7280`, `--color-border: #E5E7EB`, pastel pill tokens, `--font-sans`, `--font-mono`, `--space-*`, `--radius-*`, `--shadow-*`)
  - `demo/src/ui/themeTokens.ts`:
    - `THEME_TOKENS` (Light UI tokens: `bgPage`, `surfaceCard`, `surfaceHud`, `primaryRed`, `textPrimary`, `textSecondary`, `textMuted`, `borderLight`, `signalGreenText`, `telemetryBlue`; A/B Street Daylight Canvas tokens: `grass`, `buildingFill`, `buildingStroke`, `sidewalk`, `curb`, `asphalt`, `laneYellow`, `laneWhite`, `ballast`, `sleeper`, `railSteel`, `truckBody`, `truckCab`, `carOpposite`, `carMain`, `motoBody`, `signalGreen`, `signalYellow`, `signalRed`, `fontSans`, `fontMono`)
    - `contrastRatio(hexForeground: string, hexBackground: string): number`

- [ ] **Step 1: Persist Design System Light Mode bằng CLI `ui-ux-pro-max`**

Run: `python3 ".agents/skills/ui-ux-pro-max/scripts/search.py" "minimal clean white card light simulation tool" --design-system --density 5 --motion 3 --variance 3 --persist -p "Den Xa Ray Light" --output-dir "demo"`
Expected: Tạo thành công `demo/design-system/den-xa-ray-light/MASTER.md` (chọn *Minimalism & Swiss Style* Light Mode; ghi chú override bảng màu sang `#FAF9F6` / `#FFFFFF` / `#D93025` theo ảnh mẫu và font `Be Vietnam Pro` + `Fira Code` hỗ trợ đầy đủ tiếng Việt).

- [ ] **Step 2: Viết failing test kiểm định WCAG AA trên phông nền trắng trong `demo/tests/themeTokens.test.ts` (Review Focus #2)**

```ts
import { describe, expect, it } from 'vitest';
import { contrastRatio, THEME_TOKENS } from '../src/ui/themeTokens';

describe('light mode & A/B Street theme tokens', () => {
  it('test_light_theme_tokens_meet_wcag_aa_contrast', () => {
    expect(contrastRatio(THEME_TOKENS.textPrimary, THEME_TOKENS.bgPage)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textPrimary, THEME_TOKENS.surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textSecondary, THEME_TOKENS.surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textMuted, THEME_TOKENS.bgPage)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', THEME_TOKENS.primaryRed)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.telemetryBlue, THEME_TOKENS.surfaceHud)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.signalGreenText, THEME_TOKENS.surfaceHud)).toBeGreaterThanOrEqual(4.5);
  });

  it('uses Be Vietnam Pro and Fira Code fonts', () => {
    expect(THEME_TOKENS.fontSans).toContain('Be Vietnam Pro');
    expect(THEME_TOKENS.fontMono).toContain('Fira Code');
  });
});
```

- [ ] **Step 3: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/themeTokens.test.ts`
Expected: FAIL vì chưa có `src/ui/themeTokens.ts`.

- [ ] **Step 4: Triển khai `demo/src/styles/tokens.css`, `demo/src/ui/themeTokens.ts` và cập nhật `demo/index.html`**

- **`demo/index.html`:** Tiêu đề trung lập `<title>Đèn Xả Ray – Mô phỏng Giao cắt Đường sắt</title>` (xóa *"Nút Văn Điển"*), nạp `Be Vietnam Pro` (`400;500;600;700;800`) + `Fira Code` (`500;600;700`), đặt `<meta name="theme-color" content="#FAF9F6" />`.
- **`demo/src/styles/tokens.css`:** Token 3 tầng Light Mode bám sát ảnh mẫu (`--color-bg: #FAF9F6`, `--color-surface: #FFFFFF`, `--color-surface-subtle: #F4F3EF`, `--color-primary: #D93025`, `--color-primary-hover: #B91C1C`, `--color-text: #111827`, `--color-text-secondary: #4B5563`, `--color-text-muted: #5F6672` để chắc chắn đạt ≥ 5.2:1 trên cả `#FFFFFF` và `#FAF9F6`, `--color-border: #E5E7EB`, pastel badges cho neutral/success/warning/danger, bóng card mềm `0 1px 3px rgba(17, 24, 39, 0.05)` và `0 10px 24px rgba(17, 24, 39, 0.08)`, focus ring `#111827`).
- **`demo/src/ui/themeTokens.ts`:** Bảng hằng số `THEME_TOKENS` cho cả Light HUD lẫn A/B Street Daylight Canvas + hàm thuần `contrastRatio`.

- [ ] **Step 5: Chạy test & typecheck xác nhận PASS**

Run: `cd demo && npx vitest run tests/themeTokens.test.ts && npm run typecheck`
Expected: PASS, typecheck exit 0.

- [ ] **Step 6: Commit Task 1**

```bash
cd demo && git add design-system/ index.html src/styles/tokens.css src/ui/themeTokens.ts tests/themeTokens.test.ts && git commit -m "feat(ui): establish light-mode design system and A/B Street daylight tokens"
```

---

### Task 2: Minimal Inline SVG Icon Library

**Files:**
- Create: `demo/src/ui/icons.ts`
- Test: `demo/tests/icons.test.ts`

**Interfaces:**
- Consumes: none
- Produces in `demo/src/ui/icons.ts`:
  - `IconName = 'play' | 'stop' | 'speed' | 'splitView' | 'train' | 'shieldCheck' | 'warning' | 'clock'`
  - `createSvgIcon(name: IconName, options?: { size?: 14 | 16 | 18 | 20; label?: string; className?: string }): SVGSVGElement`

- [ ] **Step 1: Viết failing test trong `demo/tests/icons.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createSvgIcon, type IconName } from '../src/ui/icons';

describe('minimal SVG icon library', () => {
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

  it('builds non-empty vector primitives for all required icons', () => {
    const icons: IconName[] = ['play', 'stop', 'speed', 'splitView', 'train', 'shieldCheck', 'warning', 'clock'];
    for (const name of icons) {
      expect(createSvgIcon(name).children.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/icons.test.ts`
Expected: FAIL vì chưa có `src/ui/icons.ts`.

- [ ] **Step 3: Triển khai `demo/src/ui/icons.ts`**

Tạo SVG bằng `document.createElementNS('http://www.w3.org/2000/svg', ...)` theo chuẩn đường nét mảnh Phosphor (`stroke-width="1.75"`, `stroke-linecap="round"`, `stroke-linejoin="round"`). Không thêm icon ghi hình/chụp ảnh/quay video.

- [ ] **Step 4: Chạy test xác nhận PASS**

Run: `cd demo && npx vitest run tests/icons.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
cd demo && git add src/ui/icons.ts tests/icons.test.ts && git commit -m "feat(ui): add minimal Phosphor-style inline SVG icon helpers"
```

---

### Task 3: A/B Street Daylight Canvas 2D Renderer, Upstream Rail Radar & Neutral Copy

**Files:**
- Create: `demo/src/ui/railRadarLayer.ts`
- Modify: `demo/src/ui/sceneLayers.ts`
- Modify: `demo/src/ui/canvasRenderer.ts`
- Modify: `demo/src/ui/phaseNarrator.ts`
- Modify: `demo/tests/canvasRenderer.test.ts`
- Modify: `demo/tests/phaseNarrator.test.ts`

**Interfaces:**
- Consumes: `THEME_TOKENS` from `demo/src/ui/themeTokens.ts`, `WORLD_GEOMETRY`, `isVehicleBlockingOpposite`, `isVehicleInTrackZone`, `isVehicleInBufferZone` from `demo/src/core/geometry.ts`, `WorldState`, `WorldMetrics` from `demo/src/core/types.ts`
- Produces:
  - `demo/src/ui/railRadarLayer.ts`: `drawRailRadar(ctx: CanvasRenderingContext2D, world: WorldState, x: number, y: number, width: number, height: number): void`
  - `demo/src/ui/canvasRenderer.ts`: `RenderOptions` (`panelTitle: string`, `reducedMotion?: boolean`), `renderWorldCanvas(ctx: CanvasRenderingContext2D, world: WorldState, metrics: WorldMetrics, width: number, height: number, options: RenderOptions): void`
  - `demo/src/ui/phaseNarrator.ts`: `describePhase(world: WorldState): PhaseNarration` (không chứa bất kỳ địa danh cụ thể nào)

- [ ] **Step 1: Cập nhật failing test trong `demo/tests/canvasRenderer.test.ts` và `demo/tests/phaseNarrator.test.ts` (Review Focus #1, #2, #5)**

Bổ sung các kiểm định sau:
1. `test_canvas_and_narrator_omit_place_names`: Render Canvas + gọi `describePhase` cho mọi pha (`BASELINE` lẫn `SOLUTION`), khẳng định không có bất kỳ chuỗi nào chứa `/Ngọc Hồi|Phan Trọng Tuệ|Văn Điển|QL1A|TL70/i`.
2. `test_abstreet_canvas_renders_radar_and_colorblind_safe_zone`: Kiểm tra `fillText` vẽ nhãn trung lập (`Đường chính`, `Đường nhánh`, `Đường sắt`), nhãn thanh Radar (`1200m` / `Đường ngang` với `maxWidth`), và vùng nguy hiểm có nét gạch chéo (`moveTo`/`lineTo` nhiều đoạn).
3. `test_reduced_motion_disables_strobe_flashing`: Render cùng `world` có `bellFlashing = true` tại `t = 10.0s` và `t = 10.25s` với `reducedMotion: true`; xác nhận chuông không nhấp nháy đổi màu 4Hz.

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts`
Expected: FAIL vì code cũ vẫn vẽ *"NGỌC HỒI (QL1A)"*, *"PHAN TRỌNG TUỆ (TL70)"*, *"ga Văn Điển"* và chưa có `railRadarLayer.ts` / `reducedMotion`.

- [ ] **Step 3: Triển khai `railRadarLayer.ts`, thiết kế lại `sceneLayers.ts`, `canvasRenderer.ts` theo A/B Street ban ngày và cập nhật `phaseNarrator.ts`**

- **`railRadarLayer.ts`:** Thanh Radar sáng nhẹ (`#F8FAFC` nền, viền đáy `#E5E7EB`, cao `26px`) nằm ngay dưới Top HUD của mỗi panel:
  - Thước ngang `1200m` → `1000m` (Cảm biến) → `Chuông 30s` → `0m` (Đường ngang).
  - Chấm/mũi tên tàu đỏ `#D93025` trượt theo `distanceToCrossingM` kèm `T_ETA`; ở panel `BASELINE` ghi gọn `Chưa nối cảm biến dự báo`.
- **`sceneLayers.ts` (Phong cách A/B Street ban ngày):**
  - **Nền đô thị sáng:** Thảm cỏ dịu `#D7E4C8`, vẽ 4 cụm **khối nhà kiến trúc A/B Street** (`#E7E5DF` nền, viền tường `#C7C4BC`, bóng đổ nhẹ lệch góc 45°) ở các góc ngoài hành lang giao thông (tránh vùng chữ & hộp đèn) tạo chiều sâu mô phỏng đô thị ngay lập tức.
  - **Vỉa hè & bó vỉa (`#CBD5E1` / `#94A3B8`):** Ôm dọc 2 bên `Đường chính` (`x ∈ [89.5, 92]` và `[116, 118.5]`) và `Đường nhánh` (`y ∈ [45.8, 48]` và `[62, 64.2]`).
  - **Mặt đường nhựa & vạch sơn A/B Street (`#4B5563`):** Vạch kẻ sang đường zebra trắng sắc nét, vạch tim đôi vàng `#FACC15`, vạch chia làn trắng nét đứt, **mũi tên chỉ hướng làn sơn trắng** (`↓` trên làn ngược chiều, `↰` trên làn rẽ trái, `↑` trên làn đi thẳng), và **cung rẽ trái nét đứt mờ** nối làn rẽ trái sang đường nhánh (đặc trưng thị giác A/B Street).
  - **Đường sắt ban ngày:** Nền đá dăm sáng `#D6D3CD`, tà vẹt gỗ `#78716C`, ray thép `#475569` có cạnh sáng `#E2E8F0`, barie đỏ–trắng, chuông tĩnh nổi bật khi `reducedMotion: true`.
  - **Vùng xả ray (`drawZoneGuides`):** Luôn hiển thị khi cần cảnh báo/xác nhận — khi có xe kẹt vẽ **gạch chéo 45° màu đỏ + viền nét đứt** và nhãn `Còn xe vùng ray / trước rào`; khi đã xả sạch ở `SOLUTION` vẽ viền xanh lục nét đôi và nhãn `Vùng trước rào đã trống`.
  - **Nhãn đường trung lập, sạch sẽ:** `Đường nhánh`, `Đường chính`, `Đường sắt` (không có bất kỳ địa danh cũ nào).
- **`canvasRenderer.ts`:**
  - **Top HUD sáng theo ảnh mẫu:** Nền trắng `#FFFFFF` (cao `36px`, viền đáy `#E5E7EB`), bên trái là pastel pill `HIỆN TRẠNG` (đỏ nhạt `#FEF2F2`/`#B91C1C`) hoặc `GIẢI PHÁP` (xanh nhạt `#ECFDF5`/`#15803D`); bên phải là `T_ETA` và `Chặn thẳng: Xs` dùng `Fira Code` (tất cả đều có `maxWidth`).
  - **Xe phong cách A/B Street:** Hình khối bo góc sắc nét có bóng đổ nhẹ, kính chắn gió tối, **đèn phanh đỏ sáng** ở đuôi xe khi `speedMps < 0.5 && hasStopped`, xe tải `12m` màu cam rực (`#EA580C` / `#FB923C`) kèm đường trỏ gọn từ badge đỏ *"Thùng xe chắn chiều đi thẳng"* khi chắn làn.
  - **Hộp đèn tín hiệu (A/B Street widgetry style):** Card trắng tinh bo góc `8px` viền `#CBD5E1` đổ bóng nhẹ đặt ở góc phải dưới đường chính, mặt đèn tròn tối `#111827` làm đèn Xanh/Vàng/Đỏ nổi bật cực mạnh, đồng hồ LED `08 → 01` / `03 → 01` lớn bằng `Fira Code`.
- **`phaseNarrator.ts`:** Giữ nguyên các từ khóa cốt lõi (`8 giây cuối xanh`, `Đèn vàng`, `Đỏ sớm`, `xả`) nhưng thay toàn bộ *"Ngọc Hồi"*, *"Phan Trọng Tuệ"*, *"ga Văn Điển"* bằng *"đường chính"*, *"đường nhánh"*, *"đường ngang"*.

- [ ] **Step 4: Chạy toàn bộ test suite xác nhận PASS**

Run: `cd demo && npm test && npm run typecheck`
Expected: Tất cả test PASS, typecheck sạch.

- [ ] **Step 5: Commit Task 3**

```bash
cd demo && git add src/ui/railRadarLayer.ts src/ui/sceneLayers.ts src/ui/canvasRenderer.ts src/ui/phaseNarrator.ts tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts && git commit -m "feat(ui): redesign Canvas 2D in A/B Street daylight style with rail radar and neutral labels"
```

---

### Task 4: Deterministic Time Scrubber (`Tua`) & Name-Only Legend Bar

**Files:**
- Create: `demo/src/ui/simulationBridge.ts`
- Create: `demo/src/ui/timelineBar.ts`
- Create: `demo/src/ui/legendBar.ts`
- Test: `demo/tests/simulationBridge.test.ts`

**Interfaces:**
- Consumes: `createComparison`, `stepComparison` from `demo/src/core/comparisonRunner.ts`, `getScenario` from `demo/src/core/scenarios.ts`, `ComparisonState`, `RuntimeParams`, `ScenarioId` from `demo/src/core/types.ts`
- Produces:
  - `demo/src/ui/simulationBridge.ts`:
    - `seekComparisonToTime(scenarioId: ScenarioId, params: RuntimeParams, targetSec: number): ComparisonState`
    - `getPhaseTrackSegments(scenarioId: ScenarioId, params: RuntimeParams): readonly { label: string; startPct: number; widthPct: number; tone: 'neutral' | 'warning' | 'danger' | 'success' }[]`
  - `demo/src/ui/timelineBar.ts`:
    - `TimelineBarHandle` (`element: HTMLElement`, `update(state: ComparisonState): void`)
    - `mountTimelineBar(onSeek: (timeSec: number) => void): TimelineBarHandle`
  - `demo/src/ui/legendBar.ts`:
    - `LEGEND_ITEMS: readonly { id: string; label: string; swatchClass: string }[]` (chỉ 5 tên ngắn: `Xe tải`, `Xe con`, `Xe máy`, `Tàu hỏa`, `Vùng xả ray`)
    - `createLegendBar(): HTMLElement`

- [ ] **Step 1: Viết failing test trong `demo/tests/simulationBridge.test.ts` (Review Focus #3)**

```ts
import { describe, expect, it } from 'vitest';
import { getScenario } from '../src/core/scenarios';
import { getPhaseTrackSegments, seekComparisonToTime } from '../src/ui/simulationBridge';

describe('simulationBridge deterministic scrubber', () => {
  it('test_seek_to_time_is_deterministic_and_clamped', () => {
    const sc = getScenario('peak-standard');
    const params = {
      trainSpeedKmh: sc.trainSpeedKmh,
      clearanceWindowSec: 24,
      recoveryHoldSec: 6,
    };

    expect(seekComparisonToTime('peak-standard', params, -5).solution.timeSec).toBe(0);

    const a = seekComparisonToTime('peak-standard', params, 28);
    const b = seekComparisonToTime('peak-standard', params, 28);
    expect(a.solution.timeSec).toBeCloseTo(28, 1);
    expect(a.solution.signal.leftTurnLamp).toBe('RED_CLEARANCE');
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);

    expect(seekComparisonToTime('peak-standard', params, 999).solution.timeSec).toBeCloseTo(sc.durationSec, 1);
  });

  it('produces phase track segments covering 0..100% of the scenario timeline', () => {
    const sc = getScenario('peak-standard');
    const segs = getPhaseTrackSegments('peak-standard', {
      trainSpeedKmh: sc.trainSpeedKmh,
      clearanceWindowSec: 24,
      recoveryHoldSec: 6,
    });
    const total = segs.reduce((sum, s) => sum + s.widthPct, 0);
    expect(segs.length).toBe(5);
    expect(total).toBeCloseTo(100, 1);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/simulationBridge.test.ts`
Expected: FAIL vì chưa có `src/ui/simulationBridge.ts`.

- [ ] **Step 3: Triển khai `simulationBridge.ts`, `timelineBar.ts`, và `legendBar.ts`**

- **`simulationBridge.ts`:**
  - `seekComparisonToTime`: tạo mới `createComparison(scenarioId, params)`, clamp `targetSec` vào `[0, durationSec]`, chạy bước cố định `0.05s` (bước cuối lấy phần dư) để hai khung Hiện trạng & Giải pháp luôn khớp tuyệt đối ở mọi vị trí tua.
  - `getPhaseTrackSegments`: tính % độ dài 5 phân đoạn màu nền cho thanh tua (*Bình thường* → *8s xanh + 3s vàng* → *Đỏ sớm xả ray* → *Đóng chắn* → *Phục hồi*).
- **`timelineBar.ts`:**
  - Chỉ hiển thị **01 thanh tua thời gian (`<input type="range" min="0" max="durationSec" step="0.5" aria-label="Tua thời gian mô phỏng">`)** đặt trên nền dải phân pha mảnh + hiển thị `MM:SS / MM:SS` (`Fira Code tabular-nums`).
  - **Không tạo bất kỳ nút nhảy mốc nào.**
- **`legendBar.ts`:**
  - Dải pill gọn màu trắng/nhạt trên nền sáng, **chỉ gồm mẫu hình nhỏ + tên ngắn (không chú thích)**: `Xe tải`, `Xe con`, `Xe máy`, `Tàu hỏa`, `Vùng xả ray`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo && npx vitest run tests/simulationBridge.test.ts && npm run typecheck`
Expected: PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 4**

```bash
cd demo && git add src/ui/simulationBridge.ts src/ui/timelineBar.ts src/ui/legendBar.ts tests/simulationBridge.test.ts && git commit -m "feat(ui): add deterministic time scrubber and name-only legend bar"
```

---

### Task 5: Light-Mode Card Shell, Minimal Settings (`Bắt đầu`, `Dừng`, `Set tốc độ`) & Pastel KPI Cards

**Files:**
- Modify: `demo/src/ui/controls.ts`
- Modify: `demo/src/styles/main.css`
- Create: `demo/tests/controls.test.ts`

**Interfaces:**
- Consumes:
  - `describePhase` from `demo/src/ui/phaseNarrator.ts`
  - `createSvgIcon` from `demo/src/ui/icons.ts`
  - `mountTimelineBar` from `demo/src/ui/timelineBar.ts`
  - `createLegendBar` from `demo/src/ui/legendBar.ts`
  - `ComparisonState` from `demo/src/core/types.ts`
- Produces in `demo/src/ui/controls.ts`:
  - `ViewMode = 'split' | 'solution' | 'baseline'`
  - `UiSnapshot` (`viewMode`, `playing`, `speedMultiplier: 0.5 | 1 | 2`, `reducedMotion: boolean`)
  - `AppCallbacks` (`onSelectViewMode`, `onStart`, `onStop`, `onSetSpeed`, `onSeek`)
  - `mountAppShell(root: HTMLElement, callbacks: AppCallbacks): AppShellHandle`

- [ ] **Step 1: Viết failing test trong `demo/tests/controls.test.ts` (Review Focus #1 & #4)**

```ts
import { describe, expect, it, vi } from 'vitest';
import { createComparison } from '../src/core/comparisonRunner';
import { mountAppShell, type AppCallbacks, type UiSnapshot } from '../src/ui/controls';

function makeCallbacks(): AppCallbacks {
  return {
    onSelectViewMode: vi.fn(),
    onStart: vi.fn(),
    onStop: vi.fn(),
    onSetSpeed: vi.fn(),
    onSeek: vi.fn(),
  };
}

const baseUi: UiSnapshot = {
  viewMode: 'split',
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

    // Must NOT contain recording, screenshot, presentation, 4-scenario selector, jump buttons, or old place names
    const fullText = root.textContent ?? '';
    expect(fullText).not.toMatch(/Ghi Video|Chụp Slide|Quay Video|Ngọc Hồi|Phan Trọng Tuệ|Văn Điển/i);
    expect(root.querySelector('.scenario-bar')).toBeNull();
    expect(root.querySelectorAll('input[type="range"]').length).toBe(1); // Only the time scrubber

    // Legend items contain short names only (no long descriptions)
    const legendLabels = Array.from(root.querySelectorAll('.legend-item')).map((el) => el.textContent?.trim());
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
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/controls.test.ts`
Expected: FAIL vì `controls.ts` hiện vẫn đang có nút ghi video, chụp slide, 4 kịch bản, 3 slider và địa danh Văn Điển.

- [ ] **Step 3: Viết lại `demo/src/ui/controls.ts` và `demo/src/styles/main.css` theo Light Mode ảnh mẫu**

- **Bố cục sạch trên nền `#FAF9F6` (tối đa 4 khối gọn gàng, mọi nút đúng phạm vi):**
  1. **Skip Link + Header trắng gọn (`<header class="app-header">`):**
     - Trái: Pastel pill `MÔ PHỎNG` (giống pill `PDF`/`MOCK` trong ảnh mẫu) + tiêu đề `Đèn Xả Ray` + dòng phụ 1 câu gọn (*Dự báo giờ tàu tới → 8s cuối xanh + 3s vàng → Đỏ sớm xả dòng xe cũ qua đường ray*).
     - Phải: Cụm 3 nút pill chuyển góc nhìn (`Song song` | `Giải pháp` | `Hiện trạng`, `data-view`, `aria-pressed`, nút đang chọn nền đỏ `#D93025` chữ trắng).
  2. **Card Sân khấu Mô phỏng (`<main id="sim-stage">`, card trắng bo `16px`, viền đỉnh đỏ `#D93025` nổi bật):**
     - `<canvas class="sim-canvas" role="img" aria-label="Mô phỏng giao cắt đường sắt song song Hiện trạng và Giải pháp">`.
     - Ngay dưới Canvas (bên trong cùng card): **Thanh tua thời gian** (`mountTimelineBar`) + **Dải Legend chỉ tên** (`createLegendBar`: `Xe tải`, `Xe con`, `Xe máy`, `Tàu hỏa`, `Vùng xả ray`).
  3. **Card Cài đặt mô phỏng (`<section class="settings-card" aria-label="Cài đặt mô phỏng">`):**
     - Gọn đúng 1 hàng ngang (tự xuống dòng trên mobile), chứa **chỉ đúng 3 nhóm**:
       - Nút chính đỏ `#D93025`: **`Bắt đầu mô phỏng`** (`data-action="start"`, icon `play`, disable nhẹ khi đang chạy).
       - Nút phụ trắng viền xám: **`Dừng mô phỏng`** (`data-action="stop"`, icon `stop`, disable khi đang dừng).
       - Cụm **`Tốc độ`**: 3 nút pill `0.5x` | `1x` | `2x` (`data-speed`, `aria-pressed`, nút đang chọn đỏ `#D93025` chữ trắng giống nút số `1` trong ảnh mẫu).
  4. **Khối Trạng thái & 4 Card KPI trắng (lưới chuẩn kiểu card trong ảnh tham chiếu):**
     - Thanh 5 bước pha gọn + phụ đề live `role="status" aria-live="polite" aria-atomic="true"` (chỉ cập nhật khi `badge + headline` đổi).
     - **4 Card KPI trắng bo `16px` viền `#E5E7EB`**, mỗi card có **Pastel Pill phân loại + đơn vị góc phải** (y hệt cấu trúc card trong ảnh mẫu!), số đối chiếu `Fira Code tabular-nums` (`Trước → Sau`), và thanh so sánh ngang mảnh đỏ/xanh lá:
       1. Pill cam `VÙNG RAY`: Xe còn vùng ray / trước rào lúc hạ chắn (`X → 0 xe`).
       2. Pill đỏ `CẢN TRỞ`: Thời gian chiều đi thẳng bị chắn (`Xs → 0s`).
       3. Pill xanh dương `LƯU THÔNG`: Số xe đi thẳng phải dừng (`X → 0 xe`).
       4. Pill xanh lá `AN TOÀN`: Chờ TB làn rẽ trái & xác minh `8s xanh + 3s vàng` (dùng SVG `shieldCheck`, bỏ ký tự `✓`).
- **`demo/src/styles/main.css`:**
  - `@import './tokens.css';`, không có mã hex cứng.
  - Hover mượt `180ms` (nút đỏ sang `#B91C1C`, card trắng nâng bóng nhẹ + hiện viền trên đỏ giống card giữa trong ảnh mẫu), `:focus-visible` rõ nét (`outline: 2px solid #111827; outline-offset: 2px`), `cursor: pointer`, `@media (prefers-reduced-motion: reduce)`, responsive sạch ở `1440px`, `1024px`, `768px`, `375px`.

- [ ] **Step 4: Chạy test xác nhận PASS**

Run: `cd demo && npx vitest run tests/controls.test.ts`
Expected: Tất cả test PASS. *(Cập nhật tạm chữ ký `bootstrapApp` trong `main.ts` nếu cần trước khi hoàn thiện ở Task 6.)*

- [ ] **Step 5: Commit Task 5**

```bash
cd demo && git add src/ui/controls.ts src/styles/main.css tests/controls.test.ts && git commit -m "feat(ui): rebuild minimal light-mode card UI with start/stop/speed settings and pastel KPIs"
```

---

### Task 6: App Lifecycle (`main.ts` — Dirty Rendering, Scrubbing, Visibility Pause, Reduced Motion) & Full QA

**Files:**
- Modify: `demo/src/main.ts`
- Create: `demo/tests/mainApp.test.ts`
- Modify: `demo/README.md`

**Interfaces:**
- Consumes:
  - `createComparison`, `stepComparison` from `demo/src/core/comparisonRunner.ts`
  - `seekComparisonToTime` from `demo/src/ui/simulationBridge.ts`
  - `mountAppShell`, `UiSnapshot`, `ViewMode` from `demo/src/ui/controls.ts`
  - `renderWorldCanvas` from `demo/src/ui/canvasRenderer.ts`
  - `THEME_TOKENS` from `demo/src/ui/themeTokens.ts`
- Produces in `demo/src/main.ts`:
  - `bootstrapApp(root: HTMLElement): () => void`

- [ ] **Step 1: Viết failing test trong `demo/tests/mainApp.test.ts` (Review Focus #3, #4, #5)**

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bootstrapApp } from '../src/main';

describe('main app lifecycle, scrubber, and reduced motion', () => {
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
    const root = document.createElement('div');
    const cleanup = bootstrapApp(root);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]');
    expect(stopBtn?.disabled).toBe(true);
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    cleanup();
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/mainApp.test.ts`
Expected: FAIL vì `main.ts` vẫn giữ cấu trúc cũ (`onTogglePlay`, `recorder`, không có `visibilitychange` / `reducedMotion` / `onSeek`).

- [ ] **Step 3: Viết lại `demo/src/main.ts` và cập nhật `demo/README.md`**

- **`main.ts`:**
  - Chạy cố định kịch bản `'peak-standard'` (không nhận chọn 4 kịch bản, không import `recorder.ts`, không vẽ caption 16:9 trùng lặp).
  - Nếu `prefers-reduced-motion: reduce` đang bật → khởi tạo bằng `seekComparisonToTime('peak-standard', params, 24)` ở trạng thái `playing: false` (người dùng chủ động bấm *Bắt đầu mô phỏng*). Nếu không bật reduced-motion → khởi tạo ở `t = 0` và `playing: true`.
  - `onStart`: nếu `state.solution.timeSec >= state.scenario.durationSec - 0.1`, reset về `createComparison('peak-standard')`; bật `playing = true`, đánh dấu `dirty = true`.
  - `onStop`: đặt `playing = false`, đánh dấu `dirty = true`.
  - `onSetSpeed`: cập nhật `speedMultiplier` (`0.5 | 1 | 2`), đánh dấu `dirty = true`.
  - `onSeek(targetSec)`: đặt `state = seekComparisonToTime('peak-standard', state.params, targetSec)`, nếu `targetSec >= durationSec` thì `playing = false`, đánh dấu `dirty = true`.
  - Cờ `dirty` + `ResizeObserver` + tự dừng khi `document.hidden` + phím tắt `Space` (bỏ qua nếu focus đang nằm trong `<input>`).
  - Khi vẽ Split-View trên Canvas, dùng đường chia mảnh màu `#E5E7EB` hài hòa với Light Mode.
- **`demo/README.md`:** Cập nhật ngắn gọn mô tả giao diện Light Mode A/B Street và các nút Setting hiện có.

- [ ] **Step 4: Chạy toàn bộ test suite, coverage, typecheck và production build**

Run: `cd demo && npm run test:coverage && npm run typecheck && npm run build`
Expected: 100% test PASS (cả 26 test lõi + toàn bộ test UI mới), coverage `src/core/` ≥ 80%, `tsc --noEmit` exit 0, `demo/dist/` build sạch.

- [ ] **Step 5: Kiểm tra trực quan trên trình duyệt (Visual Pre-Delivery Check)**

Chạy `cd demo && npm run dev` và xác nhận trực quan trên trình duyệt:
- [ ] Phông nền sáng `#FAF9F6`, card trắng `#FFFFFF` viền `#E5E7EB`, nút **Bắt đầu mô phỏng** & pill active màu đỏ `#D93025` giống tinh thần ảnh mẫu.
- [ ] Bản đồ mô phỏng phong cách **A/B Street ban ngày** (cỏ dịu, khối nhà, vỉa hè, vạch zebra, nhựa đường xám, mũi tên làn, xe sáng nét có đèn phanh đỏ, Radar thượng lưu).
- [ ] Không còn bất kỳ nút ghi hình/chụp ảnh/quay video, không có thanh 4 kịch bản, không có nút nhảy mốc (chỉ có thanh tua), Legend chỉ có 5 tên ngắn, không còn chữ *Ngọc Hồi / Phan Trọng Tuệ / Văn Điển*.
- [ ] Kiểm tra không vỡ layout ở `1440×900`, `1024×768`, `768×1024`, `375×812`.

- [ ] **Step 6: Commit Task 6**

```bash
cd demo && git add src/main.ts tests/mainApp.test.ts README.md && git commit -m "feat(ui): wire minimal light-mode app lifecycle with scrubbing and dirty rendering"
```
