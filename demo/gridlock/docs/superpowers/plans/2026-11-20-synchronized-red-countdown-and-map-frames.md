# Synchronized Green-Tail (3s → 8s Cross Red) Countdown & Rounded Red Map Frames Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cập nhật bản demo `demo/gridlock/` để thực thi bất biến chuyển pha **`8s xanh đếm ngược → 3s vàng → 2s toàn đỏ`** trong đó đèn đỏ của đường cắt chỉ bắt đầu đếm ngược từ **`8s` (`08 → 01`)** đúng khoảnh khắc đèn xanh bước vào **`3s` cuối (`03 → 01`)**, đồng thời đóng khung phân cách từng bản đồ demo bằng **viền đỏ `#D93025` bo góc** và bo góc đồng bộ các viền khung liên quan.

**Architecture:** Giữ nguyên kiến trúc 2 tầng thuần hàm/bất biến của `demo/gridlock/`: (1) Tầng lõi (`src/core/`) mở rộng `SignalConfig`, `IntersectionSignalState`, `signalController.ts` và `metrics.ts` để quản lý trạng thái `ALL_RED` (`2s`) cùng hai trường đếm ngược đèn đỏ tường minh (`mainRedCountdownSec`, `crossRedCountdownSec`) áp dụng đối xứng cho cả 2 nút A–B, 2 chiều Trục ↔ Cắt và cả 2 chế độ `BASELINE`/`SOLUTION`; (2) Tầng hiển thị (`src/ui/`, `src/styles/`) tách widget đèn thành 2 ô LED bo góc độc lập trong `canvasRenderer.ts` và đóng khung từng map panel bằng `roundRect` + `clip` + viền đỏ `#D93025` `2px` ngay trong `compositeRenderer.ts` (Phương án A, giữ nguyên 1 `<canvas>`).

**Tech Stack:** TypeScript 5 (`strict`, `noUncheckedIndexedAccess`), Vite 6 (`base: './'`), HTML5 Canvas 2D, CSS Custom Properties Light Mode, Vitest 3 (`jsdom`, `@vitest/coverage-v8`).

**Spec:** [`docs/superpowers/specs/2026-11-20-synchronized-red-countdown-and-map-frames-design.md`](../specs/2026-11-20-synchronized-red-countdown-and-map-frames-design.md)

---

## Global Constraints

- **Bất biến chuyển pha & mốc kích hoạt đỏ đường cắt (Cách 1):**
  - `greenCountdownSec = 8`, `yellowSec = 3`, `allRedSec = 2`, `redPreGreenCountdownSec = 8` (suy ra mốc xanh kích hoạt đỏ đường cắt là `8 - 3 - 2 = 3s` cuối của pha xanh).
  - Trong `5s` đầu của `GREEN_COUNTDOWN` (`08 → 04`), đèn đỏ đường cắt hiển thị `ĐỎ` (giá trị đếm ngược là `null`).
  - Đúng khi pha xanh chạm `3s` cuối (`phaseRemainingSec <= 3.0 + 1e-4`), đèn đỏ đường cắt bắt đầu đếm từ `08 → 06` (`3s` xanh cuối), tiếp tục `05 → 03` (`3s` vàng), rồi `02 → 01` (`2s` toàn đỏ khi cả hai hướng đều `RED`) trước khi chuyển `GREEN_FREE`.
  - Áp dụng đồng nhất cho cả **Nút A & Nút B**, cả **2 chiều (`MAIN → CROSS` và `CROSS → MAIN`)**, và cả **2 chế độ (`BASELINE` & `SOLUTION`, bao gồm fail-safe khi `cameraOnline = false`)**.
- **An toàn làm tròn số thực LED:** Mọi chuyển đổi giây còn lại sang 2 chữ số LED dùng `Math.max(1, Math.ceil(sec - 1e-6))` và kẹp giá trị đếm ngược đỏ trong `[0, redPreGreenCountdownSec]` để không bao giờ nhấp nháy số `09`.
- **Khung viền đỏ bo góc từng map (Phương án A):** Giữ nguyên 1 `<canvas>` trong `compositeRenderer.ts`; nền canvas `#FFFFFF`, `PANEL_PAD_PX = 10`, `PANEL_GAP_PX = 12`, `PANEL_RADIUS_PX = 14`, `PANEL_BORDER_WIDTH_PX = 2`, màu viền `THEME_TOKENS.primaryRed` (`#D93025`); áp dụng cho mọi chế độ xem (`split` ngang `>= 960px`, `split` dọc `< 960px`, `solution`, `baseline`); bo góc các khung vẽ nội bộ trên canvas và bỏ viền đỏ phẳng trên đỉnh `.stage-card`.
- **Không hồi quy giao diện & nội dung:** Không thêm địa danh cụ thể (Chùa Bộc, Tây Sơn, Ngã Tư Sở, Trường Chinh, Hàng Xanh, Hà Nội, TP.HCM, Ngọc Hồi, Văn Điển); giữ nguyên bộ điều khiển tối giản (`Bắt đầu mô phỏng`, `Dừng mô phỏng`, `0.5x | 1x | 2x`) và đúng 5 nhãn legend; `BASELINE` vẫn khóa nút A (`gridlockSec > 8s`), `SOLUTION` giữ `gridlockSec === 0` và `0` va chạm chéo; tương phản WCAG 2.2 AA ≥ `4.5:1`; tôn trọng `prefers-reduced-motion`; mọi file nguồn `< 400` dòng; coverage `src/core/` ≥ `80%`.

---

## Review Focus

