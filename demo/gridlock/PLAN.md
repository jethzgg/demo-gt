# Đèn Biết Nhìn Xa (Gridlock) — Interactive Web Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng bản Web Demo tương tác 2D tĩnh tại `demo/gridlock/` mô phỏng cụm 2 nút giao liên tiếp (Nút A → Nút B) theo phong cách bản đồ ban ngày **A/B Street** kết hợp giao diện **Light Mode card trắng điểm nhấn đỏ**, so sánh song song **Hiện trạng (đèn cố định gây tràn hàng chờ và khóa cứng lòng nút A)** với **Giải pháp Đèn Biết Nhìn Xa (cặp camera đầu–cuối ≤ 50m đo mật độ diện tích 10 ô × 10m → áp lực trọng số vị trí PWBP → 8 giây cuối xanh đếm ngược + 3 giây vàng → Đỏ luôn để giữ sạch lòng nút A)**.

**Architecture:** Ứng dụng web tĩnh (Vite 6 + TypeScript 5 strict + HTML5 Canvas 2D + CSS 3-layer Design Tokens) chia 2 tầng tách biệt: (1) **Lõi mô phỏng thuần hàm, bất biến & tất định (`src/core/`)** chạy song song hai thế giới `BASELINE` và `SOLUTION` trên cùng lịch sinh dòng xe hỗn hợp phi làn (xe máy, xe con, xe buýt) và cùng nhịp tắc hạ lưu tại Nút B; (2) **Tầng giao diện & bản đồ A/B Street (`src/ui/`, `src/styles/`)** tối giản theo ảnh tham chiếu Light Mode, điều khiển gọn gồm `Song song | Giải pháp | Hiện trạng`, thanh tua thời gian tất định, legend chỉ tên, cụm cài đặt (`Bắt đầu mô phỏng`, `Dừng mô phỏng`, `Tốc độ 0.5x | 1x | 2x`) và 4 thẻ KPI đối chứng.

**Tech Stack:** Node 24+, TypeScript 5 (`strict`, `noUncheckedIndexedAccess`), Vite 6 (`base: './'`), HTML5 Canvas 2D (A/B Street daylight vector style), CSS Custom Properties 3 tầng (`tokens.css` + `telemetry.css` + `main.css`), Inline Phosphor-style SVG Icons, Vitest 3 (`@vitest/coverage-v8`, `jsdom`).

**Spec & Tài liệu nguồn đối chiếu:**
- Hồ sơ kỹ thuật sáng kiến: [`un-tac-giao-thong/bao_cao_du_thi_den_biet_n....pdf`](../../un-tac-giao-thong/bao_cao_du_thi_den_biet_n....pdf) và [`un-tac-giao-thong/DANH_GIA_DIEM_MANH_DIEM_YEU_DEN_BIET_NHIN_XA.md`](../../un-tac-giao-thong/DANH_GIA_DIEM_MANH_DIEM_YEU_DEN_BIET_NHIN_XA.md)
- Chuẩn kiến trúc lõi & UI/UX Light Mode tham chiếu từ dự án anh em: [`demo/rail/PLAN.md`](../rail/PLAN.md) và [`demo/rail/UI_UX_PLAN.md`](../rail/UI_UX_PLAN.md)
- Tham chiếu thiết kế mô phỏng đô thị ban ngày: A/B Street (`https://github.com/a-b-street/abstreet#ab-street`)
- Tham chiếu giao diện thẻ sáng (ảnh người dùng cung cấp): nền kem ấm `#FAF9F6`, card trắng `#FFFFFF` bo `16px` viền mảnh `#E5E7EB`, nút hành động chính & pill active đỏ `#D93025`, thẻ trọng tâm viền đỉnh đỏ `#D93025`, pastel badge phân loại + đơn vị góc phải.

---

## Global Constraints

- **Bất biến chuyển pha an toàn (Quy tắc cứng đã chốt):** Mọi chuyển tiếp từ pha xanh sang pha đỏ tại cả Nút A và Nút B đều bắt buộc đi qua đúng **`8.0s` pha xanh đếm ngược (`GREEN_COUNTDOWN`, LED `08 → 01`)** rồi **`3.0s` pha vàng (`YELLOW`, LED `03 → 01`)**, sau đó **chuyển `RED` luôn ngay lập tức** (`totalTransitionSec = 11.0s`, không thêm pha toàn đỏ kéo dài riêng trước khi đỏ, không cắt xanh đột ngột, không bỏ đèn vàng, không nhảy lùi số đếm ngược). Khi hướng `A_MAIN` chuyển `RED` luôn, hướng cắt ngang `A_CROSS` mở `GREEN_FREE` ngay để thoát dòng cắt ngang.
- **Cơ chế đo mật độ 2 Camera Đầu – Cuối (`≤ 50m` mỗi camera):** Đoạn nối A → B dài `100m` (`x ∈ [54, 154]`) chia thành **10 ô × 10m** (`cell 0..9`). **Camera lối thoát A** đo 5 ô đầu tuyến (`cell 0..4`, `0–50m` ngay sau nút A, nơi trọng số vị trí `w_k` cao nhất); **Camera lối vào B** đo 5 ô cuối tuyến (`cell 5..9`, `50–100m` trước vạch dừng B). Tính mật độ theo diện tích chiếm dụng *Area Occupancy* $\rho_k \in [0, 1]$ cho dòng xe máy phi làn (không đếm theo làn cố định) và áp lực có trọng số vị trí $\tilde{q} = \sum w_k \rho_k$.
- **Fail-safe & chống đói pha:** Nếu mất tín hiệu camera (`cameraOnline = false`), bộ điều khiển tự quay về chu kỳ cố định hiện hành; nếu tắc hạ lưu kéo dài bất thường, giới hạn trần giữ pha cắt ngang `maxCrossGreenSec = 42s` đảm bảo không hướng nào bị treo đỏ vĩnh viễn. Mọi chế độ vẫn giữ nguyên bất biến `8s xanh + 3s vàng → Đỏ luôn`.
- **Tất định & bất biến dữ liệu:** Mọi hàm trong `src/core/` là hàm thuần (*pure functions*), trả về state mới (không mutate in-place), dùng cùng lịch sinh xe hỗn hợp (xe máy 3 tiểu làn, xe con, xe buýt `10.5m`) để đối chiếu `BASELINE` vs `SOLUTION` công bằng 100%.
- **Ngôn ngữ UI Light Mode (đồng bộ ảnh mẫu & `demo/rail`):** Nền `#FAF9F6`, card trắng `#FFFFFF` bo `16px`, viền `#E5E7EB`, viền đỉnh đỏ `#D93025` trên card sân khấu; nút chính đỏ `#D93025` (hover `#B91C1C`, chữ `#FFFFFF`); font `Be Vietnam Pro` + `Fira Code` (`tabular-nums`); tương phản **WCAG 2.2 AA ≥ 4.5:1** trên mọi cặp chữ/nền; không dùng emoji làm icon (chỉ dùng Inline SVG mảnh `stroke-width="1.75"`).
- **Phong cách bản đồ Canvas 2D kiểu A/B Street ban ngày:** Thảm cỏ dịu `#D7E4C8`, khối nhà kiến trúc `#E7E5DF` (viền `#C7C4BC`, bóng 45°), vỉa hè `#CBD5E1` & bó vỉa `#94A3B8`, mặt đường nhựa `#4B5563`, vạch zebra trắng ở cả 4 nhánh Nút A và Nút B, vạch tim đôi vàng `#FACC15`, mũi tên sơn làn, ô kẻ chéo vàng cấm dừng trong lòng Nút A, phương tiện có kính lái/bóng đổ/đèn phanh đỏ sáng khi dừng, và thanh **Mật độ 10 ô × 10m (2 Camera)** đặt ngay dưới Top HUD của mỗi panel.
- **Phạm vi tính năng tối giản & trung lập (bắt buộc):**
  1. Chạy **01 kịch bản chuẩn duy nhất** (`peak-corridor`, thời lượng `105s`).
  2. **Không có:** nút ghi video (`.webm`), chụp ảnh (`.png`), chế độ quay 16:9, bộ chọn nhiều kịch bản, nút nhảy mốc, slider tinh chỉnh tham số.
  3. **Giữ đúng cụm điều khiển gọn:** Chế độ xem (`Song song` | `Giải pháp` | `Hiện trạng`), **Thanh tua thời gian** (`MM:SS / MM:SS`), **Dải Legend chỉ tên** (`Xe máy`, `Xe con`, `Xe buýt`, `Ô lưới 10m`, `Lòng nút A`), và Card Cài đặt (**`Bắt đầu mô phỏng`**, **`Dừng mô phỏng`**, **`Tốc độ: 0.5x | 1x | 2x`**, phím tắt `Space`).
  4. **Xóa sạch địa danh cụ thể:** tuyệt đối không hiển thị *"Chùa Bộc"*, *"Tây Sơn"*, *"Ngã Tư Sở"*, *"Trường Chinh"*, *"Hàng Xanh"*, *"Hà Nội"*, *"TP.HCM"* trên HTML, Canvas hay phụ đề. Dùng nhãn trung lập: **`Trục chính`**, **`Đường cắt A`**, **`Đường cắt B`**, **`Nút A`**, **`Nút B`**.
- **Hiệu năng, tiếp cận & chất lượng mã:** Mỗi file nguồn `< 400` dòng, TypeScript strict không `any`, test coverage vùng `src/core/` ≥ `80%`, `base: './'` build tĩnh ra `demo/gridlock/dist/`, render theo cờ `dirty`, tự dừng khi `document.hidden`, tôn trọng `prefers-reduced-motion: reduce`, responsive sạch ở `1440px`, `1024px`, `768px`, `375px`.

---

## Review Focus

1. **Áp lực đoạn nối giảm xuống giữa lúc đang đếm ngược `8s` xanh không được nhảy lùi về `GREEN_FREE`:** Nếu đoạn A → B bất ngờ vơi bớt dưới ngưỡng khi đèn Nút A đang ở giây `04` của `GREEN_COUNTDOWN`, bộ điều khiển vẫn phải hoàn tất nốt `8.0s xanh → 3.0s vàng → RED` và giữ đỏ tối thiểu `minCrossGreenSec` trước khi mở lại xanh, tuyệt đối không nhảy lùi số gây phanh gấp. *(Pin test: Task 3 — `test_pressure_drop_mid_countdown_never_jumps_back_to_green_free`)*
2. **Mất tín hiệu camera (Fail-safe) & chống đói pha khi hạ lưu tắc kéo dài:** Khi `cameraOnline = false`, bộ điều khiển phải tự chuyển sang chu kỳ cố định (vẫn tuân thủ `8.0s xanh + 3.0s vàng → RED`); khi hạ lưu tắc vượt `maxCrossGreenSec`, Nút A không bị treo đỏ vĩnh viễn. *(Pin test: Task 3 — `test_camera_outage_falls_back_to_fixed_cycle_with_8s_3s_invariant`)*
3. **Xe đã vượt vạch dừng khi đổi pha và cơ chế tái hiện khóa nút trung thực:** Xe hướng `MAIN_EB` đã vượt vạch dừng A trước lúc `RED` phải tiếp tục đi qua lòng nút A khi lối ra còn khoảng trống (không đứng chết giữa nút), nhưng ở `BASELINE` khi lối ra tắc kín phải bị giữ lại trong lòng nút A và chặn cứng luồng `A_CROSS_SB`/`A_CROSS_NB` (tái hiện đúng hiện tượng gridlock thực tế). *(Pin test: Task 4 — `test_committed_vehicle_clears_box_when_link_open_and_causes_gridlock_when_full`)*
4. **Tương phản WCAG 2.2 AA trên nền sáng, chỉ dấu mù màu & cấm lộ địa danh / nút thừa:** Mọi cặp màu chữ–nền trong `THEME_TOKENS` đạt `contrastRatio >= 4.5`; vùng cảnh báo khóa lòng nút A dùng gạch chéo 45° + viền nét đứt + nhãn ngắn; toàn bộ Canvas, phụ đề và DOM không chứa địa danh cũ, không có nút ghi video/chụp ảnh/nhảy mốc/nhiều kịch bản, và Legend chỉ chứa đúng 5 tên ngắn. *(Pin tests: Task 6 — `test_light_theme_tokens_meet_wcag_aa_contrast`, Task 7 — `test_canvas_and_narrator_omit_place_names`, Task 9 — `test_controls_render_only_requested_minimal_settings_and_legends`)*
5. **Tua thời gian tất định, khởi chạy lại khi hết kịch bản, ẩn tab & `prefers-reduced-motion`:** `seekComparisonToTime` tính khớp 100% giữa hai panel và clamp trong `[0, durationSec]`; bấm *Bắt đầu mô phỏng* ở cuối kịch bản tự chạy lại từ `0s`; chuyển tab (`document.hidden`) tự dừng; dưới `prefers-reduced-motion: reduce`, trang mở ở ảnh chụp tĩnh khoảnh khắc vàng (`t = 48s`, trạng thái dừng) và tắt mọi nhấp nháy cảnh báo. *(Pin tests: Task 8 — `test_seek_to_time_is_deterministic_and_clamped`, Task 10 — `test_reduced_motion_and_space_shortcut`, `test_start_restarts_from_zero_when_scenario_finished`, `test_hidden_tab_stops_simulation_cleanly`)*