1. **Sai số dấu phẩy động ở mốc `3.0s` xanh tại tần số `60Hz` (`dt = 1/60`) không được gây số `09` hay bật sớm ở `04`:** Ở đúng bước mà đồng hồ xanh chuyển từ `04` sang `03`, đồng hồ đỏ đường cắt phải chuyển từ `null` sang `08` (không bao giờ `09`, không bật ở `04`). *(Pin test: Task 1 — `test_red_countdown_starts_at_exact_last_3s_of_green_without_fp_glitch_09_at_60hz`)*
2. **Áp lực PWBP tụt xuống giữa `GREEN_COUNTDOWN`, `YELLOW` hoặc `ALL_RED` không được hủy hay nhảy lùi đồng hồ đỏ đường cắt:** Chuỗi `8s xanh → 3s vàng → 2s toàn đỏ` và chuỗi đỏ `08 → 01` luôn đơn điệu cho tới khi hướng cắt sang `GREEN_FREE`. *(Pin test: Task 1 — `test_pressure_drop_mid_countdown_keeps_monotonic_red_8_to_1_and_all_red_2s`)*
3. **Tính đối xứng hai chiều (`CROSS → MAIN`) & an toàn vật lý trong `2s` toàn đỏ:** Khi hướng cắt kết thúc xanh, `mainRedCountdownSec` phải đếm `08 → 01` bắt đầu đúng lúc `CROSS` chạm `3s` cuối xanh; trong `2s` `ALL_RED`, mọi xe chưa qua vạch ở cả hai hướng đều dừng lại và toàn kịch bản `105s` có `0` va chạm chéo. *(Pin tests: Task 1 — `test_cross_to_main_transition_mirrors_3s_to_8s_red_countdown`, Task 2 — `test_both_axes_stop_behind_stop_lines_during_2s_all_red_with_zero_cross_collisions`)*
4. **Viền đỏ bo góc tách bạch từng map trong đủ 4 bố cục (`split` ngang, `split` dọc `< 960px`, `solution`, `baseline`) không bị cắt nét hay còn vạch xám chia đôi:** Mỗi map phải được clip theo `roundRect(14)` và vẽ viền `#D93025` (`lineWidth = 2`, thụt vào `1px`), hai map ở chế độ `split` cách nhau đúng `12px`. *(Pin test: Task 4 — `test_composite_renderer_frames_each_map_with_rounded_red_border_in_all_modes`)*
5. **Fail-safe mất camera & chống đói pha vẫn giữ đủ `8s + 3s + 2s` và mốc `3s → 8s`:** Khi `cameraOnline = false`, bộ điều khiển lùi về chu kỳ cố định vẫn chạy đúng `8s xanh (3s cuối kích đỏ 8s) + 3s vàng + 2s toàn đỏ`; khi tắc hạ lưu kéo dài vượt `maxCrossGreenSec` (`42s`), hướng `MAIN` vẫn mở xanh sau `42s + 2s = 44s` chứ không treo đỏ vĩnh viễn. *(Pin test: Task 1 — `test_camera_outage_falls_back_with_8s_3s_2s_and_red_countdown`)*

---

## File Structure

| Đường dẫn | Hành động | Trách nhiệm đơn lẻ |
|---|---|---|
| `demo/gridlock/src/core/types.ts` | Modify | Bổ sung `SignalAxis`, hằng số `MANDATORY_ALL_RED_SEC = 2`, `RED_PRE_GREEN_COUNTDOWN_SEC = 8`, `GREEN_TAIL_RED_TRIGGER_SEC = 3`, mở rộng `SignalConfig`, `IntersectionSignalState`, `WorldMetrics`. |
| `demo/gridlock/src/core/signalController.ts` | Modify | Thêm pha `ALL_RED` (`2s`) và hàm tính đếm ngược đèn đỏ đường cắt (`8s` kích hoạt tại `3s` cuối xanh) đối xứng 2 chiều cho Nút A & Nút B, giữ fail-safe & chống đói pha. |
| `demo/gridlock/src/core/metrics.ts` | Modify | Ghi nhận `minAllRedObservedSec` và chỉ đếm xe kẹt lòng nút A sau khi pha `ALL_RED` kết thúc hoặc khi hướng cắt đã mở xanh. |
| `demo/gridlock/src/ui/canvasRenderer.ts` | Modify | Xuất hàm `formatCountdownDigits` an toàn số thực và nâng cấp `drawSignalWidget` thành 2 ô LED bo góc độc lập (`TRỤC` \| `CẮT NGANG`) cho cả Nút A & Nút B. |
| `demo/gridlock/src/ui/phaseNarrator.ts` | Modify | Cập nhật lời dẫn 5 bước thể hiện mốc `3s` cuối xanh kích đỏ đường cắt `8s` và pha `2s` toàn đỏ giải tỏa lòng nút A (trung lập, không địa danh). |
| `demo/gridlock/src/ui/kpiCards.ts` | Modify | Cập nhật thẻ KPI 4 kiểm định đủ cả 3 bất biến (`>= 7.9s` xanh, `>= 2.9s` vàng, `>= 1.9s` toàn đỏ → `'Đạt chuẩn 8-3-2'`). |
| `demo/gridlock/src/ui/controls.ts` | Modify | Cập nhật phụ đề ngắn ở header và nhãn bước 3–4 của thanh tiến trình cho khớp `8s xanh • 3s vàng • 2s đỏ`. |
| `demo/gridlock/src/ui/simulationBridge.ts` | Modify | Cập nhật nhãn phân đoạn pha thứ 3 trên thanh tua thành `'8s xanh + 3s vàng + 2s toàn đỏ'`. |
| `demo/gridlock/src/ui/compositeRenderer.ts` | Modify | Đóng khung từng panel map bằng `renderFramedMapPanel` (`roundRect` + `clip` + viền đỏ `#D93025` `2px` bo `14px`, đệm `10px`, rãnh `12px`), bỏ đường kẻ xám chia đôi. |
| `demo/gridlock/src/ui/sceneLayers.ts`, `occupancyStripLayer.ts`, `roadMapLayer.ts` | Modify | Bo góc các viền khung nội bộ trên canvas (`drawBoxAStatusOverlay`, `drawKeepClearBoxA`, các thanh ô lưới 10m). |
| `demo/gridlock/src/styles/main.css`, `telemetry.css` | Modify | Bỏ đường viền đỏ phẳng trên đỉnh `.stage-card` để tránh chồng viền với khung đỏ từng map; thêm `overflow: hidden` cho `.kpi-card`. |
| `demo/gridlock/tests/compositeRenderer.test.ts` | Create | Bộ test kiểm chứng khung viền đỏ bo góc và rãnh phân cách trên đủ 4 bố cục (`split` ngang, `split` dọc, `solution`, `baseline`). |
| `demo/gridlock/tests/signalController.test.ts`, `simulationEngine.test.ts`, `comparisonRunner.test.ts`, `canvasRenderer.test.ts`, `phaseNarrator.test.ts`, `controls.test.ts` | Modify | Cập nhật và bổ sung đầy đủ test TDD cho toàn bộ Review Focus #1–#5. |
| `demo/gridlock/README.md` | Modify | Cập nhật mô tả ngắn về bất biến `8s xanh (3s cuối kích đỏ 8s) + 3s vàng + 2s toàn đỏ` và khung map viền đỏ bo góc. |