---

## File Structure

Toàn bộ dự án nằm độc lập tại `demo/gridlock/`:

| Đường dẫn | Trách nhiệm đơn lẻ |
|---|---|
| `demo/gridlock/package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `README.md` | Cấu hình Vite 6 (`base: './'`), TypeScript strict, Vitest (`jsdom` + `@vitest/coverage-v8`), font `Be Vietnam Pro` + `Fira Code`, tài liệu vận hành. |
| `demo/gridlock/design-system/den-biet-nhin-xa-light/MASTER.md` | Nguồn chân lý hệ thống thiết kế Light Mode + A/B Street sinh từ `ui-ux-pro-max`. |
| `demo/gridlock/src/core/types.ts` | Toàn bộ kiểu bất biến (`readonly`) cho cụm 2 nút A–B, lưới ô 10m, áp lực PWBP, đèn tín hiệu, phương tiện hỗn hợp, KPI và trạng thái so sánh. |
| `demo/gridlock/src/core/geometry.ts` | Hằng số hình học cụm 2 nút (`200m × 110m`), tọa độ `Trục chính` / `Đường cắt A` / `Đường cắt B`, 10 ô × 10m trên đoạn nối A → B (`x ∈ [54, 154]`), kiểm tra lòng nút A và xung đột cắt ngang. |
| `demo/gridlock/src/core/occupancySensor.ts` | Lớp 1 & Lớp 2: tính *Area Occupancy* $\rho_k \in [0, 1]$ qua cặp Camera Đầu–Cuối (`0–50m` lối thoát A & `50–100m` lối vào B) và tính áp lực PWBP $\tilde{q} = \sum w_k \rho_k$ với trọng số $w_k$ tăng dần về phía đầu vào tuyến. |
| `demo/gridlock/src/core/signalController.ts` | Lớp 3: máy trạng thái đèn Nút A & Nút B thực thi cứng **`8.0s GREEN_COUNTDOWN → 3.0s YELLOW → RED luôn`**, cắt xanh sớm theo PWBP, giữ Đỏ chống tràn, ưu tiên xả tại Nút B, chống đói pha và fail-safe mất camera. |
| `demo/gridlock/src/core/simulationEngine.ts` | Mô phỏng vật lý bước cố định cho dòng xe hỗn hợp phi làn (xe máy 3 tiểu làn, xe con, xe buýt `10.5m`), quy tắc vượt vạch dừng, xếp hàng đoạn A → B và chặn chéo tại lòng nút A. |
| `demo/gridlock/src/core/scenarios.ts` | Định nghĩa 01 kịch bản chuẩn tất định (`peak-corridor`, `105s`) có sóng tắc hạ lưu tại Nút B tạo tương phản rõ giữa `BASELINE` và `SOLUTION`. |
| `demo/gridlock/src/core/metrics.ts` | Bộ tính 4 nhóm KPI bất biến (thời gian khóa nút A & xe kẹt lòng nút, hàng chờ P95 & đỉnh chiếm dụng, lưu thông đường cắt A, độ trễ TB & xác minh chuẩn `8s + 3s`). |
| `demo/gridlock/src/core/comparisonRunner.ts` | Điều phối đồng bộ `baseline` và `solution` từng bước thời gian cố định trên cùng lịch sinh xe. |
| `demo/gridlock/src/styles/tokens.css`, `telemetry.css`, `main.css` | Token 3 tầng Light Mode (`#FAF9F6`, `#FFFFFF`, `#D93025`), layout card trắng, thanh tua, pastel KPI cards, responsive 4 mốc & `prefers-reduced-motion`. |
| `demo/gridlock/src/ui/themeTokens.ts` | Bảng màu đồng bộ 1:1 giữa Light UI và bản đồ A/B Street ban ngày + hàm `contrastRatio`. |
| `demo/gridlock/src/ui/icons.ts` | Bộ icon Inline SVG phong cách Phosphor mảnh (`play`, `stop`, `speed`, `splitView`, `signal`, `shieldCheck`, `warning`, `camera`). |
| `demo/gridlock/src/ui/occupancyStripLayer.ts` | Dải trực quan **2 Camera Đầu–Cuối & 10 ô mật độ `10m`** + thanh áp lực PWBP và vạch ngưỡng cắt pha ngay dưới Top HUD. |
| `demo/gridlock/src/ui/roadMapLayer.ts` | Bản đồ đô thị ban ngày kiểu **A/B Street** cho cụm 2 nút A–B (cỏ dịu, khối nhà kiến trúc, vỉa hè, vạch zebra, mặt đường nhựa, mũi tên làn, ô cấm dừng vàng lòng nút A, nhãn trung lập). |
| `demo/gridlock/src/ui/sceneLayers.ts` | Lớp phủ nhiệt ô lưới 10m, vùng quét 2 camera ≤ 50m, cảnh báo khóa lòng nút A mù màu an toàn (gạch chéo 45° + viền nét đứt) và bảng LED *"LỐI RA ĐÃ KÍN – KHÔNG VÀO NÚT"*. |
| `demo/gridlock/src/ui/canvasRenderer.ts` | Top HUD sáng, vẽ xe hỗn hợp kiểu A/B Street (xe máy, xe con, xe buýt có kính lái, bóng đổ, đèn phanh đỏ) và widget đèn tín hiệu Nút A & Nút B kèm đồng hồ LED `08 → 01` / `03 → 01`. |
| `demo/gridlock/src/ui/compositeRenderer.ts` | Vẽ Canvas DPR-aware cho `split` (tự xếp dọc `< 960px`), `solution`, `baseline`. |
| `demo/gridlock/src/ui/phaseNarrator.ts` | Sinh tiêu đề, phụ đề 5 bước chu kỳ tiếng Việt trung lập không địa danh. |
| `demo/gridlock/src/ui/simulationBridge.ts` | Hàm thuần `seekComparisonToTime` & `getPhaseTrackSegments` cho thanh tua thời gian tất định. |
| `demo/gridlock/src/ui/timelineBar.ts` | Thanh tua duy nhất (`<input type="range">` + `MM:SS / MM:SS`, không nút nhảy mốc). |
| `demo/gridlock/src/ui/legendBar.ts` | Dải chú giải tối giản chỉ tên (`Xe máy`, `Xe con`, `Xe buýt`, `Ô lưới 10m`, `Lòng nút A`). |
| `demo/gridlock/src/ui/kpiCards.ts` | 4 thẻ KPI trắng dạng ảnh mẫu với pastel pill (`KHÓA NÚT`, `HÀNG CHỜ`, `LƯU THÔNG`, `AN TOÀN`) và thanh so sánh Trước/Sau. |
| `demo/gridlock/src/ui/controls.ts` | Vỏ giao diện Light Mode tối giản (Header + View switcher, Stage card, Settings card `Bắt đầu / Dừng / Tốc độ`, Status + 4 KPI cards). |
| `demo/gridlock/src/main.ts` | Vòng lặp `requestAnimationFrame` (`FIXED_DT = 1/60s`), cờ `dirty`, `ResizeObserver`, `visibilitychange`, `prefers-reduced-motion`, phím tắt `Space`. |

---

### Task 1: Project Scaffolding, Immutable Domain Types & 2-Intersection Corridor Geometry

**Files:**
- Create: `demo/gridlock/package.json`
- Create: `demo/gridlock/tsconfig.json`
- Create: `demo/gridlock/vite.config.ts`
- Create: `demo/gridlock/index.html`
- Create: `demo/gridlock/src/core/types.ts`
- Create: `demo/gridlock/src/core/geometry.ts`
- Test: `demo/gridlock/tests/geometry.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - Types in `demo/gridlock/src/core/types.ts`:
    - `PhaseLampState = 'GREEN_FREE' | 'GREEN_COUNTDOWN' | 'YELLOW' | 'RED'`
    - `ControlMode = 'BASELINE' | 'SOLUTION'`
    - `ScenarioId = 'peak-corridor'`
    - `VehicleKind = 'motorbike' | 'car' | 'bus'`
    - `StreamId = 'MAIN_EB' | 'MAIN_WB' | 'A_CROSS_SB' | 'A_CROSS_NB' | 'B_CROSS_SB' | 'B_CROSS_NB'`
    - `CameraZone = 'CAMERA_A_EXIT' | 'CAMERA_B_ENTRY'`
    - `OccupancyCell` (`index`, `minX`, `maxX`, `cameraZone`, `weight`, `occupancyRatio`)
    - `OccupancyReading` (`cells`, `weightedQueue`, `normalizedPressure`, `cameraAExitOccupancy`, `cameraBEntryOccupancy`, `queueLengthM`, `cameraOnline`, `advisoryNoEntry`)
    - `OccupancyConfig` (`cellWeights`, `corridorWidthM`, `triggerPressure`, `releasePressure`, `advisoryExitCellThreshold`, `downstreamDischargeTrigger`)
    - `SignalConfig` (`greenCountdownSec: 8`, `yellowSec: 3`, `minMainGreenSec: 12`, `maxMainGreenSec: 46`, `minCrossGreenSec: 12`, `maxCrossGreenSec: 42`, `baselineMainGreenSec: 45`, `baselineCrossGreenSec: 30`, `baselineBMainGreenSec: 28`, `baselineBCrossGreenSec: 40`, `bInitialRedHoldSec: 36`)
    - `IntersectionSignalState` (`mainLamp`, `crossLamp`, `phaseElapsedSec`, `phaseRemainingSec`, `pendingSwitchReason: 'NONE' | 'FIXED_CYCLE' | 'PWBP_SPILLBACK' | 'PWBP_DISCHARGE' | 'MAX_GREEN'`, `holdMainRedBySpillback`, `completedGreenCountdownSec`, `completedYellowSec`, `failsafeFallbackActive`)
    - `CorridorSignalState` (`nodeA: IntersectionSignalState`, `nodeB: IntersectionSignalState`)
    - `Vehicle` (`id`, `kind`, `stream`, `laneIndex`, `lengthM`, `widthM`, `x`, `y`, `headingRad`, `speedMps`, `maxSpeedMps`, `committedA`, `committedB`, `waitedSec`, `hasStopped`, `blockedInBoxA`)
    - `SpawnEvent` (`timeSec`, `stream`, `kind`, `laneIndex`)
    - `ScenarioConfig` (`id`, `durationSec`, `cameraOnline`, `spawnSchedule`)
    - `WorldMetrics` (`gridlockSec`, `peakVehiclesTrappedInBoxA`, `currentVehiclesInBoxA`, `p95QueueLengthM`, `queueSamplesM`, `peakOccupancyPct`, `crossAThroughput`, `crossAStoppedVehicles`, `avgDelaySec`, `completedVehicles`, `minGreenCountdownObservedSec`, `minYellowObservedSec`)
    - `WorldState` (`mode`, `timeSec`, `scenario`, `vehicles`, `nextSpawnIndex`, `occupancy`, `signal`)
    - `ComparisonState` (`scenario`, `baseline`, `solution`, `baselineMetrics`, `solutionMetrics`)
  - Constants & functions in `demo/gridlock/src/core/geometry.ts`:
    - `WORLD_GEOMETRY` (`worldWidthM: 200`, `worldHeightM: 110`, `mainRoadMinY: 44`, `mainRoadMaxY: 66`, `mainCenterY: 55`, `ebLanesY: [57.3, 60.5, 63.7]`, `wbLanesY: [46.8, 51.8]`, `boxAMinX: 38`, `boxAMaxX: 54`, `stopLineAMainX: 34.5`, `stopLineACrossSbY: 40.5`, `stopLineACrossNbY: 69.5`, `linkMinX: 54`, `linkMaxX: 154`, `linkLengthM: 100`, `cellCount: 10`, `cellLengthM: 10`, `cameraSplitX: 104`, `boxBMinX: 158`, `boxBMaxX: 174`, `stopLineBMainX: 154`, `stopLineBCrossSbY: 40.5`, `stopLineBCrossNbY: 69.5`, `aCrossSbLanesX: [40.5, 43.6]`, `aCrossNbLanesX: [48.4, 51.5]`, `bCrossSbLanesX: [160.5, 163.6]`, `bCrossNbLanesX: [168.4, 171.5]`)
    - `getCellBounds(cellIndex: number): { readonly minX: number; readonly maxX: number; readonly cameraZone: CameraZone }`
    - `getVehicleCorridorInterval(vehicle: Vehicle): { readonly tailX: number; readonly noseX: number } | null`
    - `isVehicleInBoxA(vehicle: Vehicle): boolean`
    - `isVehicleBlockingCrossA(vehicle: Vehicle): boolean`

- [ ] **Step 1: Khởi tạo cấu hình dự án `demo/gridlock/`**

Tạo `demo/gridlock/package.json` (scripts: `dev`, `build`, `preview`, `test`, `test:coverage`, `typecheck`; devDependencies: `vite ^6.0.0`, `typescript ^5.7.0`, `vitest ^3.0.0`, `@vitest/coverage-v8 ^3.0.0`, `jsdom ^26.0.0`), `tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`), `vite.config.ts` (`base: './'`, coverage cho `src/core/**/*.ts` trừ `types.ts`), và `index.html` tối giản (`<title>Đèn Biết Nhìn Xa – Mô phỏng Chống Khóa Nút Giao</title>`, font `Be Vietnam Pro` + `Fira Code`, `theme-color: #FAF9F6`).

Run: `cd demo/gridlock && npm install`
Expected: Cài đặt thành công không lỗi peer dependency.

- [ ] **Step 2: Định nghĩa toàn bộ kiểu bất biến trong `demo/gridlock/src/core/types.ts`**

Khai báo đầy đủ các `type` và `readonly interface` ở mục **Produces** cùng hằng số mặc định:
- `greenCountdownSec: 8`
- `yellowSec: 3`
- `CELL_WEIGHTS = [3.0, 2.6, 2.2, 1.9, 1.6, 1.35, 1.15, 1.0, 0.85, 0.75]` (trọng số tăng dần về đầu vào đoạn nối `cell 0`, tức lối thoát Nút A).

- [ ] **Step 3: Viết failing test cho hình học cụm 2 nút A–B trong `demo/gridlock/tests/geometry.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  WORLD_GEOMETRY,
  getCellBounds,
  getVehicleCorridorInterval,
  isVehicleBlockingCrossA,
  isVehicleInBoxA,
} from '../src/core/geometry';
import type { Vehicle } from '../src/core/types';

function makeVehicle(overrides: Partial<Vehicle>): Vehicle {
  return {
    id: 'v1', kind: 'car', stream: 'MAIN_EB', laneIndex: 1,
    lengthM: 4.5, widthM: 1.9, x: 30, y: 60.5, headingRad: 0,
    speedMps: 0, maxSpeedMps: 10, committedA: false, committedB: false,
    waitedSec: 0, hasStopped: true, blockedInBoxA: false,
    ...overrides,
  };
}

describe('two-intersection corridor geometry', () => {
  it('splits the 100m link A->B into 10 cells of 10m across dual cameras <= 50m each', () => {
    expect(WORLD_GEOMETRY.linkLengthM).toBe(100);
    expect(WORLD_GEOMETRY.cellCount).toBe(10);
    const cell0 = getCellBounds(0);
    const cell4 = getCellBounds(4);
    const cell5 = getCellBounds(5);
    const cell9 = getCellBounds(9);

    expect(cell0).toEqual({ minX: 54, maxX: 64, cameraZone: 'CAMERA_A_EXIT' });
    expect(cell4).toEqual({ minX: 94, maxX: 104, cameraZone: 'CAMERA_A_EXIT' });
    expect(cell5).toEqual({ minX: 104, maxX: 114, cameraZone: 'CAMERA_B_ENTRY' });
    expect(cell9).toEqual({ minX: 144, maxX: 154, cameraZone: 'CAMERA_B_ENTRY' });
    expect(cell4.maxX - cell0.minX).toBeLessThanOrEqual(50);
    expect(cell9.maxX - cell5.minX).toBeLessThanOrEqual(50);
  });

  it('detects stalled MAIN_EB vehicle inside box A as blocking cross street A', () => {
    const behindStop = makeVehicle({ x: 33, speedMps: 0 });
    expect(isVehicleInBoxA(behindStop)).toBe(false);
    expect(isVehicleBlockingCrossA(behindStop)).toBe(false);

    const stalledInBox = makeVehicle({ x: 47, lengthM: 10.5, kind: 'bus', speedMps: 0.1 });
    expect(isVehicleInBoxA(stalledInBox)).toBe(true);
    expect(isVehicleBlockingCrossA(stalledInBox)).toBe(true);

    const movingFastThroughBox = makeVehicle({ x: 47, speedMps: 7.5, hasStopped: false });
    expect(isVehicleInBoxA(movingFastThroughBox)).toBe(true);
    expect(isVehicleBlockingCrossA(movingFastThroughBox)).toBe(false);
  });

  it('computes corridor span only for MAIN_EB vehicles overlapping [54, 154]', () => {
    const onLink = makeVehicle({ x: 80, lengthM: 4.5 });
    expect(getVehicleCorridorInterval(onLink)).toEqual({ tailX: 75.5, noseX: 80 });
    expect(getVehicleCorridorInterval(makeVehicle({ stream: 'A_CROSS_SB', x: 41, y: 50 }))).toBeNull();
  });
});
```

- [ ] **Step 4: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/geometry.test.ts`
Expected: FAIL vì chưa có `src/core/geometry.ts`.

- [ ] **Step 5: Triển khai `demo/gridlock/src/core/geometry.ts`**

Xây dựng `WORLD_GEOMETRY` và các hàm thuần:
- `getCellBounds(cellIndex)`: trả về `[54 + i*10, 54 + (i+1)*10]`, gắn `'CAMERA_A_EXIT'` cho `i < 5` (`0–50m` lối thoát A) và `'CAMERA_B_ENTRY'` cho `i >= 5` (`50–100m` lối vào B).
- `getVehicleCorridorInterval(vehicle)`: với `stream === 'MAIN_EB'`, tính `tailX = vehicle.x - vehicle.lengthM`, `noseX = vehicle.x`; trả `null` nếu không giao `[54, 154]`.
- `isVehicleInBoxA(vehicle)`: với `MAIN_EB`, kiểm tra `[x - lengthM, x]` giao `[boxAMinX, boxAMaxX]` (`[38, 54]`).
- `isVehicleBlockingCrossA(vehicle)`: `true` khi `isVehicleInBoxA(vehicle)` và `vehicle.speedMps < 0.6`.

- [ ] **Step 6: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/geometry.test.ts && npm run typecheck`
Expected: Tất cả 3 test PASS, typecheck exit 0.

- [ ] **Step 7: Commit Task 1**

```bash
cd demo/gridlock && git init && git add package.json tsconfig.json vite.config.ts index.html src/core/types.ts src/core/geometry.ts tests/geometry.test.ts && git commit -m "feat(gridlock): scaffold project with immutable types and 2-intersection geometry"
```

---

### Task 2: Dual-Camera Area Occupancy Sensor (`≤ 50m`) & PWBP Pressure Engine

**Files:**
- Create: `demo/gridlock/src/core/occupancySensor.ts`
- Test: `demo/gridlock/tests/occupancySensor.test.ts`

**Interfaces:**
- Consumes: `WORLD_GEOMETRY`, `getCellBounds`, `getVehicleCorridorInterval` from `demo/gridlock/src/core/geometry.ts`; `OccupancyConfig`, `OccupancyReading`, `Vehicle` from `demo/gridlock/src/core/types.ts`
- Produces in `demo/gridlock/src/core/occupancySensor.ts`:
  - `DEFAULT_OCCUPANCY_CONFIG: OccupancyConfig` (`cellWeights: [3.0, 2.6, 2.2, 1.9, 1.6, 1.35, 1.15, 1.0, 0.85, 0.75]`, `corridorWidthM: 11`, `triggerPressure: 0.34`, `releasePressure: 0.20`, `advisoryExitCellThreshold: 0.45`, `downstreamDischargeTrigger: 0.26`)
  - `measureCorridorOccupancy(vehicles: readonly Vehicle[], cameraOnline: boolean, config?: OccupancyConfig): OccupancyReading`