---

### Task 1: Core Signal Types & Synchronized `3s → 8s` Red Countdown + `2s` All-Red Controller

**Files:**
- Modify: `demo/gridlock/src/core/types.ts:19-140`
- Modify: `demo/gridlock/src/core/signalController.ts:1-241`
- Modify: `demo/gridlock/tests/signalController.test.ts:1-108`

**Interfaces:**
- Consumes: `DEFAULT_OCCUPANCY_CONFIG` from `demo/gridlock/src/core/occupancySensor.ts`
- Produces:
  - In `demo/gridlock/src/core/types.ts`:
    - `export type SignalAxis = 'MAIN' | 'CROSS'`
    - `export const MANDATORY_ALL_RED_SEC = 2`
    - `export const RED_PRE_GREEN_COUNTDOWN_SEC = 8`
    - `export const GREEN_TAIL_RED_TRIGGER_SEC = 3`
    - `SignalConfig`: adds `readonly allRedSec: number`, `readonly redPreGreenCountdownSec: number`
    - `IntersectionSignalState`: adds `readonly allRedNextAxis: SignalAxis | null`, `readonly mainRedCountdownSec: number | null`, `readonly crossRedCountdownSec: number | null`, `readonly completedAllRedSec: number | null`
    - `WorldMetrics`: adds `readonly minAllRedObservedSec: number | null`
  - In `demo/gridlock/src/core/signalController.ts`:
    - `DEFAULT_SIGNAL_CONFIG` (`allRedSec: 2`, `redPreGreenCountdownSec: 8`)
    - `createInitialCorridorSignal(config?: Partial<SignalConfig>): CorridorSignalState`
    - `stepCorridorSignal(signal: CorridorSignalState, occupancy: OccupancyReading, dt: number, config?: SignalConfig, mode?: ControlMode, occupancyConfig?: OccupancyConfig): CorridorSignalState`

- [ ] **Step 1: Viết các failing test cho đồng bộ `3s xanh → 8s đỏ`, `2s` toàn đỏ và Review Focus #1, #2, #3 (controller), #5 trong `demo/gridlock/tests/signalController.test.ts`**

Cập nhật test `transitions A_MAIN...` và `anti-starvation` (`445` bước thay vì `425` bước vì `42s + 2s all-red = 44s`), đồng thời thêm 4 test mới trong `demo/gridlock/tests/signalController.test.ts`:

```ts
it('transitions A_MAIN through 8s green (last 3s triggers cross red 8->6) -> 3s yellow (5->3) -> 2s all-red (2->1) -> cross GREEN_FREE', () => {
  let sig = createInitialCorridorSignal();
  for (let i = 0; i < 130; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  sig = stepCorridorSignal(sig, makeReading(0.42), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
  expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(8, 1);
  expect(sig.nodeA.crossRedCountdownSec).toBeNull();

  // First 4.9s of green countdown (remaining 3.1s -> display 04): cross red stays uncounted
  for (let i = 0; i < 49; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
  expect(sig.nodeA.crossRedCountdownSec).toBeNull();

  // Exact 5.0s elapsed (remaining 3.0s -> display 03): cross red starts at 8.0s
  sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
  expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(3.0, 2);
  expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(8.0, 2);

  // Remaining 3.0s of green -> enters YELLOW (3.0s) with cross red at 5.0s
  for (let i = 0; i < 30; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  expect(sig.nodeA.mainLamp).toBe('YELLOW');
  expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(3.0, 2);
  expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(5.0, 2);
  expect(sig.nodeA.completedGreenCountdownSec).toBeGreaterThanOrEqual(7.9);

  // 3.0s YELLOW -> enters 2.0s ALL_RED (both RED, allRedNextAxis = 'CROSS', cross red = 2.0s)
  for (let i = 0; i < 30; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  expect(sig.nodeA.mainLamp).toBe('RED');
  expect(sig.nodeA.crossLamp).toBe('RED');
  expect(sig.nodeA.allRedNextAxis).toBe('CROSS');
  expect(sig.nodeA.crossRedCountdownSec).toBeCloseTo(2.0, 2);
  expect(sig.nodeA.mainRedCountdownSec).toBeNull();
  expect(sig.nodeA.completedYellowSec).toBeGreaterThanOrEqual(2.9);

  // 2.0s ALL_RED -> CROSS opens GREEN_FREE, countdowns cleared
  for (let i = 0; i < 20; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  expect(sig.nodeA.mainLamp).toBe('RED');
  expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
  expect(sig.nodeA.allRedNextAxis).toBeNull();
  expect(sig.nodeA.crossRedCountdownSec).toBeNull();
  expect(sig.nodeA.completedAllRedSec).toBeGreaterThanOrEqual(1.9);
});

// Review Focus #1
it('test_red_countdown_starts_at_exact_last_3s_of_green_without_fp_glitch_09_at_60hz', () => {
  const dt = 1 / 60;
  let sig = createInitialCorridorSignal();
  for (let i = 0; i < 13 * 60; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.1), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  sig = stepCorridorSignal(sig, makeReading(0.45), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

  const seenRedDigits: number[] = [];
  let activatedGreenDigit: number | null = null;
  for (let i = 0; i < 14 * 60; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.45), dt, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    const red = sig.nodeA.crossRedCountdownSec;
    if (red !== null) {
      const digit = Math.max(1, Math.ceil(red - 1e-6));
      if (activatedGreenDigit === null && sig.nodeA.mainLamp === 'GREEN_COUNTDOWN') {
        activatedGreenDigit = Math.max(1, Math.ceil(sig.nodeA.phaseRemainingSec - 1e-6));
      }
      if (seenRedDigits[seenRedDigits.length - 1] !== digit) {
        seenRedDigits.push(digit);
      }
    }
    if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
  }

  expect(activatedGreenDigit).toBe(3);
  expect(seenRedDigits).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
});

// Review Focus #2
it('test_pressure_drop_mid_countdown_keeps_monotonic_red_8_to_1_and_all_red_2s', () => {
  let sig = createInitialCorridorSignal();
  for (let i = 0; i < 130; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');

  let prevRed = Number.POSITIVE_INFINITY;
  let sawAllRed = false;
  for (let i = 0; i < 135; i += 1) {
    // Drop pressure to 0.05 right after starting countdown
    sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    if (sig.nodeA.crossRedCountdownSec !== null) {
      expect(sig.nodeA.crossRedCountdownSec).toBeLessThanOrEqual(prevRed + 1e-6);
      prevRed = sig.nodeA.crossRedCountdownSec;
    }
    if (sig.nodeA.allRedNextAxis === 'CROSS') sawAllRed = true;
    if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
  }
  expect(sawAllRed).toBe(true);
  expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
  expect(sig.nodeA.completedAllRedSec).toBeGreaterThanOrEqual(1.9);
});

// Review Focus #3 (controller symmetry)
it('test_cross_to_main_transition_mirrors_3s_to_8s_red_countdown', () => {
  let sig = createInitialCorridorSignal();
  // Advance to CROSS GREEN_FREE on nodeA
  for (let i = 0; i < 300; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.5), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
  }
  expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');

  // Drop pressure below releasePressure (0.20) to trigger CROSS -> MAIN
  let mainRedAtGreen3: number | null = null;
  let sawAllRedToMain = false;
  for (let i = 0; i < 300; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    if (
      sig.nodeA.crossLamp === 'GREEN_COUNTDOWN' &&
      sig.nodeA.phaseRemainingSec <= 3.05 &&
      mainRedAtGreen3 === null
    ) {
      mainRedAtGreen3 = sig.nodeA.mainRedCountdownSec;
    }
    if (sig.nodeA.allRedNextAxis === 'MAIN') {
      sawAllRedToMain = true;
      expect(sig.nodeA.mainLamp).toBe('RED');
      expect(sig.nodeA.crossLamp).toBe('RED');
    }
    if (sig.nodeA.mainLamp === 'GREEN_FREE') break;
  }
  expect(mainRedAtGreen3).toBeCloseTo(8.0, 1);
  expect(sawAllRedToMain).toBe(true);
  expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');
});

// Review Focus #5
it('test_camera_outage_falls_back_with_8s_3s_2s_and_red_countdown', () => {
  let sig = createInitialCorridorSignal();
  for (let i = 0; i < 140; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
  }
  expect(sig.nodeA.failsafeFallbackActive).toBe(true);
  expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');

  // Step through fixed-cycle cutoff (34s) + 8s green + 3s yellow + 2s all-red -> 47s
  let sawRed8 = false;
  let sawAllRed = false;
  for (let i = 0; i < 340; i += 1) {
    sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    if (sig.nodeA.crossRedCountdownSec !== null && Math.ceil(sig.nodeA.crossRedCountdownSec - 1e-6) === 8) {
      sawRed8 = true;
    }
    if (sig.nodeA.allRedNextAxis === 'CROSS') sawAllRed = true;
    if (sig.nodeA.crossLamp === 'GREEN_FREE') break;
  }
  expect(sawRed8).toBe(true);
  expect(sawAllRed).toBe(true);
  expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/signalController.test.ts`