- [ ] **Step 1: Viết failing test kiểm định Area Occupancy & trọng số vị trí PWBP trong `demo/gridlock/tests/occupancySensor.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_OCCUPANCY_CONFIG, measureCorridorOccupancy } from '../src/core/occupancySensor';
import type { Vehicle } from '../src/core/types';

function makeEbVehicle(id: string, kind: 'motorbike' | 'car' | 'bus', x: number, laneIndex: number): Vehicle {
  const dims = kind === 'motorbike' ? { l: 2.1, w: 0.85 } : kind === 'car' ? { l: 4.5, w: 1.9 } : { l: 10.5, w: 2.55 };
  return {
    id, kind, stream: 'MAIN_EB', laneIndex,
    lengthM: dims.l, widthM: dims.w, x, y: 57.3 + laneIndex * 3.2, headingRad: 0,
    speedMps: 0, maxSpeedMps: 10, committedA: true, committedB: false,
    waitedSec: 1, hasStopped: true, blockedInBoxA: false,
  };
}

describe('dual-camera Area Occupancy and PWBP pressure', () => {
  it('assigns strictly higher PWBP pressure when the same vehicles sit near A exit vs B stop line', () => {
    const nearB = [
      makeEbVehicle('b1', 'bus', 153, 1),
      makeEbVehicle('c1', 'car', 151, 2),
      makeEbVehicle('m1', 'motorbike', 152, 0),
    ];
    const nearA = [
      makeEbVehicle('b2', 'bus', 63, 1),
      makeEbVehicle('c2', 'car', 61, 2),
      makeEbVehicle('m2', 'motorbike', 62, 0),
    ];

    const rNearB = measureCorridorOccupancy(nearB, true, DEFAULT_OCCUPANCY_CONFIG);
    const rNearA = measureCorridorOccupancy(nearA, true, DEFAULT_OCCUPANCY_CONFIG);

    expect(rNearA.weightedQueue).toBeGreaterThan(rNearB.weightedQueue * 2.5);
    expect(rNearA.cameraAExitOccupancy).toBeGreaterThan(0);
    expect(rNearB.cameraBEntryOccupancy).toBeGreaterThan(0);
  });

  it('captures non-lane motorcycle clustering across sub-lanes via area occupancy rho_k in [0, 1]', () => {
    const cluster = Array.from({ length: 12 }, (_, idx) =>
      makeEbVehicle(`m-${idx}`, 'motorbike', 146 + (idx % 4) * 2.2, idx % 3),
    );
    const reading = measureCorridorOccupancy(cluster, true, DEFAULT_OCCUPANCY_CONFIG);
    expect(reading.cells[9]?.occupancyRatio).toBeGreaterThan(0.15);
    expect(reading.cells[9]?.occupancyRatio).toBeLessThanOrEqual(1);
    expect(reading.queueLengthM).toBeGreaterThanOrEqual(8);
  });

  it('reports cameraOnline=false cleanly without triggering false advisory when sensor is offline', () => {
    const reading = measureCorridorOccupancy([makeEbVehicle('b1', 'bus', 62, 1)], false);
    expect(reading.cameraOnline).toBe(false);
    expect(reading.advisoryNoEntry).toBe(false);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/occupancySensor.test.ts`
Expected: FAIL vì chưa có `src/core/occupancySensor.ts`.

- [ ] **Step 3: Triển khai `demo/gridlock/src/core/occupancySensor.ts`**

Quy tắc thuần hàm (không mutate đầu vào):
- Với mỗi ô `k ∈ [0..9]` (`10m × corridorWidthM`, diện tích hiệu dụng tính theo bề mặt xe chiếm dụng quy đổi hệ số đóng gói giao thông thực tế `effectiveCellAreaM2 = 10 * 11 * 0.55 = 60.5 m²` để phản ánh đúng độ đặc kín mặt đường khi xe máy/ô tô dừng chờ có khe hở dọc và ngang):
  - Tính phần giao theo trục `x`: `overlapX = Math.max(0, Math.min(interval.noseX, cell.maxX) - Math.max(interval.tailX, cell.minX))`.
  - Cộng dồn `occupiedArea += overlapX * vehicle.widthM`, rồi chuẩn hóa $\rho_k = \min(1, \text{occupiedArea} / \text{effectiveCellAreaM2})$.
- Tính `weightedQueue = sum(w_k * rho_k)` và `normalizedPressure = weightedQueue / sum(w_k)`.
- Tính riêng `cameraAExitOccupancy` (trung bình $\rho_0..\rho_4$), `cameraBEntryOccupancy` (trung bình $\rho_5..\rho_9$), `queueLengthM` (khoảng cách từ vạch dừng B `x = 154` lùi tới đuôi xe đang chậm `< 1.5 m/s` gần Nút A nhất trên đoạn nối), và `advisoryNoEntry = cameraOnline && (cells[0].occupancyRatio >= config.advisoryExitCellThreshold || normalizedPressure >= config.triggerPressure)`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/occupancySensor.test.ts && npm run typecheck`
Expected: Tất cả 3 test PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 2**

```bash
cd demo/gridlock && git add src/core/occupancySensor.ts tests/occupancySensor.test.ts && git commit -m "feat(gridlock): add dual-camera 10m Area Occupancy sensor and PWBP calculator"
```

---

### Task 3: Safety-Invariant Signal Controller (`8s Green Countdown → 3s Yellow → RED`)

**Files:**
- Create: `demo/gridlock/src/core/signalController.ts`
- Test: `demo/gridlock/tests/signalController.test.ts`

**Interfaces:**
- Consumes: `ControlMode`, `CorridorSignalState`, `OccupancyConfig`, `OccupancyReading`, `SignalConfig` from `demo/gridlock/src/core/types.ts`; `DEFAULT_OCCUPANCY_CONFIG` from `demo/gridlock/src/core/occupancySensor.ts`
- Produces in `demo/gridlock/src/core/signalController.ts`:
  - `DEFAULT_SIGNAL_CONFIG: SignalConfig`
  - `createInitialCorridorSignal(config?: Partial<SignalConfig>): CorridorSignalState`
  - `stepCorridorSignal(signal: CorridorSignalState, occupancy: OccupancyReading, dt: number, config: SignalConfig, mode: ControlMode, occupancyConfig?: OccupancyConfig): CorridorSignalState`

- [ ] **Step 1: Viết failing test trong `demo/gridlock/tests/signalController.test.ts` (gồm Review Focus #1 & #2)**

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_OCCUPANCY_CONFIG } from '../src/core/occupancySensor';
import {
  DEFAULT_SIGNAL_CONFIG,
  createInitialCorridorSignal,
  stepCorridorSignal,
} from '../src/core/signalController';
import type { OccupancyReading } from '../src/core/types';

function makeReading(normalizedPressure: number, cameraOnline = true): OccupancyReading {
  return {
    cells: [],
    weightedQueue: normalizedPressure * 16.4,
    normalizedPressure,
    cameraAExitOccupancy: normalizedPressure,
    cameraBEntryOccupancy: normalizedPressure,
    queueLengthM: normalizedPressure * 100,
    cameraOnline,
    advisoryNoEntry: cameraOnline && normalizedPressure >= DEFAULT_OCCUPANCY_CONFIG.triggerPressure,
  };
}

describe('safety-invariant corridor signal controller (8s green + 3s yellow -> RED)', () => {
  it('transitions A_MAIN through exact 8s green countdown + 3s yellow -> immediate RED on spillback', () => {
    let sig = createInitialCorridorSignal();
    // Advance past minMainGreenSec (12s) with low pressure
    for (let i = 0; i < 130; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');

    // Trigger PWBP spillback pressure
    sig = stepCorridorSignal(sig, makeReading(0.42), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
    expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(8, 1);

    // Step 8.0s -> YELLOW (3.0s)
    for (let i = 0; i < 80; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('YELLOW');
    expect(sig.nodeA.phaseRemainingSec).toBeCloseTo(3, 1);
    expect(sig.nodeA.completedGreenCountdownSec).toBeGreaterThanOrEqual(7.9);

    // Step 3.0s -> immediately RED on A_MAIN and GREEN_FREE on A_CROSS
    for (let i = 0; i < 30; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
    expect(sig.nodeA.crossLamp).toBe('GREEN_FREE');
    expect(sig.nodeA.completedYellowSec).toBeGreaterThanOrEqual(2.9);
  });

  // Review Focus #1
  it('test_pressure_drop_mid_countdown_never_jumps_back_to_green_free', () => {
    let sig = createInitialCorridorSignal();
    for (let i = 0; i < 130; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.1), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    // Start 8s countdown
    sig = stepCorridorSignal(sig, makeReading(0.45), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

    // Halfway through countdown (4s), pressure suddenly drops to 0.05
    for (let i = 0; i < 40; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');

    // Must still finish remaining 4s -> 3s YELLOW -> RED
    for (let i = 0; i < 40; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('YELLOW');
    for (let i = 0; i < 30; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.05), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('RED');
  });

  // Review Focus #2
  it('test_camera_outage_falls_back_to_fixed_cycle_with_8s_3s_invariant', () => {
    let sig = createInitialCorridorSignal();
    // Offline camera with high pressure must NOT prematurely cut at t=14s, and marks failsafeFallbackActive
    for (let i = 0; i < 140; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.failsafeFallbackActive).toBe(true);
    expect(sig.nodeA.mainLamp).toBe('GREEN_FREE');

    // At baseline fixed green cutoff (45 - 11 = 34s), must still enter 8s countdown + 3s yellow -> RED
    for (let i = 0; i < 205; i += 1) {
      sig = stepCorridorSignal(sig, makeReading(0.8, false), 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.nodeA.mainLamp).toBe('GREEN_COUNTDOWN');
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/signalController.test.ts`
Expected: FAIL vì chưa có `src/core/signalController.ts`.

- [ ] **Step 3: Triển khai `demo/gridlock/src/core/signalController.ts`**

Logic máy trạng thái thuần hàm cho cả `nodeA` và `nodeB`:
- Khởi tạo (`createInitialCorridorSignal`):
  - `nodeA`: `mainLamp = 'GREEN_FREE'`, `crossLamp = 'RED'`.
  - `nodeB`: `mainLamp = 'RED'`, `crossLamp = 'GREEN_FREE'` (mô phỏng Nút B đang mở pha cắt ngang đầu kịch bản nên dòng xe tích tụ trên đoạn nối A → B).
- Bất biến chuyển pha dùng chung cho mọi nút (`stepSingleNode`):
  - Đang `GREEN_FREE` trên hướng hoạt động → khi nhận lệnh chuyển pha → sang `GREEN_COUNTDOWN` (`phaseRemainingSec = 8.0`).
  - Đang `GREEN_COUNTDOWN` → đếm giảm về `0` (bất kể áp lực thay đổi) → sang `YELLOW` (`phaseRemainingSec = 3.0`, ghi `completedGreenCountdownSec`).
  - Đang `YELLOW` → đếm giảm về `0` → **chuyển tức thời sang `RED` luôn** (ghi `completedYellowSec`), đồng thời hướng vuông góc lập tức nhận `GREEN_FREE` (`phaseElapsedSec = 0`).
- Luật kích hoạt chuyển pha:
  - **`BASELINE` (hoặc `SOLUTION` khi `!occupancy.cameraOnline` — Fail-safe):**
    - `nodeA`: giữ `MAIN` trong `baselineMainGreenSec = 45s` (bắt đầu `8s + 3s` tại `t = 34s`, sang `RED` lúc `t = 45s`); giữ `CROSS` trong `baselineCrossGreenSec = 30s` (bắt đầu `8s + 3s` tại `elapsed = 19s`).
    - `nodeB`: pha đỏ đầu tiên giữ `bInitialRedHoldSec = 36s` (tức `B_CROSS` bắt đầu `8s + 3s` tại `25s` và mở `B_MAIN` xanh lúc `t = 36s`), sau đó luân phiên `baselineBMainGreenSec = 28s` / `baselineBCrossGreenSec = 40s`.
  - **`SOLUTION` (khi `occupancy.cameraOnline === true`):**
    - Tại **`nodeA`**:
      - Khi `mainLamp === 'GREEN_FREE'`: kích hoạt chuyển pha sớm (`PWBP_SPILLBACK`) ngay khi `phaseElapsedSec >= minMainGreenSec` (`12s`) và `occupancy.normalizedPressure >= occupancyConfig.triggerPressure` (`0.34`), hoặc khi đạt `maxMainGreenSec - 11s`.
      - Khi `mainLamp === 'RED'` (`crossLamp === 'GREEN_FREE'`): đặt `holdMainRedBySpillback = occupancy.normalizedPressure > occupancyConfig.releasePressure` (`0.20`). Chỉ cho `crossLamp` vào `8s + 3s` trả xanh về `A_MAIN` khi (`phaseElapsedSec >= minCrossGreenSec` và `!holdMainRedBySpillback`) HOẶC đạt trần chống đói pha `phaseElapsedSec >= maxCrossGreenSec - 11s`.
    - Tại **`nodeB`** (phối hợp xả đoạn nối A → B):
      - Khi `B_CROSS` đang xanh (`B_MAIN` đang đỏ): nếu `occupancy.normalizedPressure >= occupancyConfig.downstreamDischargeTrigger` (`0.26`) và `B_CROSS` đã chạy tối thiểu `14s`, kích hoạt sớm `8s + 3s` (`PWBP_DISCHARGE`) để mở xanh `B_MAIN` sớm hơn `BASELINE`, chủ động xả sạch đoạn nối A → B.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/signalController.test.ts && npm run typecheck`
Expected: Tất cả 3 test PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 3**

```bash
cd demo/gridlock && git add src/core/signalController.ts tests/signalController.test.ts && git commit -m "feat(gridlock): add safety-invariant 8s+3s->RED corridor signal controller with PWBP and failsafe"
```

---

### Task 4: Non-Lane Mixed Traffic Simulation Engine (Baseline Gridlock vs. Solution Clear Box)

**Files:**
- Create: `demo/gridlock/src/core/simulationEngine.ts`
- Test: `demo/gridlock/tests/simulationEngine.test.ts`

**Interfaces:**
- Consumes: `WORLD_GEOMETRY`, `isVehicleBlockingCrossA`, `isVehicleInBoxA` from `demo/gridlock/src/core/geometry.ts`; `measureCorridorOccupancy` from `demo/gridlock/src/core/occupancySensor.ts`; `createInitialCorridorSignal`, `stepCorridorSignal`, `DEFAULT_SIGNAL_CONFIG` from `demo/gridlock/src/core/signalController.ts`; `ControlMode`, `ScenarioConfig`, `WorldState` from `demo/gridlock/src/core/types.ts`
- Produces in `demo/gridlock/src/core/simulationEngine.ts`:
  - `createInitialWorld(scenario: ScenarioConfig, mode: ControlMode): WorldState`
  - `stepWorld(world: WorldState, dt: number): WorldState`

- [ ] **Step 1: Viết failing test kiểm chứng khóa cứng lòng nút A và cơ chế vượt vạch dừng trong `demo/gridlock/tests/simulationEngine.test.ts` (Review Focus #3)**

```ts
import { describe, expect, it } from 'vitest';
import { createInitialWorld, stepWorld } from '../src/core/simulationEngine';
import type { ScenarioConfig, SpawnEvent } from '../src/core/types';

function makeDenseCorridorScenario(): ScenarioConfig {
  const schedule: SpawnEvent[] = [];
  for (let t = 0.5; t <= 55; t += 0.9) {
    const lane = Math.floor(t * 10) % 3;
    const kind = lane === 1 && Math.floor(t) % 6 === 0 ? 'bus' : lane === 0 ? 'motorbike' : 'car';
    schedule.push({ timeSec: Number(t.toFixed(2)), stream: 'MAIN_EB', kind, laneIndex: lane });
  }
  for (let t = 34; t <= 65; t += 1.6) {
    schedule.push({ timeSec: Number(t.toFixed(2)), stream: 'A_CROSS_SB', kind: 'car', laneIndex: Math.floor(t) % 2 });
    schedule.push({ timeSec: Number(t.toFixed(2)), stream: 'A_CROSS_NB', kind: 'motorbike', laneIndex: Math.floor(t) % 2 });
  }
  return { id: 'peak-corridor', durationSec: 70, cameraOnline: true, spawnSchedule: schedule };
}