Expected: FAIL do chưa có `allRedSec`, `allRedNextAxis`, `crossRedCountdownSec`, `mainRedCountdownSec`, `completedAllRedSec`.

- [ ] **Step 3: Cập nhật `demo/gridlock/src/core/types.ts` và `demo/gridlock/src/core/signalController.ts`**

1. Trong `demo/gridlock/src/core/types.ts`:
   - Thêm `SignalAxis = 'MAIN' | 'CROSS'`, `MANDATORY_ALL_RED_SEC = 2`, `RED_PRE_GREEN_COUNTDOWN_SEC = 8`, `GREEN_TAIL_RED_TRIGGER_SEC = 3`.
   - Thêm `allRedSec: number` và `redPreGreenCountdownSec: number` vào `SignalConfig`.
   - Thêm `allRedNextAxis: SignalAxis | null`, `mainRedCountdownSec: number | null`, `crossRedCountdownSec: number | null`, `completedAllRedSec: number | null` vào `IntersectionSignalState`.
   - Thêm `minAllRedObservedSec: number | null` vào `WorldMetrics`.
2. Trong `demo/gridlock/src/core/signalController.ts`:
   - Cập nhật `DEFAULT_SIGNAL_CONFIG` (`allRedSec: 2`, `redPreGreenCountdownSec: 8`) và `makeNodeState` (khởi tạo 4 trường mới về `null`).
   - Thêm helper thuần `computeOppositeRedCountdown(activeLamp: PhaseLampState, phaseRemainingSec: number, config: SignalConfig): number | null`:
     - `triggerSec = config.redPreGreenCountdownSec - config.yellowSec - config.allRedSec` (`3`).
     - Nếu `activeLamp === 'GREEN_COUNTDOWN'`: chỉ trả `Math.min(config.redPreGreenCountdownSec, phaseRemainingSec + config.yellowSec + config.allRedSec)` khi `phaseRemainingSec <= triggerSec + 1e-4`, ngược lại trả `null`.
     - Nếu `activeLamp === 'YELLOW'`: trả `Math.min(config.redPreGreenCountdownSec, phaseRemainingSec + config.allRedSec)`.
     - Các trạng thái khác trả `null`.
   - Trong `stepSingleNode`:
     - Xử lý nhánh `state.allRedNextAxis !== null` **đầu tiên**: trừ `dt`, khi `nextRemaining <= EPS` thì chuyển `makeNodeState(state.allRedNextAxis === 'MAIN', { completedGreenCountdownSec, completedYellowSec, completedAllRedSec: config.allRedSec + Math.max(0, -nextRemaining), ... })`; nếu chưa hết thì giữ `mainLamp: 'RED'`, `crossLamp: 'RED'` và cập nhật đúng `mainRedCountdownSec` hoặc `crossRedCountdownSec = nextRemaining`.
     - Khi `GREEN_FREE → GREEN_COUNTDOWN`, `GREEN_COUNTDOWN` đếm giảm, `GREEN_COUNTDOWN → YELLOW` và `YELLOW` đếm giảm: luôn gán đồng bộ `mainRedCountdownSec` / `crossRedCountdownSec` từ `computeOppositeRedCountdown(...)`.
     - Khi `YELLOW` chạm `<= EPS`: nếu `config.allRedSec > EPS` thì chuyển vào `ALL_RED` với `allRedNextAxis = activeAxis === 'MAIN' ? 'CROSS' : 'MAIN'`, `phaseRemainingSec = config.allRedSec`, đồng hồ đỏ hướng kế tiếp `= config.allRedSec`; ngược lại chuyển thẳng `GREEN_FREE`.
   - Đảm bảo `src/core/metrics.ts` khởi tạo `minAllRedObservedSec: null` nếu `typecheck` yêu cầu ngay trong bước này (hoặc khởi tạo placeholder trong Task 1 và triển khai logic theo dõi đầy đủ ở Task 2). Để Task 1 pass `npm run typecheck` độc lập, cập nhật luôn giá trị khởi tạo `minAllRedObservedSec: null` trong `createInitialMetrics()` của `demo/gridlock/src/core/metrics.ts`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/signalController.test.ts && npm run typecheck`
Expected: Tất cả tests trong `signalController.test.ts` PASS, `typecheck` exit 0.

- [ ] **Step 5: Commit Task 1**

```bash
cd demo/gridlock && git add src/core/types.ts src/core/signalController.ts src/core/metrics.ts tests/signalController.test.ts && git commit -m "feat(gridlock): add 2s all-red clearance and synchronized 3s-green to 8s-red countdown"
```

---

### Task 2: Corridor Metrics (`minAllRedObservedSec`) & Multi-Stream All-Red Physics Verification

**Files:**
- Modify: `demo/gridlock/src/core/metrics.ts:31-143`
- Modify: `demo/gridlock/tests/simulationEngine.test.ts:1-126`
- Modify: `demo/gridlock/tests/comparisonRunner.test.ts:1-37`

**Interfaces:**
- Consumes: `IntersectionSignalState.allRedNextAxis`, `IntersectionSignalState.completedAllRedSec`, `WorldMetrics.minAllRedObservedSec` from Task 1
- Produces:
  - Updated `updateMetrics(metrics: WorldMetrics, prevWorld: WorldState, nextWorld: WorldState, dt: number): WorldMetrics` in `demo/gridlock/src/core/metrics.ts` recording `minAllRedObservedSec` and excluding clearing-phase `ALL_RED` frames from premature `currentVehiclesInBoxA` counts

- [ ] **Step 1: Viết failing tests trong `demo/gridlock/tests/simulationEngine.test.ts` (Review Focus #3) và `demo/gridlock/tests/comparisonRunner.test.ts`**

1. Trong `demo/gridlock/tests/simulationEngine.test.ts`, thêm test:
```ts
// Review Focus #3 (physics all-red safety)
it('test_both_axes_stop_behind_stop_lines_during_2s_all_red_with_zero_cross_collisions', () => {
  let state = createComparison('peak-corridor');
  const dt = 1 / 60;
  let allRedFramesSolution = 0;
  let uncommittedEntriesDuringAllRed = 0;

  for (let i = 0; i < Math.round(state.scenario.durationSec / dt); i += 1) {
    const prevSol = state.solution;
    state = stepComparison(state, dt);
    const nextSol = state.solution;
    if (prevSol.signal.nodeA.allRedNextAxis !== null) {
      allRedFramesSolution += 1;
      for (const nextV of nextSol.vehicles) {
        const prevV = prevSol.vehicles.find((v) => v.id === nextV.id);
        if (!prevV || prevV.committedA) continue;
        if (nextV.committedA && (nextV.stream === 'MAIN_EB' || nextV.stream === 'A_CROSS_SB' || nextV.stream === 'A_CROSS_NB')) {
          uncommittedEntriesDuringAllRed += 1;
        }
      }
    }
  }

  expect(allRedFramesSolution).toBeGreaterThanOrEqual(115); // >= 1.9s at 60Hz
  expect(uncommittedEntriesDuringAllRed).toBe(0);
});
```
2. Trong `demo/gridlock/tests/comparisonRunner.test.ts`, bổ sung assertion trong test chính:
```ts
expect(state.solutionMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);
expect(state.baselineMetrics.minAllRedObservedSec).toBeGreaterThanOrEqual(1.9);
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/comparisonRunner.test.ts tests/simulationEngine.test.ts`
Expected: FAIL tại `minAllRedObservedSec` (đang là `null`).

- [ ] **Step 3: Cập nhật `demo/gridlock/src/core/metrics.ts`**

Trong `updateMetrics`:
- Phát hiện hoàn tất `ALL_RED` trên Nút A: `const allRedFinished = prevA.allRedNextAxis !== null && nextA.allRedNextAxis === null;`.
- Cập nhật `minAllRedObservedSec: minNullable(metrics.minAllRedObservedSec, allRedFinished ? nextA.completedAllRedSec : null)`.
- Điều chỉnh `isCrossPhase`: `nextWorld.signal.nodeA.crossLamp !== 'RED'` (chỉ đếm xe kẹt trong lòng nút A sau khi pha toàn đỏ đã xong và hướng cắt đã nhận đèn xanh/vàng, khớp tuyệt đối với `gridlockNow`).

- [ ] **Step 4: Chạy toàn bộ test lõi (`src/core` + `simulationBridge`) xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/signalController.test.ts tests/simulationEngine.test.ts tests/comparisonRunner.test.ts tests/simulationBridge.test.ts && npm run typecheck`
Expected: Tất cả PASS, `0` va chạm chéo, `baselineMetrics.gridlockSec > 8`, `solutionMetrics.gridlockSec === 0`, `minAllRedObservedSec >= 1.9`.

- [ ] **Step 5: Commit Task 2**

```bash
cd demo/gridlock && git add src/core/metrics.ts tests/simulationEngine.test.ts tests/comparisonRunner.test.ts && git commit -m "feat(gridlock): track all-red clearance metric and verify zero-entry physics during all-red"
```

---

### Task 3: Dual-LED Signal Widget (`TRỤC` | `CẮT NGANG`), Narrator, KPI Card & Minimal Controls Copy

**Files:**
- Modify: `demo/gridlock/src/ui/canvasRenderer.ts:122-216`
- Modify: `demo/gridlock/src/ui/phaseNarrator.ts:11-119`
- Modify: `demo/gridlock/src/ui/kpiCards.ts:119-183`
- Modify: `demo/gridlock/src/ui/controls.ts:31-80`
- Modify: `demo/gridlock/src/ui/simulationBridge.ts:57-82`
- Modify: `demo/gridlock/tests/canvasRenderer.test.ts:117-255`
- Modify: `demo/gridlock/tests/phaseNarrator.test.ts:8-103`
- Modify: `demo/gridlock/tests/controls.test.ts:24-89`

**Interfaces:**
- Consumes: `IntersectionSignalState.{allRedNextAxis, mainRedCountdownSec, crossRedCountdownSec}`, `WorldMetrics.minAllRedObservedSec` from Tasks 1–2
- Produces:
  - In `demo/gridlock/src/ui/canvasRenderer.ts`: `export function formatCountdownDigits(sec: number): string` và `drawSignalWidget` hiển thị 2 ô LED bo góc riêng (`TRỤC` bên trái, `CẮT NGANG` bên phải)
  - In `demo/gridlock/src/ui/phaseNarrator.ts`: `describePhase(world: WorldState): PhaseNarration` có thông điệp rõ cho `3s` cuối xanh kích đỏ `8s` và pha `2s` toàn đỏ
  - In `demo/gridlock/src/ui/kpiCards.ts`: thẻ KPI 4 hiển thị `'Đạt chuẩn 8-3-2'` chỉ khi đủ `minGreenCountdownObservedSec >= 7.9`, `minYellowObservedSec >= 2.9`, `minAllRedObservedSec >= 1.9`