describe('mixed-traffic corridor simulationEngine', () => {
  // Review Focus #3
  it('test_committed_vehicle_clears_box_when_link_open_and_causes_gridlock_when_full', () => {
    const scenario = makeDenseCorridorScenario();
    let base = createInitialWorld(scenario, 'BASELINE');
    let sol = createInitialWorld(scenario, 'SOLUTION');

    let baselineBlockedFrames = 0;
    let solutionBlockedFrames = 0;

    for (let step = 0; step < 650; step += 1) {
      base = stepWorld(base, 0.1);
      sol = stepWorld(sol, 0.1);
      if (base.signal.nodeA.crossLamp === 'GREEN_FREE' && base.vehicles.some((v) => v.blockedInBoxA)) {
        baselineBlockedFrames += 1;
      }
      if (sol.signal.nodeA.crossLamp === 'GREEN_FREE' && sol.vehicles.some((v) => v.blockedInBoxA)) {
        solutionBlockedFrames += 1;
      }
    }

    expect(baselineBlockedFrames).toBeGreaterThan(20);
    expect(solutionBlockedFrames).toBe(0);
  });

  it('never leaves a committed MAIN_EB vehicle frozen inside box A when link ahead is clear', () => {
    const lightScenario: ScenarioConfig = {
      id: 'peak-corridor',
      durationSec: 60,
      cameraOnline: true,
      // Spawns at t=38.8s -> reaches stopLineAMainX=34.5m around t≈44.1s (committed before RED at 45s)
      spawnSchedule: [{ timeSec: 38.8, stream: 'MAIN_EB', kind: 'car', laneIndex: 1 }],
    };
    let world = createInitialWorld(lightScenario, 'BASELINE');
    for (let i = 0; i < 520; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const car = world.vehicles.find((v) => v.stream === 'MAIN_EB');
    expect(car).toBeDefined();
    expect(car!.committedA).toBe(true);
    expect(car!.x).toBeGreaterThan(54); // Cleared intersection box A into link A->B
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/simulationEngine.test.ts`
Expected: FAIL vì chưa có `src/core/simulationEngine.ts`.

- [ ] **Step 3: Triển khai `demo/gridlock/src/core/simulationEngine.ts`**

Quy tắc vật lý thuần hàm (bất biến, tách rõ các hàm helper gọn dưới 50 dòng):
- Kích thước & vận tốc chuẩn theo loại xe:
  - `motorbike`: dài `2.1m`, rộng `0.85m`, `maxSpeedMps = 10.5`, gia tốc `3.6 m/s²`, giảm tốc `6.0 m/s²`, khe bám đuôi tối thiểu `1.2m` (đặc trưng xe máy đi sát nhau phi làn trên 3 tiểu làn `y = 57.3, 60.5, 63.7`).
  - `car`: dài `4.5m`, rộng `1.9m`, `maxSpeedMps = 9.5`, gia tốc `2.8 m/s²`, giảm tốc `5.5 m/s²`, khe bám `2.0m`.
  - `bus`: dài `10.5m`, rộng `2.55m`, `maxSpeedMps = 7.2`, gia tốc `1.9 m/s²`, giảm tốc `4.5 m/s²`, khe bám `2.6m`.
- Quy tắc dừng đèn & vượt vạch dừng:
  - Xe `MAIN_EB`: nếu mũi xe chưa qua `stopLineAMainX` (`34.5`) và `nodeA.mainLamp === 'RED'` (hoặc `YELLOW` và còn đủ cự ly phanh an toàn `>= 4.5m`) → dừng trước `stopLineAMainX`. Nếu mũi xe đã vượt `stopLineAMainX` (`committedA = true`) → tiếp tục đi qua lòng nút A vào đoạn nối A → B (chỉ dừng nếu gặp đuôi xe phía trước chắn kín). Tương tự tại vạch dừng `stopLineBMainX` (`154.0`) theo `nodeB.mainLamp`.
  - **Mô phỏng hành vi thực tế tránh lỗi mặc định của SUMO:** Xe `MAIN_EB` khi `nodeA.mainLamp` đang xanh vẫn tiến vào lòng nút A theo đuôi xe phía trước — nên ở `BASELINE`, khi đoạn A → B đầy tới `x = 54`, xe xếp hàng tràn ngược vào `x ∈ [38, 54]` và đánh dấu `blockedInBoxA = isVehicleBlockingCrossA(v)`.
  - Xe `A_CROSS_SB` & `A_CROSS_NB`: tuân thủ `nodeA.crossLamp` tại vạch dừng `40.5` / `69.5`; đồng thời **kiểm tra va chạm hình học với mọi xe `MAIN_EB` đang kẹt trong lòng nút A (`blockedInBoxA === true` hoặc đang chiếm vùng giao cắt `y ∈ [55, 66]`)** → buộc phanh dừng ngay trước thân xe chắn ngang!
  - Xe `MAIN_WB`, `B_CROSS_SB`, `B_CROSS_NB`: tuân thủ đèn tương ứng tại Nút B và Nút A để tái hiện luồng giao thông đô thị hai chiều sinh động kiểu A/B Street.
- Loại bỏ xe đã ra khỏi khung bản đồ (`x > 212`, `x < -12`, `y > 122`, `y < -12`), cập nhật `occupancy = measureCorridorOccupancy(...)` và `signal = stepCorridorSignal(...)`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/simulationEngine.test.ts && npm run typecheck`
Expected: Tất cả 2 test PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 4**

```bash
cd demo/gridlock && git add src/core/simulationEngine.ts tests/simulationEngine.test.ts && git commit -m "feat(gridlock): add mixed-traffic corridor physics engine reproducing box-A gridlock"
```

---

### Task 5: Standard Scenario, KPI Metrics & Side-by-Side Comparison Runner

**Files:**
- Create: `demo/gridlock/src/core/scenarios.ts`
- Create: `demo/gridlock/src/core/metrics.ts`
- Create: `demo/gridlock/src/core/comparisonRunner.ts`
- Test: `demo/gridlock/tests/comparisonRunner.test.ts`

**Interfaces:**
- Consumes: `createInitialWorld`, `stepWorld` from `demo/gridlock/src/core/simulationEngine.ts`; `isVehicleInBoxA` from `demo/gridlock/src/core/geometry.ts`; `ComparisonState`, `ScenarioConfig`, `ScenarioId`, `WorldMetrics`, `WorldState` from `demo/gridlock/src/core/types.ts`
- Produces:
  - `demo/gridlock/src/core/scenarios.ts`: `PEAK_CORRIDOR_SCENARIO: ScenarioConfig`, `getScenario(id?: ScenarioId): ScenarioConfig`
  - `demo/gridlock/src/core/metrics.ts`: `createInitialMetrics(): WorldMetrics`, `updateMetrics(metrics: WorldMetrics, prevWorld: WorldState, nextWorld: WorldState, dt: number): WorldMetrics`
  - `demo/gridlock/src/core/comparisonRunner.ts`: `createComparison(scenarioId?: ScenarioId): ComparisonState`, `stepComparison(state: ComparisonState, dt: number): ComparisonState`

- [ ] **Step 1: Viết failing test xác nhận đối chứng Trước/Sau công bằng & KPI trong `demo/gridlock/tests/comparisonRunner.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createComparison, stepComparison } from '../src/core/comparisonRunner';

describe('gridlock side-by-side comparisonRunner', () => {
  it('runs deterministic apples-to-apples comparison where SOLUTION prevents box-A gridlock and keeps 8s+3s invariant', () => {
    let state = createComparison('peak-corridor');
    const totalSteps = Math.round(state.scenario.durationSec / 0.1);
    for (let i = 0; i < totalSteps; i += 1) {
      state = stepComparison(state, 0.1);
    }

    // Baseline suffers real gridlock in Intersection A
    expect(state.baselineMetrics.gridlockSec).toBeGreaterThan(8);
    expect(state.baselineMetrics.peakVehiclesTrappedInBoxA).toBeGreaterThanOrEqual(2);
    expect(state.baselineMetrics.p95QueueLengthM).toBeGreaterThan(75);

    // Solution eliminates box-A gridlock and honors mandatory 8s green + 3s yellow -> RED
    expect(state.solutionMetrics.gridlockSec).toBe(0);
    expect(state.solutionMetrics.peakVehiclesTrappedInBoxA).toBe(0);
    expect(state.solutionMetrics.crossAThroughput).toBeGreaterThan(state.baselineMetrics.crossAThroughput);
    expect(state.solutionMetrics.minGreenCountdownObservedSec).toBeGreaterThanOrEqual(7.9);
    expect(state.solutionMetrics.minYellowObservedSec).toBeGreaterThanOrEqual(2.9);
  });

  it('produces identical results across repeated fresh runs', () => {
    let a = createComparison('peak-corridor');
    let b = createComparison('peak-corridor');
    for (let i = 0; i < 400; i += 1) {
      a = stepComparison(a, 0.1);
      b = stepComparison(b, 0.1);
    }
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/comparisonRunner.test.ts`
Expected: FAIL vì chưa có `scenarios.ts`, `metrics.ts`, `comparisonRunner.ts`.

- [ ] **Step 3: Triển khai `scenarios.ts`, `metrics.ts` và `comparisonRunner.ts`**

- **`scenarios.ts`:** Xây dựng lịch sinh xe tất định `PEAK_CORRIDOR_SCENARIO` (`durationSec = 105s`, `cameraOnline = true`) gồm:
  - Dòng chính `MAIN_EB`: ~65% xe máy (3 tiểu làn), ~28% xe con, ~7% xe buýt `10.5m` dồn mật độ giờ cao điểm trong `0..55s` rồi dịu dần `55..100s` để người xem thấy rõ cả pha tạo tắc lẫn pha phục hồi.
  - Dòng cắt ngang `A_CROSS_SB` & `A_CROSS_NB`: mật độ ổn định xuyên suốt để lộ rõ cảnh đứng chết khi lòng nút A bị khóa (`BASELINE`) so với lưu thông trơn tru (`SOLUTION`).
  - Dòng ngược chiều `MAIN_WB` & đường cắt B (`B_CROSS_SB`, `B_CROSS_NB`): sinh vừa phải để bản đồ đô thị hai nút sống động tự nhiên.
- **`metrics.ts`:** Tính toán bất biến:
  - `gridlockSec`: cộng dồn `dt` mỗi khi `nodeA.crossLamp === 'GREEN_FREE'` và tồn tại ít nhất 1 xe `MAIN_EB` bị kẹt trong lòng nút A (`blockedInBoxA === true`).
  - `peakVehiclesTrappedInBoxA` & `currentVehiclesInBoxA`: đếm xe `MAIN_EB` có `blockedInBoxA === true` khi pha cắt ngang A đang xanh (hoặc `mainLamp === 'RED'`).
  - `p95QueueLengthM`: lấy mẫu `queueLengthM` mỗi `0.5s` vào `queueSamplesM` và tính phân vị thứ 95; `peakOccupancyPct`: max `normalizedPressure * 100`.
  - `crossAThroughput`: đếm số xe `A_CROSS_SB` / `A_CROSS_NB` thoát qua lòng nút A; `crossAStoppedVehicles`: đếm số xe đường cắt A buộc phanh dừng vì lòng nút bị chặn (đếm theo ID duy nhất).
  - `minGreenCountdownObservedSec` & `minYellowObservedSec`: ghi nhận thời lượng nhỏ nhất từng hoàn tất của `GREEN_COUNTDOWN` và `YELLOW` tại Nút A để xác minh trực tiếp chuẩn `8s + 3s → Đỏ luôn`.
- **`comparisonRunner.ts`:** Chạy `stepWorld` song song cho `baseline` và `solution`, cập nhật `baselineMetrics` và `solutionMetrics`.

- [ ] **Step 4: Chạy toàn bộ test lõi & kiểm tra coverage ≥ 80%**

Run: `cd demo/gridlock && npm run test:coverage && npm run typecheck`
Expected: 100% test lõi PASS, coverage `src/core/` ≥ `80%`, `tsc --noEmit` exit 0.

- [ ] **Step 5: Commit Task 5**

```bash
cd demo/gridlock && git add src/core/scenarios.ts src/core/metrics.ts src/core/comparisonRunner.ts tests/comparisonRunner.test.ts && git commit -m "feat(gridlock): add peak corridor scenario, KPI metrics, and deterministic comparison runner"
```

---

### Task 6: Light-Mode Design System (`#FAF9F6` / `#FFFFFF` / `#D93025`), A/B Street Tokens & Inline SVG Icons

**Files:**
- Create: `demo/gridlock/design-system/den-biet-nhin-xa-light/MASTER.md`
- Create: `demo/gridlock/src/styles/tokens.css`
- Create: `demo/gridlock/src/ui/themeTokens.ts`
- Create: `demo/gridlock/src/ui/icons.ts`
- Test: `demo/gridlock/tests/themeTokens.test.ts`
- Test: `demo/gridlock/tests/icons.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `demo/gridlock/src/styles/tokens.css`: 3-layer Light Mode tokens đồng bộ 1:1 với ảnh tham chiếu và `demo/rail/src/styles/tokens.css` (`--color-bg: #FAF9F6`, `--color-surface: #FFFFFF`, `--color-primary: #D93025`, `--color-text: #111827`, `--color-text-secondary: #4B5563`, `--color-text-muted: #5F6672`, `--color-border: #E5E7EB`, pastel pills, `--font-sans`, `--font-mono`, `--focus-ring`).
  - `demo/gridlock/src/ui/themeTokens.ts`: `THEME_TOKENS` (Light UI + A/B Street Daylight Map + Heatmap cell ramp `cellLow`, `cellMid`, `cellHigh` + Vehicle/Lamp palette) & `contrastRatio(hexForeground: string, hexBackground: string): number`.
  - `demo/gridlock/src/ui/icons.ts`: `IconName = 'play' | 'stop' | 'speed' | 'splitView' | 'signal' | 'shieldCheck' | 'warning' | 'camera'`, `createSvgIcon(name: IconName, options?: { size?: 14 | 16 | 18 | 20; label?: string; className?: string }): SVGSVGElement`.

- [ ] **Step 1: Persist Design System Light Mode bằng CLI `ui-ux-pro-max`**

Run: `python3 ".agents/skills/ui-ux-pro-max/scripts/search.py" "minimal clean white card light traffic simulation tool" --design-system --density 5 --motion 3 --variance 3 --persist -p "Den Biet Nhin Xa Light" --output-dir "demo/gridlock"`
Expected: Tạo `demo/gridlock/design-system/den-biet-nhin-xa-light/MASTER.md`, sau đó bổ sung mục `## Light-Mode Reference Override (Swiss Card + A/B Street Daylight)` khóa bảng màu `#FAF9F6` / `#FFFFFF` / `#D93025` và font `Be Vietnam Pro` + `Fira Code`.

- [ ] **Step 2: Viết failing test kiểm định WCAG AA và SVG icons (Review Focus #4)**

Tạo `demo/gridlock/tests/themeTokens.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { contrastRatio, THEME_TOKENS } from '../src/ui/themeTokens';

describe('gridlock light mode & A/B Street theme tokens', () => {
  // Review Focus #4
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

Tạo `demo/gridlock/tests/icons.test.ts` kiểm định toàn bộ 8 `IconName` render SVG `viewBox="0 0 24 24"`, `stroke-width="1.75"`, `aria-hidden="true"` khi trang trí và `role="img"` + `aria-label` khi có nhãn.

- [ ] **Step 3: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/themeTokens.test.ts tests/icons.test.ts`
Expected: FAIL vì chưa có `themeTokens.ts` và `icons.ts`.

- [ ] **Step 4: Triển khai `tokens.css`, `themeTokens.ts` và `icons.ts`**

Đồng bộ token 3 tầng Light Mode với ảnh mẫu (nền `#FAF9F6`, card `#FFFFFF`, đỏ `#D93025`, chữ `#111827`/`#4B5563`/`#5F6672`) và bảng màu A/B Street ban ngày (`grass: '#D7E4C8'`, `buildingFill: '#E7E5DF'`, `buildingStroke: '#C7C4BC'`, `sidewalk: '#CBD5E1'`, `curb: '#94A3B8'`, `asphalt: '#4B5563'`, `busBody: '#EA580C'`, `carMain: '#F8FAFC'`, `carCross: '#2563EB'`, `motoBody: '#EAB308'`).

- [ ] **Step 5: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/themeTokens.test.ts tests/icons.test.ts && npm run typecheck`
Expected: Tất cả test PASS, typecheck exit 0.

- [ ] **Step 6: Commit Task 6**

```bash
cd demo/gridlock && git add design-system/ src/styles/tokens.css src/ui/themeTokens.ts src/ui/icons.ts tests/themeTokens.test.ts tests/icons.test.ts && git commit -m "feat(gridlock-ui): establish light-mode design system, A/B Street tokens, and SVG icons"
```

---

### Task 7: A/B Street Daylight Canvas 2D Map, Dual-Camera 10m Occupancy Strip & Neutral Narrator

**Files:**
- Create: `demo/gridlock/src/ui/roadMapLayer.ts`
- Create: `demo/gridlock/src/ui/occupancyStripLayer.ts`
- Create: `demo/gridlock/src/ui/sceneLayers.ts`
- Create: `demo/gridlock/src/ui/canvasRenderer.ts`
- Create: `demo/gridlock/src/ui/compositeRenderer.ts`
- Create: `demo/gridlock/src/ui/phaseNarrator.ts`
- Test: `demo/gridlock/tests/canvasRenderer.test.ts`
- Test: `demo/gridlock/tests/phaseNarrator.test.ts`

**Interfaces:**
- Consumes: `THEME_TOKENS` from `demo/gridlock/src/ui/themeTokens.ts`; `WORLD_GEOMETRY`, `getCellBounds` from `demo/gridlock/src/core/geometry.ts`; `ComparisonState`, `WorldMetrics`, `WorldState` from `demo/gridlock/src/core/types.ts`
- Produces:
  - `demo/gridlock/src/ui/roadMapLayer.ts`: `drawCorridorMap(ctx: CanvasRenderingContext2D, scale: number): void`
  - `demo/gridlock/src/ui/occupancyStripLayer.ts`: `drawOccupancyStrip(ctx: CanvasRenderingContext2D, world: WorldState, x: number, y: number, width: number, height: number): void`
  - `demo/gridlock/src/ui/sceneLayers.ts`: `drawCellOccupancyOverlay(ctx, world, scale)`, `drawBoxAStatusOverlay(ctx, world, scale, reducedMotion)`, `drawAdvisoryLedBoard(ctx, world, scale)`
  - `demo/gridlock/src/ui/canvasRenderer.ts`: `RenderOptions` (`panelTitle: string`, `reducedMotion?: boolean`), `renderWorldCanvas(ctx, world, metrics, width, height, options): void`
  - `demo/gridlock/src/ui/compositeRenderer.ts`: `CompositeViewMode = 'split' | 'solution' | 'baseline'`, `CompositeRenderConfig`, `renderCompositeCanvas(canvas, containerWidth, state, config): void`
  - `demo/gridlock/src/ui/phaseNarrator.ts`: `PhaseNarration` (`phaseIndex: 0 | 1 | 2 | 3 | 4`, `badge`, `headline`, `subtitle`, `tone`), `describePhase(world: WorldState): PhaseNarration`

- [ ] **Step 1: Viết failing test trong `demo/gridlock/tests/canvasRenderer.test.ts` và `demo/gridlock/tests/phaseNarrator.test.ts` (Review Focus #4 & #5)**

Kiểm định 3 bất biến quan trọng bằng mock Canvas 2D context:
1. `test_canvas_and_narrator_omit_place_names`: Render Canvas + gọi `describePhase` cho mọi trạng thái pha (`BASELINE` lẫn `SOLUTION`), khẳng định không có bất kỳ chuỗi nào khớp `/Chùa Bộc|Tây Sơn|Ngã Tư Sở|Trường Chinh|Hàng Xanh|Hà Nội|TP\.HCM|Ngọc Hồi|Văn Điển/i`.
2. `test_abstreet_canvas_renders_dual_camera_strip_and_colorblind_safe_box`: Xác nhận `fillText` vẽ nhãn trung lập (`Trục chính`, `Đường cắt A`, `Đường cắt B`, `Nút A`, `Nút B`), dải **2 Camera đầu–cuối (`0–50m`, `50–100m`)** với `maxWidth`, và khi lòng nút A có xe kẹt, vẽ họa tiết gạch chéo 45° (`moveTo`/`lineTo` nhiều đoạn) an toàn cho người mù màu.
3. `test_reduced_motion_disables_box_pulse`: Render cùng `world` có xe kẹt lòng nút A ở `t = 48.0s` và `t = 48.25s` với `reducedMotion: true`; xác nhận không nhấp nháy đổi alpha/màu theo nhịp 4Hz.

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts`
Expected: FAIL vì chưa có các module UI Canvas.

- [ ] **Step 3: Triển khai 6 module Canvas 2D theo A/B Street ban ngày & `phaseNarrator.ts`**

- **`roadMapLayer.ts` (Bản đồ đô thị A/B Street ban ngày):**
  - Thảm cỏ `#D7E4C8`, các cụm **khối nhà kiến trúc A/B Street** (`#E7E5DF`, viền `#C7C4BC`, bóng 45°) đặt ở 6 ô phố ngoài hành lang đường (`x < 33`, `x ∈ [60, 148]` trên/dưới trục chính, `x > 179`), chừa khoảng thoáng sạch cho nhãn và hộp đèn.
  - Vỉa hè `#CBD5E1` + bó vỉa `#94A3B8` bo dọc `Trục chính` (`y ∈ [44, 66]`), `Đường cắt A` (`x ∈ [38, 54]`) và `Đường cắt B` (`x ∈ [158, 174]`).
  - Mặt đường nhựa `#4B5563`, vạch zebra trắng trên cả 4 nhánh tại Nút A và Nút B, vạch tim đôi vàng `#FACC15`, vạch chia làn trắng nét đứt, mũi tên sơn trắng (`→`, `←`, `↓`, `↑`), và **ô kẻ chéo vàng nhạt cấm dừng (Keep-Clear Box)** bên trong lòng Nút A (`x ∈ [38.8, 53.2], y ∈ [44.8, 65.2]`).
  - Nhãn trung lập sạch sẽ: `Trục chính`, `Đường cắt A`, `Đường cắt B`, `Nút A`, `Nút B`.
- **`occupancyStripLayer.ts` (Dải 2 Camera & 10 ô mật độ `10m` — cao `26px` dưới Top HUD):**
  - Panel `SOLUTION`: hiển thị 10 thanh ô `ρ₀..ρ₉` chia rõ 2 nhóm ngoặc mảnh: **`Cam A lối thoát (0–50m • wₖ cao)`** và **`Cam B lối vào (50–100m)`**, kèm chỉ số `Áp lực PWBP: XX%` và vạch ngưỡng `34%` (đỏ khi vượt ngưỡng kích hoạt).
  - Panel `BASELINE`: ghi gọn `Đèn cố định • Chưa đo mật độ đoạn nối A → B`.
- **`sceneLayers.ts`:**
  - `drawCellOccupancyOverlay`: trên panel `SOLUTION`, phủ lớp lưới `10 ô × 10m` bán trong suốt trên nửa làn `MAIN_EB` đoạn `x ∈ [54, 154]` đổi màu mượt từ xanh nhạt → cam → đỏ theo `rho_k`, kèm icon góc nhìn camera mảnh đặt tại cột Nút A (`x = 54`) và Nút B (`x = 154`).
  - `drawBoxAStatusOverlay`: khi lòng nút A có xe kẹt (`BASELINE`), vẽ **gạch chéo 45° màu đỏ + viền nét đứt** kèm pill đỏ *"Khóa cứng lòng nút A"*; ở `SOLUTION` khi `A_MAIN === 'RED'` và lòng nút trống 100%, vẽ viền xanh lục nét đôi + pill *"Lòng nút A thông thoáng"*.
  - `drawAdvisoryLedBoard`: khi `world.mode === 'SOLUTION' && world.occupancy.advisoryNoEntry`, vẽ bảng LED gọn phía trên vạch dừng A hiển thị `"LỐI RA ĐÃ KÍN – KHÔNG VÀO NÚT"`.
- **`canvasRenderer.ts` & `compositeRenderer.ts`:**
  - **Top HUD sáng (`36px`, nền `#FFFFFF`, viền đáy `#E5E7EB`):** Pastel pill trái (`HIỆN TRẠNG • ĐÈN CỐ ĐỊNH` đỏ nhạt / `GIẢI PHÁP • ĐÈN BIẾT NHÌN XA` xanh nhạt); phải hiển thị `PWBP: XX%` và `Khóa nút: Xs` (`Fira Code`).
  - **Xe A/B Street:** Xe máy vàng `#EAB308` gọn nhẹ luồn 3 tiểu làn, xe con trắng `#F8FAFC` / xanh `#2563EB`, xe buýt `10.5m` cam `#EA580C` có kính lái tối, bóng đổ nhẹ và **đèn phanh đỏ sáng** khi `speedMps < 0.6 && hasStopped`.
  - **Hộp đèn tín hiệu widgetry A/B Street** tại Nút A (góc trái dưới nút) và Nút B (góc phải dưới nút): card trắng bo `8px` viền `#CBD5E1`, mặt đèn tròn tối `#111827`, hiển thị đồng hồ LED `08 → 01` (xanh) và `03 → 01` (vàng) sắc nét, và nháy nhãn `ĐỎ` ngay khi hết 3 giây vàng.
  - **`compositeRenderer.ts`:** Giống kiến trúc `demo/rail`, dùng `HEADER_BAND_PX = 62`, tự xếp dọc khi `viewMode === 'split' && containerWidth < 960`.
- **`phaseNarrator.ts`:** 5 bước tiếng Việt trung lập:
  1. `0` — `LƯU THÔNG`: Dòng xe qua cụm 2 nút A → B bình thường.
  2. `1` — `SÓNG DÂNG NGƯỢC`: Hàng chờ từ Nút B dâng vào vùng Camera A (`0–50m`).
  3. `2` — `8S XANH + 3S VÀNG`: Cặp camera báo quá ngưỡng PWBP → đếm ngược 8s cuối xanh rồi 3s vàng.
  4. `3` — `ĐỎ LUÔN • GIỮ NÚT A`: Hướng A → B chuyển Đỏ ngay sau 3s vàng, hướng cắt A mở Xanh thông thoáng (trong khi Hiện trạng bị khóa cứng lòng nút).
  5. `4` — `GIẢI TỎA & PHỤC HỒI`: Nút B xả vơi đoạn nối → Nút A trả xanh an toàn cho Trục chính.

- [ ] **Step 4: Chạy toàn bộ test suite & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npm test && npm run typecheck`
Expected: Tất cả test PASS, typecheck sạch.

- [ ] **Step 5: Commit Task 7**

```bash
cd demo/gridlock && git add src/ui/roadMapLayer.ts src/ui/occupancyStripLayer.ts src/ui/sceneLayers.ts src/ui/canvasRenderer.ts src/ui/compositeRenderer.ts src/ui/phaseNarrator.ts tests/canvasRenderer.test.ts tests/phaseNarrator.test.ts && git commit -m "feat(gridlock-ui): build A/B Street 2-intersection canvas, dual-camera occupancy strip, and neutral narrator"
```

---

### Task 8: Deterministic Time Scrubber (`Tua`) & Name-Only Legend Bar

**Files:**
- Create: `demo/gridlock/src/ui/simulationBridge.ts`
- Create: `demo/gridlock/src/ui/timelineBar.ts`
- Create: `demo/gridlock/src/ui/legendBar.ts`
- Test: `demo/gridlock/tests/simulationBridge.test.ts`

**Interfaces:**
- Consumes: `createComparison`, `stepComparison` from `demo/gridlock/src/core/comparisonRunner.ts`; `getScenario` from `demo/gridlock/src/core/scenarios.ts`; `ComparisonState`, `ScenarioId` from `demo/gridlock/src/core/types.ts`
- Produces:
  - `demo/gridlock/src/ui/simulationBridge.ts`:
    - `seekComparisonToTime(scenarioId: ScenarioId, targetSec: number): ComparisonState`
    - `getPhaseTrackSegments(scenarioId: ScenarioId): readonly { label: string; startPct: number; widthPct: number; tone: 'neutral' | 'warning' | 'danger' | 'success' }[]`
  - `demo/gridlock/src/ui/timelineBar.ts`: `TimelineBarHandle`, `mountTimelineBar(onSeek: (timeSec: number) => void): TimelineBarHandle`
  - `demo/gridlock/src/ui/legendBar.ts`: `LEGEND_ITEMS` (5 tên ngắn: `Xe máy`, `Xe con`, `Xe buýt`, `Ô lưới 10m`, `Lòng nút A`), `createLegendBar(): HTMLElement`

- [ ] **Step 1: Viết failing test trong `demo/gridlock/tests/simulationBridge.test.ts` (Review Focus #5)**

```ts
import { describe, expect, it } from 'vitest';
import { getScenario } from '../src/core/scenarios';
import { getPhaseTrackSegments, seekComparisonToTime } from '../src/ui/simulationBridge';

describe('gridlock deterministic time scrubber', () => {
  // Review Focus #5
  it('test_seek_to_time_is_deterministic_and_clamped', () => {
    const sc = getScenario('peak-corridor');
    expect(seekComparisonToTime('peak-corridor', -10).solution.timeSec).toBe(0);

    const a = seekComparisonToTime('peak-corridor', 48);
    const b = seekComparisonToTime('peak-corridor', 48);
    expect(a.solution.timeSec).toBeCloseTo(48, 1);
    expect(a.baselineMetrics).toEqual(b.baselineMetrics);
    expect(a.solutionMetrics).toEqual(b.solutionMetrics);

    expect(seekComparisonToTime('peak-corridor', 999).solution.timeSec).toBeCloseTo(sc.durationSec, 1);
  });

  it('produces 5 phase track segments summing to 100%', () => {
    const segs = getPhaseTrackSegments('peak-corridor');
    const total = segs.reduce((sum, s) => sum + s.widthPct, 0);
    expect(segs.length).toBe(5);
    expect(total).toBeCloseTo(100, 1);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/simulationBridge.test.ts`
Expected: FAIL vì chưa có `simulationBridge.ts`.

- [ ] **Step 3: Triển khai `simulationBridge.ts`, `timelineBar.ts`, và `legendBar.ts`**

- **`simulationBridge.ts`:** `seekComparisonToTime` khởi tạo mới `createComparison(scenarioId)`, clamp `targetSec` vào `[0, durationSec]`, bước cố định `0.05s` (bước cuối lấy phần dư) đảm bảo hai panel luôn khớp tuyệt đối. `getPhaseTrackSegments` tính 5 dải phân pha theo đúng mốc thời gian kịch bản chuẩn.
- **`timelineBar.ts`:** Đúng **01 thanh tua thời gian (`<input type="range" min="0" max="durationSec" step="0.5" aria-label="Tua thời gian mô phỏng">`)** nằm trên nền 5 phân đoạn màu + đồng hồ `MM:SS / MM:SS` (`Fira Code tabular-nums`). Tuyệt đối **không có nút nhảy mốc**.
- **`legendBar.ts`:** Dải pill gọn màu trắng/nhạt trên nền sáng, **chỉ gồm mẫu hình nhỏ + 5 tên ngắn (không câu mô tả)**: `Xe máy`, `Xe con`, `Xe buýt`, `Ô lưới 10m`, `Lòng nút A`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/simulationBridge.test.ts && npm run typecheck`
Expected: PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 8**

```bash
cd demo/gridlock && git add src/ui/simulationBridge.ts src/ui/timelineBar.ts src/ui/legendBar.ts tests/simulationBridge.test.ts && git commit -m "feat(gridlock-ui): add deterministic time scrubber and name-only legend bar"
```

---

### Task 9: Light-Mode Card Shell, Minimal Settings & 4 Pastel KPI Cards

**Files:**
- Create: `demo/gridlock/src/ui/kpiCards.ts`
- Create: `demo/gridlock/src/ui/controls.ts`
- Create: `demo/gridlock/src/styles/telemetry.css`
- Create: `demo/gridlock/src/styles/main.css`
- Test: `demo/gridlock/tests/controls.test.ts`

**Interfaces:**
- Consumes: `describePhase` from `demo/gridlock/src/ui/phaseNarrator.ts`; `createSvgIcon` from `demo/gridlock/src/ui/icons.ts`; `mountTimelineBar` from `demo/gridlock/src/ui/timelineBar.ts`; `createLegendBar` from `demo/gridlock/src/ui/legendBar.ts`; `ComparisonState`, `WorldMetrics` from `demo/gridlock/src/core/types.ts`
- Produces:
  - `demo/gridlock/src/ui/kpiCards.ts`: `KpiGridHandle`, `createKpiGrid(): KpiGridHandle`
  - `demo/gridlock/src/ui/controls.ts`: `ViewMode = 'split' | 'solution' | 'baseline'`, `UiSnapshot`, `AppCallbacks`, `AppShellHandle`, `mountAppShell(root: HTMLElement, callbacks: AppCallbacks): AppShellHandle`

- [ ] **Step 1: Viết failing test trong `demo/gridlock/tests/controls.test.ts` (Review Focus #4)**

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

const baseUi: UiSnapshot = { viewMode: 'split', playing: false, speedMultiplier: 1, reducedMotion: false };

describe('gridlock minimal light-mode controls shell', () => {
  // Review Focus #4
  it('test_controls_render_only_requested_minimal_settings_and_legends', () => {
    const root = document.createElement('div');
    const cbs = makeCallbacks();
    const shell = mountAppShell(root, cbs);
    shell.update(createComparison('peak-corridor'), baseUi);

    expect(root.querySelector('main')).not.toBeNull();
    expect(root.querySelector('a.skip-link')).not.toBeNull();

    const startBtn = root.querySelector<HTMLButtonElement>('button[data-action="start"]')!;
    const stopBtn = root.querySelector<HTMLButtonElement>('button[data-action="stop"]')!;
    expect(startBtn.textContent).toContain('Bắt đầu mô phỏng');
    expect(stopBtn.textContent).toContain('Dừng mô phỏng');

    startBtn.click();
    expect(cbs.onStart).toHaveBeenCalledTimes(1);

    root.querySelector<HTMLButtonElement>('button[data-speed="2"]')!.click();
    expect(cbs.onSetSpeed).toHaveBeenCalledWith(2);

    const fullText = root.textContent ?? '';
    expect(fullText).not.toMatch(/Ghi Video|Chụp Slide|Quay Video|Chùa Bộc|Tây Sơn|Ngã Tư Sở|Hàng Xanh|Hà Nội/i);
    expect(root.querySelectorAll('input[type="range"]').length).toBe(1);

    const legendLabels = Array.from(root.querySelectorAll('.legend-item')).map((el) => el.textContent?.trim());
    expect(legendLabels).toEqual(['Xe máy', 'Xe con', 'Xe buýt', 'Ô lưới 10m', 'Lòng nút A']);
  });

  it('updates role=status live region only when narration text actually changes', () => {
    const root = document.createElement('div');
    const shell = mountAppShell(root, makeCallbacks());
    const state = createComparison('peak-corridor');
    shell.update(state, baseUi);
    const statusEl = root.querySelector('[role="status"]')!;
    expect(statusEl.getAttribute('aria-atomic')).toBe('true');
    const initial = statusEl.textContent;
    shell.update(state, baseUi);
    expect(statusEl.textContent).toBe(initial);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/controls.test.ts`
Expected: FAIL vì chưa có `controls.ts` và `kpiCards.ts`.

- [ ] **Step 3: Triển khai `kpiCards.ts`, `controls.ts`, `telemetry.css`, và `main.css`**

Bố cục Light Mode 4 khối y hệt tinh thần ảnh tham chiếu và `demo/rail/`:
1. **Skip Link + Header trắng (`<header class="app-header">`):**
   - Trái: Icon `signal`, tiêu đề **`Đèn Biết Nhìn Xa`**, pastel pill `MÔ PHỎNG`, phụ đề 1 dòng gọn (*2 camera đo 10 ô 10m → 8s cuối xanh + 3s vàng → Đỏ luôn giữ sạch lòng nút A*).
   - Phải: 3 nút pill `Song song` | `Giải pháp` | `Hiện trạng` (`aria-pressed`, active đỏ `#D93025` chữ trắng).
2. **Card Sân khấu (`<main id="sim-stage">`, card trắng bo `16px`, viền đỉnh đỏ `#D93025`):**
   - `<canvas class="sim-canvas" role="img" aria-label="Mô phỏng chống khóa cứng nút giao song song Hiện trạng và Giải pháp">`.
   - Bên dưới Canvas (trong cùng card): **Thanh tua thời gian** + **Dải Legend chỉ tên**.
3. **Card Cài đặt mô phỏng (`<section class="settings-card">`):**
   - Đúng 3 thành phần: **`Bắt đầu mô phỏng`** (đỏ `#D93025`), **`Dừng mô phỏng`** (trắng viền xám), cụm **`Tốc độ: 0.5x | 1x | 2x`** + gợi ý phím `Space: chạy / dừng`.
4. **Khối Trạng thái & 4 Card KPI trắng (đồng bộ cấu trúc ảnh mẫu: pastel pill góc trái + đơn vị góc phải + số `Fira Code` Trước → Sau + thanh so sánh ngang):**
   - Pill đỏ `KHÓA NÚT` (`giây`): Thời gian lòng nút A bị khóa (`Xs → 0.0s`) + ghi chú số xe kẹt đỉnh.
   - Pill cam `HÀNG CHỜ` (`mét`): Hàng chờ P95 đoạn nối A → B (`Xm → Ym`).
   - Pill xanh dương `LƯU THÔNG` (`xe`): Xe thoát đường cắt A (`X → Y xe`).
   - Pill xanh lá `AN TOÀN` (`giây`): Chờ TB toàn cụm & huy hiệu xác minh SVG `shieldCheck` (`Đã giữ ≥ 8.0s xanh + 3.0s vàng → Đỏ luôn`).
- **`telemetry.css` & `main.css`:** Tách gọn dưới 280 dòng mỗi file, chỉ dùng CSS variable từ `tokens.css` (không hex cứng), `:focus-visible` `#111827`, `@media (prefers-reduced-motion: reduce)`, responsive `1440px / 1024px / 768px / 375px`.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo/gridlock && npx vitest run tests/controls.test.ts && npm run typecheck`
Expected: Tất cả test PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 9**

```bash
cd demo/gridlock && git add src/ui/kpiCards.ts src/ui/controls.ts src/styles/telemetry.css src/styles/main.css tests/controls.test.ts && git commit -m "feat(gridlock-ui): build light-mode card shell, minimal settings, and 4 pastel KPI cards"
```

---

### Task 10: App Lifecycle (`main.ts` — Dirty Rendering, Visibility Pause, Reduced Motion) & Full QA

**Files:**
- Create: `demo/gridlock/src/main.ts`
- Create: `demo/gridlock/tests/mainApp.test.ts`
- Create: `demo/gridlock/README.md`

**Interfaces:**
- Consumes: `createComparison`, `stepComparison` from `demo/gridlock/src/core/comparisonRunner.ts`; `seekComparisonToTime` from `demo/gridlock/src/ui/simulationBridge.ts`; `mountAppShell`, `UiSnapshot` from `demo/gridlock/src/ui/controls.ts`; `renderCompositeCanvas` from `demo/gridlock/src/ui/compositeRenderer.ts`
- Produces in `demo/gridlock/src/main.ts`:
  - `bootstrapApp(root: HTMLElement): () => void`

- [ ] **Step 1: Viết failing test trong `demo/gridlock/tests/mainApp.test.ts` (Review Focus #5)**

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bootstrapApp } from '../src/main';

describe('gridlock main app lifecycle, scrubber, and reduced motion', () => {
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
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo/gridlock && npx vitest run tests/mainApp.test.ts`
Expected: FAIL vì chưa có `src/main.ts`.

- [ ] **Step 3: Triển khai `demo/gridlock/src/main.ts` và `demo/gridlock/README.md`**

- **`main.ts`:**
  - Chạy cố định kịch bản `'peak-corridor'`, `FIXED_DT = 1 / 60`, `MAX_FRAME_DELTA = 0.1`.
  - Nếu `prefers-reduced-motion: reduce` đang bật → mở ở ảnh tĩnh khoảnh khắc vàng `seekComparisonToTime('peak-corridor', 48)` (khi `BASELINE` khóa cứng lòng nút A còn `SOLUTION` thông thoáng) ở trạng thái dừng (`playing = false`).
  - Nối `onSelectViewMode`, `onStart` (tự reset về `0s` nếu đang ở cuối kịch bản), `onStop`, `onSetSpeed`, `onSeek`, render theo cờ `dirty`, `ResizeObserver`, `visibilitychange` (tự dừng khi ẩn tab), và phím tắt `Space` (bỏ qua khi đang focus `<input>`).
- **`README.md`:** Hướng dẫn ngắn gọn tính năng, lệnh `npm install`, `npm run dev`, `npm run test:coverage`, `npm run typecheck`, `npm run build` để deploy tĩnh từ `demo/gridlock/dist/`.

- [ ] **Step 4: Chạy toàn bộ test suite, coverage, typecheck và production build**

Run: `cd demo/gridlock && npm run test:coverage && npm run typecheck && npm run build`
Expected: 100% test PASS, coverage `src/core/` ≥ `80%`, `tsc --noEmit` exit 0, `demo/gridlock/dist/` build sạch không cảnh báo.

- [ ] **Step 5: Kiểm tra trực quan trên trình duyệt (Visual Pre-Delivery Check)**

Chạy `cd demo/gridlock && npm run dev` và xác nhận trực quan:
- [ ] Phông nền sáng `#FAF9F6`, card trắng `#FFFFFF` bo `16px` viền `#E5E7EB`, nút **Bắt đầu mô phỏng** & pill active màu đỏ `#D93025` khớp ảnh tham chiếu.
- [ ] Bản đồ cụm 2 nút A–B phong cách **A/B Street ban ngày** (cỏ dịu, khối nhà kiến trúc, vỉa hè, vạch zebra 4 nhánh, nhựa đường xám, ô cấm dừng vàng lòng nút A, xe máy 3 tiểu làn + xe con + xe buýt có đèn phanh đỏ, dải 2 camera 10 ô 10m).
- [ ] Chu trình đèn thể hiện rõ **`8s` cuối xanh (`08 → 01`) → `3s` vàng (`03 → 01`) → ĐỎ luôn**, bên `BASELINE` khóa cứng lòng nút A còn bên `SOLUTION` giữ sạch lòng nút A.
- [ ] Không có bất kỳ nút thừa hay địa danh cụ thể; Legend chỉ hiển thị đúng 5 tên ngắn; responsive sạch tại `1440×900`, `1024×768`, `768×1024`, `375×812`.

- [ ] **Step 6: Commit Task 10**

```bash
cd demo/gridlock && git add src/main.ts tests/mainApp.test.ts README.md && git commit -m "feat(gridlock): wire minimal light-mode app lifecycle and finalize documentation"
```