- [ ] **Step 1: Viết failing tests trong `tests/canvasRenderer.test.ts`, `tests/phaseNarrator.test.ts`, và `tests/controls.test.ts`**

1. Trong `demo/gridlock/tests/canvasRenderer.test.ts`, thêm test kiểm tra 2 ô LED độc lập:
```ts
it('renders dual LED counters showing 03 green + 08 cross red simultaneously and 02 during all-red', () => {
  const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');

  // 1) Main green 5s left -> cross red must show ĐỎ (no digits)
  const earlyGreen: WorldState = {
    ...base,
    signal: {
      ...base.signal,
      nodeA: {
        ...base.signal.nodeA,
        mainLamp: 'GREEN_COUNTDOWN',
        crossLamp: 'RED',
        phaseRemainingSec: 5.0,
        crossRedCountdownSec: null,
      },
    },
  };
  const ctxEarly = createFakeCanvasContext();
  renderWorldCanvas(ctxEarly.ctx, earlyGreen, createInitialMetrics(), 640, 440, {
    panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
  });
  expect(ctxEarly.calls.some((c) => c.text === '05')).toBe(true);
  expect(ctxEarly.calls.some((c) => c.text === '08')).toBe(false);

  // 2) Main green hits last 3s -> Main LED shows 03 AND Cross LED shows 08 simultaneously
  const lastThree: WorldState = {
    ...base,
    signal: {
      ...base.signal,
      nodeA: {
        ...base.signal.nodeA,
        mainLamp: 'GREEN_COUNTDOWN',
        crossLamp: 'RED',
        phaseRemainingSec: 3.0,
        crossRedCountdownSec: 8.0,
      },
    },
  };
  const ctxThree = createFakeCanvasContext();
  renderWorldCanvas(ctxThree.ctx, lastThree, createInitialMetrics(), 640, 440, {
    panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
  });
  expect(ctxThree.calls.some((c) => c.text === '03')).toBe(true);
  expect(ctxThree.calls.some((c) => c.text === '08')).toBe(true);

  // 3) All-red clearance (2s) -> Main shows ĐỎ and Cross shows 02
  const allRed: WorldState = {
    ...base,
    signal: {
      ...base.signal,
      nodeA: {
        ...base.signal.nodeA,
        mainLamp: 'RED',
        crossLamp: 'RED',
        allRedNextAxis: 'CROSS',
        phaseRemainingSec: 2.0,
        crossRedCountdownSec: 2.0,
        mainRedCountdownSec: null,
      },
    },
  };
  const ctxAllRed = createFakeCanvasContext();
  renderWorldCanvas(ctxAllRed.ctx, allRed, createInitialMetrics(), 640, 440, {
    panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
  });
  expect(ctxAllRed.calls.some((c) => c.text === '02')).toBe(true);
  expect(ctxAllRed.calls.some((c) => c.text === 'ĐỎ')).toBe(true);
});
```
2. Trong `demo/gridlock/tests/phaseNarrator.test.ts`:
   - Cập nhật kỳ vọng `step3.badge` sang `toContain('GIỮ ĐỎ')` và thêm kiểm tra cho trạng thái `crossRedCountdownSec: 8.0` (chứa `'8s'` / `'đỏ'`) cùng trạng thái `allRedNextAxis: 'CROSS'` (`badge` chứa `'TOÀN ĐỎ 2S'`, không địa danh cấm).
3. Trong `demo/gridlock/tests/controls.test.ts`:
   - Cập nhật test `test_kpi_cards_avoid_inflated_zero_base_percent_and_premature_8s_3s_verification` để kiểm chứng KPI 4 **chưa** hiển thị `'Đạt chuẩn 8-3-2'` khi mới có `minGreenCountdownObservedSec: 8.0` + `minYellowObservedSec: 3.0` nhưng `minAllRedObservedSec: null`, và hiển thị `'Đạt chuẩn 8-3-2'` khi bổ sung `minAllRedObservedSec: 2.0`.

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts tests/controls.test.ts`
Expected: FAIL do widget LED mới vẽ 1 ô chung, `phaseNarrator` chưa có nhánh `ALL_RED`, và `kpiCards` vẫn kiểm tra `'Đạt chuẩn 8s+3s'`.

- [ ] **Step 3: Triển khai nâng cấp UI trong `canvasRenderer.ts`, `phaseNarrator.ts`, `kpiCards.ts`, `controls.ts`, `simulationBridge.ts`**

1. **`demo/gridlock/src/ui/canvasRenderer.ts`**:
   - Xuất `formatCountdownDigits(sec: number): string` dùng `Math.max(1, Math.ceil(sec - 1e-6))`, pad 2 chữ số (`'01'..'08'`).
   - Thêm helper `drawAxisLedBox(ctx, x, y, w, h, scale, lamp, phaseRemainingSec, redCountdownSec)`:
     - Vẽ hộp nền `THEME_TOKENS.surfacePanel` + viền `THEME_TOKENS.borderStrong` bo góc `0.85 * scale`.
     - `lamp === 'GREEN_COUNTDOWN'` → xanh lá mono `formatCountdownDigits(phaseRemainingSec)`.
     - `lamp === 'YELLOW'` → vàng mono `formatCountdownDigits(phaseRemainingSec)`.
     - `lamp === 'GREEN_FREE'` → xanh lá sans `'XANH'`.
     - `lamp === 'RED' && redCountdownSec !== null` → đỏ mono `formatCountdownDigits(redCountdownSec)`.
     - `lamp === 'RED' && redCountdownSec === null` → đỏ sans `'ĐỎ'`.
   - Trong `drawSignalWidget`: thay 1 ô LED rộng bằng 2 ô LED bo góc cạnh nhau: Trục (`x + 1.8 * scale`, rộng `13.0 * scale`) và Cắt ngang (`x + 16.2 * scale`, rộng `13.0 * scale`), cùng `ledY = y + 16.8 * scale`, `ledH = 7.2 * scale`.
2. **`demo/gridlock/src/ui/phaseNarrator.ts`**:
   - Nhánh `nodeA.mainLamp === 'GREEN_COUNTDOWN'`: nếu `nodeA.crossRedCountdownSec !== null` thì nêu rõ xanh đang ở `3s` cuối (`03 → 01`) và đèn đỏ Đường cắt A đã bắt đầu đếm từ `8s` (`formatCountdownDigits(nodeA.crossRedCountdownSec)`).
   - Nhánh `nodeA.mainLamp === 'YELLOW'`: nêu rõ `3s` vàng và đèn đỏ Đường cắt A đang đếm tiếp (`05 → 03`).
   - **Kiểm tra `nodeA.allRedNextAxis !== null` trước nhánh `nodeA.mainLamp === 'RED'`:**
     - Nếu `nodeA.allRedNextAxis === 'CROSS'`: `phaseIndex: 2`, `badge: 'TOÀN ĐỎ 2S • QUÉT SẠCH NÚT A'`, `tone: 'warning'`, nêu rõ `2s` toàn đỏ (`02 → 01`) trước khi Đường cắt A mở xanh.
     - Nếu `nodeA.allRedNextAxis === 'MAIN'`: `phaseIndex: 4`, `badge: 'GIẢI TỎA & PHỤC HỒI'`, `tone: 'active'`, nêu rõ `2s` toàn đỏ trước khi Trục chính mở xanh lại.
   - Nhánh `nodeA.mainLamp === 'RED'` (khi `allRedNextAxis === null` và `nodeA.crossLamp === 'GREEN_FREE'`): `badge: 'GIỮ ĐỎ • SẠCH NÚT A'`.
3. **`demo/gridlock/src/ui/kpiCards.ts`**:
   - Đổi tiêu đề thẻ 4 thành `'Chờ TB toàn cụm & chuẩn 8-3-2'`.
   - Kiểm chứng đủ 3 mốc: `greenObs >= 7.9 && yellowObs >= 2.9 && allRedObs >= 1.9` → badge `'Đạt chuẩn 8-3-2'` (chưa đủ → `'8s + 3s + 2s'`), note giải thích `'Đã giữ ≥ ...s xanh + ...s vàng + ...s toàn đỏ (đỏ cắt đếm 8s)'`.
4. **`demo/gridlock/src/ui/controls.ts` & `simulationBridge.ts`**:
   - Cập nhật `PHASE_STEPS[2]` thành `'3. 8s xanh • 3s vàng • 2s đỏ'`, `PHASE_STEPS[3]` thành `'4. Giữ đỏ • Sạch nút A'`, subtitle thành `'2 camera đo 10 ô 10m → 8s xanh (3s cuối kích đỏ cắt 8s) + 3s vàng + 2s toàn đỏ giữ sạch lòng nút A'`.
   - Cập nhật nhãn phân đoạn 3 trong `getPhaseTrackSegments` thành `'8s xanh + 3s vàng + 2s toàn đỏ'`.

- [ ] **Step 4: Chạy tests & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts tests/controls.test.ts tests/simulationBridge.test.ts && npm run typecheck`
Expected: Tất cả PASS, `typecheck` exit 0.

- [ ] **Step 5: Commit Task 3**

```bash
cd demo/gridlock && git add src/ui/canvasRenderer.ts src/ui/phaseNarrator.ts src/ui/kpiCards.ts src/ui/controls.ts src/ui/simulationBridge.ts tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts tests/controls.test.ts && git commit -m "feat(gridlock-ui): render dual axis LEDs with 3s->8s red countdown and 8-3-2 KPI narration"
```

---

### Task 4: Rounded Red Map Panel Borders (`#D93025`) & Rounded Inner Borders + Full Verification

**Files:**
- Modify: `demo/gridlock/src/ui/compositeRenderer.ts:1-101`
- Modify: `demo/gridlock/src/ui/sceneLayers.ts:60-143`
- Modify: `demo/gridlock/src/ui/occupancyStripLayer.ts:72-84`
- Modify: `demo/gridlock/src/ui/roadMapLayer.ts:123-144`
- Modify: `demo/gridlock/src/styles/main.css:187-200`
- Modify: `demo/gridlock/src/styles/telemetry.css:133-150`
- Create: `demo/gridlock/tests/compositeRenderer.test.ts`
- Modify: `demo/gridlock/README.md:1-30`

**Interfaces:**
- Consumes: `renderWorldCanvas` from `demo/gridlock/src/ui/canvasRenderer.ts`; `THEME_TOKENS` from `demo/gridlock/src/ui/themeTokens.ts`
- Produces:
  - In `demo/gridlock/src/ui/compositeRenderer.ts`:
    - Exported layout constants `MAP_PANEL_FRAME = { padPx: 10, gapPx: 12, radiusPx: 14, borderWidthPx: 2 } as const`
    - `renderCompositeCanvas(canvas: HTMLCanvasElement, containerWidth: number, state: ComparisonState, config: CompositeRenderConfig): void`

- [ ] **Step 1: Viết failing test kiểm chứng viền đỏ bo góc cho mọi chế độ map trong `demo/gridlock/tests/compositeRenderer.test.ts` (Review Focus #4)**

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
  const roundRects: RoundRectCall[] = [];
  const strokes: StrokeEvent[] = [];
  const fillRectColors: string[] = [];
  let clipCount = 0;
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
      const rr = { x, y, w, h, r };
      roundRects.push(rr);
      lastRoundRect = rr;
    },
    clip: () => {
      clipCount += 1;
    },
    fill: noop,
    stroke: () => {
      strokes.push({
        strokeStyle: ctx.strokeStyle,
        lineWidth: ctx.lineWidth,
        lastRoundRect,
      });
    },
    fillRect: () => {
      fillRectColors.push(ctx.fillStyle);
    },
    strokeRect: noop,
    moveTo: noop,
    lineTo: noop,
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

  return { canvas, roundRects, strokes, fillRectColors, getClipCount: () => clipCount };
}

describe('compositeRenderer rounded red map panel framing', () => {
  // Review Focus #4
  it('test_composite_renderer_frames_each_map_with_rounded_red_border_in_all_modes', () => {
    const state = createComparison('peak-corridor');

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
        if (c.stacked) {
          // Vertical gap between outer edges (each border inset by 1px) equals gapPx
          const gap = (b.y - 1) - (a.y - 1 + a.h + 2);
          expect(gap).toBe(MAP_PANEL_FRAME.gapPx);
        } else {
          const gap = (b.x - 1) - (a.x - 1 + a.w + 2);
          expect(gap).toBe(MAP_PANEL_FRAME.gapPx);
        }
      }
    }
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/compositeRenderer.test.ts`
Expected: FAIL do chưa xuất `MAP_PANEL_FRAME` và chưa vẽ viền đỏ bo góc cho từng panel map.

- [ ] **Step 3: Triển khai khung viền đỏ bo góc & bo góc toàn bộ viền khung liên quan**

1. **`demo/gridlock/src/ui/compositeRenderer.ts`**:
   - Xuất `MAP_PANEL_FRAME = { padPx: 10, gapPx: 12, radiusPx: 14, borderWidthPx: 2 } as const`.
   - Tính kích thước canvas tính gộp `padPx * 2` (và `+ gapPx` khi `isStackedSplit`) sao cho chiều cao từng map panel không bị méo tỉ lệ.
   - Phủ nền canvas bằng `THEME_TOKENS.surfaceCard` (`#FFFFFF`).
   - Thêm helper `renderFramedMapPanel(ctx, x, y, w, h, world, metrics, options)`:
     - `ctx.save()`, `ctx.beginPath()`, `ctx.roundRect(x, y, w, h, MAP_PANEL_FRAME.radiusPx)`, `ctx.clip()`, `ctx.translate(x, y)`, gọi `renderWorldCanvas(ctx, world, metrics, w, h, options)`, `ctx.restore()`.
     - Sau đó vẽ viền đỏ bo góc sắc nét (thụt vào `half = borderWidthPx / 2 = 1px`): `ctx.save()`, `ctx.strokeStyle = THEME_TOKENS.primaryRed`, `ctx.lineWidth = MAP_PANEL_FRAME.borderWidthPx`, `ctx.beginPath()`, `ctx.roundRect(x + half, y + half, w - borderWidthPx, h - borderWidthPx, MAP_PANEL_FRAME.radiusPx)`, `ctx.stroke()`, `ctx.restore()`.
   - Gọi `renderFramedMapPanel` cho:
     - `split` ngang (`>= 960px`): 2 panel rộng `Math.floor((innerW - gapPx) / 2)` và `innerW - gapPx - leftW`, cách nhau đúng `gapPx`.
     - `split` dọc (`< 960px`): 2 panel cao `Math.floor((innerH - gapPx) / 2)` và `innerH - gapPx - topH`, cách nhau đúng `gapPx`.
     - `baseline` / `solution`: 1 panel chiếm toàn bộ `(padPx, padPx, innerW, innerH)`.
   - Xóa hoàn toàn đoạn vẽ vạch xám `THEME_TOKENS.borderLight` chia đôi cũ.
2. **Bo góc các viền khung còn lại trên canvas & CSS**:
   - `demo/gridlock/src/ui/sceneLayers.ts` (`drawBoxAStatusOverlay`): đổi `fillRect` / `rect` / `strokeRect` thành `ctx.beginPath(); ctx.roundRect(..., 0.9 * scale)` cho cả khung đỏ khóa nút (viền nét đứt + clip gạch chéo 45°) và khung xanh đôi khi lòng nút A thông thoáng.
   - `demo/gridlock/src/ui/roadMapLayer.ts` (`drawKeepClearBoxA`): đổi `strokeRect` / `rect` thành `ctx.roundRect(x0, y0, bw, bh, 0.8 * scale)`.
   - `demo/gridlock/src/ui/occupancyStripLayer.ts`: đổi nền và thanh cột 10 ô mật độ thành `ctx.roundRect(..., Math.min(2, cellW * 0.3))`.
   - `demo/gridlock/src/styles/main.css`: bỏ `border-top: 3px solid var(--color-primary);` ở `.stage-card` để khung ngoài bo góc `16px` sạch sẽ, không chồng 2 lớp viền đỏ lên các map panel bo góc bên trong.
   - `demo/gridlock/src/styles/telemetry.css`: thêm `overflow: hidden;` vào `.kpi-card` để viền hover ôm trọn bo góc `16px`.
3. **`demo/gridlock/README.md`**: cập nhật ngắn gọn mô tả quy tắc `8s xanh (3s cuối kích đỏ cắt 8s) + 3s vàng + 2s toàn đỏ` và khung viền đỏ bo góc phân cách từng map demo.

- [ ] **Step 4: Chạy toàn bộ test, coverage, typecheck và production build xác nhận PASS**

Run:
```bash
cd demo/gridlock && npm run typecheck && npm run test:coverage && npm run build
```
Expected:
- `typecheck`: exit 0 (0 lỗi TypeScript strict).
- `test:coverage`: 100% test files (13 files) PASS, coverage vùng `src/core/` ≥ `80%`.
- `build`: Vite build tĩnh ra `demo/gridlock/dist/` thành công không lỗi.

- [ ] **Step 5: Commit Task 4**

```bash
cd demo/gridlock && git add src/ui/compositeRenderer.ts src/ui/sceneLayers.ts src/ui/occupancyStripLayer.ts src/ui/roadMapLayer.ts src/styles/main.css src/styles/telemetry.css tests/compositeRenderer.test.ts README.md && git commit -m "feat(gridlock-ui): frame each demo map with rounded red border and round inner canvas borders"
```
