# Đèn Xả Ray Văn Điển — Interactive Web Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng bản Web Demo tương tác 2D (Hướng A — chạy trực tiếp qua link HTTPS nộp Ban Tổ chức) mô phỏng nút giao Ngọc Hồi – Phan Trọng Tuệ – Đường sắt Bắc Nam (ga Văn Điển), trình diễn trực quan cơ chế **dự đoán thời điểm tàu chạy tới (`T_ETA`) → đếm ngược 8 giây cuối xanh + 3 giây vàng → bật đèn đỏ sớm chặn dòng xe mới để xả sạch dòng xe cũ qua đường ray**, kèm chế độ so sánh song song Trước/Sau, bảng KPI đối chứng, và công cụ quay Video thuyết minh + chụp ảnh cho slide Figma/PowerPoint/Canva.

**Architecture:** Ứng dụng web tĩnh (Vite + TypeScript + HTML5 Canvas 2D) chia làm 2 lớp tách biệt: (1) **Lõi mô phỏng thuần hàm & tất định (`src/core/`)** chạy đồng bộ hai thế giới `BASELINE` (hiện trạng không dự báo tàu) và `SOLUTION` (dự báo tàu + đèn xả ray) trên cùng lịch sinh xe và cùng quỹ đạo tàu; (2) **Lớp hiển thị & xuất tư liệu (`src/ui/`)** vẽ Canvas 2D 60 FPS phong cách tối giản độ tương phản cao, điều khiển kịch bản/tham số trực tiếp, có *Chế độ Thuyết trình / Quay Video* xuất `.webm` (chuyển sang `.mp4` qua `ffmpeg`) và chụp `.png`.

**Tech Stack:** Node 24+, TypeScript 5 (strict), Vite 6, HTML5 Canvas 2D, Vitest 3 (`@vitest/coverage-v8`), `ffmpeg` (chuyển WebM → MP4 cho hồ sơ dự thi).

**Spec & Quyết định Thiết kế đã chốt:**
- Tài liệu gốc tham chiếu bối cảnh địa điểm & bài toán: [`un-tac-giao-thong/rail.md`](../un-tac-giao-thong/rail.md) và video minh họa [`un-tac-giao-thong/Van-Dien-xe-lon-re-trai.mp4`](../un-tac-giao-thong/Van-Dien-xe-lon-re-trai.mp4).
- Tiêu chí cuộc thi: [`AGENTS.md`](../AGENTS.md) và thể lệ nộp hồ sơ online (link sản phẩm, slide Figma/PowerPoint/Canva, video/ảnh chụp thuyết minh, mô tả lý do – vận hành – kết quả).
- **Delta (Điểm thay đổi đã thống nhất so với `rail.md` bản cũ):**
  1. **Chọn Hướng A (Web Demo tương tác + Video thuyết minh)** phục vụ nộp link trực tiếp, chưa cần quay CV thực địa hay dựng mạch đèn vật lý ở giai đoạn này.
  2. **Bỏ hoàn toàn cơ chế ước lượng chỗ trống trước rào ($L_{\text{trống}} < L_{\text{xe dài}}$).** Thay bằng cơ chế **dự đoán giờ tàu chạy tới (`T_ETA`)** để chủ động bật đèn đỏ sớm chặn dòng xe mới nạp vào đường ngang, tạo khoảng thời gian đệm **xả nốt dòng xe cũ thoát sạch qua đường ray**, làm trống phần đường phía trước rào chắn trước khi barie hạ.
  3. **Bắt buộc chu trình chuyển pha an toàn:** trước khi pha rẽ trái chuyển sang ĐỎ, luôn phải có **8 giây cuối xanh có đếm ngược (`08 → 01`)** kèm **3 giây đèn vàng (`03 → 01`)**.

## Global Constraints

- **An toàn chuyển pha (Bất biến cứng):** Mọi chuyển tiếp từ pha xanh sang pha đỏ của đèn rẽ trái đều bắt buộc đi qua đúng **`8.0s` pha xanh đếm ngược (`GREEN_COUNTDOWN`, hiển thị `08 → 01`)** rồi **`3.0s` pha vàng (`YELLOW`, hiển thị `03 → 01`)** trước khi vào pha đỏ (`totalTransitionSec = 11.0s`). Tuyệt đối không cắt xanh đột ngột, không bỏ đèn vàng, không nhảy lùi số đếm ngược.
- **Độc lập hạ tầng đường sắt & tủ đèn:** Tầng dự đoán tàu mô phỏng cơ chế không xâm lấn mạch an toàn đường sắt (cảm biến/camera thượng lưu đặt ngoài hành lang ray tính động `T_ETA = khoảng cách / vận tốc`, kèm tầng dự phòng bắt đèn/chuông tại nút); không can thiệp tủ đèn thật ngoài hiện trường.
- **Giữ thông trục chính:** Trong toàn bộ thời gian xả ray, đóng chắn và phục hồi, pha đi thẳng 2 chiều trên đường Ngọc Hồi luôn giữ **XANH**.
- **Hình học đặc thù Văn Điển:** Khoảng đệm từ rào chắn phía Đông (`x = 74m`) tới mép đường Ngọc Hồi (`x = 92m`) ngắn (`18m`), xe tải dài `12m` nếu dừng phía sau 1–2 xe cũ trước rào sẽ có đuôi xe nằm ngang làn đi thẳng ngược chiều (`x ∈ [92, 104]`).
- **Tất định & bất biến dữ liệu:** Mọi hàm trong `src/core/` là hàm thuần (*pure functions*), trả về state mới (không mutate in-place), dùng lịch sinh xe tất định để so sánh `BASELINE` vs `SOLUTION` công bằng 100%.
- **Phạm vi mã nguồn & chất lượng:** Mỗi file nguồn giữ gọn dưới 400 dòng, TypeScript strict không `any`, test coverage vùng `src/core/` đạt tối thiểu 80%.
- **Triển khai tĩnh:** `vite.config.ts` đặt `base: './'` để `npm run build` tạo thư mục `demo/dist/` tĩnh hoàn toàn, deploy được bằng 1 link HTTPS (GitHub Pages / Vercel / Cloudflare Pages) và không cần backend.
- **Không sửa đè `rail.md` trong lúc code demo:** Giữ nguyên [`un-tac-giao-thong/rail.md`](../un-tac-giao-thong/rail.md); mọi điểm cập nhật nội dung để khớp bản mô tả nộp form BTC được ghi riêng trong `demo/SUBMISSION_KIT.md`.

## Review Focus

1. **Hủy cảnh báo tàu dồn toa giữa lúc đang đếm ngược `8s` xanh:** Nếu đầu máy dồn toa ở ga Văn Điển dừng hoặc lùi khi đèn đang ở giây `04` của `GREEN_COUNTDOWN`, hệ thống **không được nhảy ngược về `GREEN_FREE`** (gây phanh gấp/tăng tốc bất ngờ); phải chạy trọn phần còn lại của `8s xanh → 3s vàng → ĐỎ tối thiểu 5s` rồi mới nhả xanh. *(Pin test: Task 3 — `test_shunting_cancel_mid_countdown_never_jumps_back`)*
2. **Kích hoạt muộn khi mất cảm biến từ xa (Fallback tại nút):** Khi tầng cảm biến thượng lưu mất tín hiệu và chuông đường ngang chỉ báo trước `10s` trước lúc barie hạ (`< 11s`), bộ điều khiển **vẫn không được rút ngắn `8s xanh` hay bỏ `3s vàng`**; chấp nhận cửa sổ xả ngắn hơn và ghi nhận trung thực trên KPI/HUD. *(Pin test: Task 3 — `test_late_fallback_still_enforces_8s_green_and_3s_yellow`)*
3. **Xe đã vượt vạch dừng lúc chuyển pha không bị đứng chết giữa làn đối diện:** Xe rẽ trái đã có đầu xe vượt qua vạch dừng (`y < stopLineY`) trước khi đèn sang ĐỎ phải tiếp tục di chuyển qua đường ray để thoát nút, không đứng khựng giữa làn ngược chiều Ngọc Hồi. *(Pin test: Task 4 — `test_committed_vehicle_past_stop_line_clears_instead_of_freezing`)*
4. **Rò rỉ trạng thái khi Reset / Đổi kịch bản và tính công bằng Trước–Sau:** Khi đổi giữa 4 kịch bản hoặc bấm Reset, `BASELINE` và `SOLUTION` phải khởi tạo lại hoàn toàn cùng một danh sách thời điểm sinh xe & cùng quỹ đạo tàu, không mang tồn dư KPI/xe từ lượt trước. *(Pin test: Task 5 — `test_reset_and_scenario_switch_preserve_apples_to_apples_determinism`)*
5. **Trình duyệt thiếu `MediaRecorder`/codec WebM hoặc màn hình nhỏ:** Trên trình duyệt không hỗ trợ ghi WebM (ví dụ Safari cũ), nút ghi video tự vô hiệu hóa kèm thông báo rõ trong khi nút chụp `.png` vẫn hoạt động; trên viewport hẹp (`< 960px`), hai khung Canvas tự xếp dọc không bị bẹp tỷ lệ. *(Pin test: Task 7 — `test_detect_recorder_support_handles_missing_mediarecorder_gracefully`)*

---

## File Structure

Bản demo Đèn Xả Ray nằm trong thư mục `demo/rail/` của repo:

| Đường dẫn | Trách nhiệm đơn lẻ |
|---|---|
| `demo/package.json`, `demo/tsconfig.json`, `demo/vite.config.ts`, `demo/index.html` | Cấu hình Vite 6, TypeScript strict, Vitest, điểm vào ứng dụng tĩnh (`base: './'`). |
| `demo/src/core/types.ts` | Toàn bộ kiểu dữ liệu bất biến (`readonly`) cho tàu, cảm biến dự báo, pha đèn, phương tiện, thế giới mô phỏng, KPI và cấu hình kịch bản. |
| `demo/src/core/geometry.ts` | Hằng số hình học nút Ngọc Hồi – Phan Trọng Tuệ – Đường sắt Văn Điển (`160m × 110m`), hàm nội suy quỹ đạo rẽ trái và hàm kiểm tra vùng ray / vùng cản làn đối diện. |
| `demo/src/core/trainPredictor.ts` | Mô phỏng chuyển động tàu (kể cả tàu dồn toa), trạng thái chuông/barie và bộ dự báo `T_ETA` 2 tầng (thượng lưu động + dự phòng chuông tại nút). |
| `demo/src/core/signalController.ts` | Máy trạng thái đèn tín hiệu rẽ trái thực thi cứng quy tắc `8s xanh đếm ngược + 3s vàng + ĐỎ xả ray + ĐỎ đóng chắn + phục hồi` và cơ chế fail-safe. |
| `demo/src/core/simulationEngine.ts` | Bộ mô phỏng vật lý bước thời gian cố định cho 3 dòng xe (`NB_LEFT`, `SB_STRAIGHT`, `NB_STRAIGHT`), quy tắc vượt vạch dừng, xếp hàng trước rào và chặn làn đối diện. |
| `demo/src/core/scenarios.ts` | Định nghĩa 4 kịch bản trình diễn tất định (`peak-standard`, `freight-vs-express`, `shunting-van-dien`, `sensor-outage-fallback`). |
| `demo/src/core/metrics.ts` | Bộ tính KPI bất biến (xe kẹt vùng ray lúc hạ chắn, giây chiều đi thẳng bị chặn, số xe đi thẳng dừng chờ, trễ trung bình làn rẽ trái, xác minh tối thiểu `8s xanh` & `3s vàng`). |
| `demo/src/core/comparisonRunner.ts` | Điều phối song song `baseline` và `solution` cùng bước thời gian, quản lý override tham số (tốc độ tàu, cửa sổ xả, thời gian phục hồi) và Reset sạch. |
| `demo/src/ui/phaseNarrator.ts` | Sinh tiêu đề pha, phụ đề thuyết minh tiếng Việt đồng bộ từng trạng thái và trạng thái thanh tiến trình 5 bước. |
| `demo/src/ui/canvasRenderer.ts` | Vẽ Canvas 2D 60 FPS (đường, ray, barie, đèn nháy đường ngang, tàu + nhãn `T_ETA`, xe tải 12m + vùng cản, cột đèn đi thẳng & mũi tên rẽ trái kèm số đếm ngược lớn). |
| `demo/src/ui/recorder.ts` | Phát hiện hỗ trợ `MediaRecorder`, quay clip `.webm` trực tiếp từ Canvas và xuất ảnh `.png` sắc nét cho slide. |
| `demo/src/ui/controls.ts` | Bảng điều khiển tương tác (chọn chế độ xem, 4 kịch bản, slider tham số, bảng KPI đối chiếu, nút Chế độ Quay Video). |
| `demo/src/styles/main.css` | Giao diện tối giản, bảng màu tương phản cao đồng bộ phong cách `Van-Dien-xe-lon-re-trai.mp4`, responsive cho màn hình rộng & hẹp, layout 16:9 cho Presentation Mode. |
| `demo/src/main.ts` | Nối vòng lặp `requestAnimationFrame` (fixed timestep accumulator `1/60s`) giữa `comparisonRunner`, `canvasRenderer`, `controls` và `recorder`. |
| `demo/scripts/webm-to-mp4.sh` | Script chạy `ffmpeg` chuyển file `.webm` xuất từ trình duyệt sang `.mp4` H.264 tương thích mọi máy BGK / PowerPoint / Canva. |
| `demo/README.md` | Hướng dẫn chạy local, test, build tĩnh và deploy lấy link HTTPS (GitHub Pages / Vercel / Cloudflare Pages). |
| `demo/SUBMISSION_KIT.md` | Kịch bản quay video thuyết minh 60–90 giây, danh sách ảnh chụp chèn slide Figma/PowerPoint/Canva, và bảng đối chiếu các điểm cập nhật so với `un-tac-giao-thong/rail.md`. |

---

### Task 1: Project Scaffolding, Domain Types & Văn Điển Geometry

**Files:**
- Create: `demo/package.json`
- Create: `demo/tsconfig.json`
- Create: `demo/vite.config.ts`
- Create: `demo/index.html`
- Create: `demo/src/core/types.ts`
- Create: `demo/src/core/geometry.ts`
- Test: `demo/tests/geometry.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - Types in `demo/src/core/types.ts`:
    - `LampState = 'GREEN_FREE' | 'GREEN_COUNTDOWN' | 'YELLOW' | 'RED_CLEARANCE' | 'RED_GATE_CLOSED' | 'RED_RECOVERY'`
    - `ControlMode = 'BASELINE' | 'SOLUTION'`
    - `ScenarioId = 'peak-standard' | 'freight-vs-express' | 'shunting-van-dien' | 'sensor-outage-fallback'`
    - `PredictionSource = 'UPSTREAM_SENSOR' | 'LOCAL_BELL_FALLBACK' | 'NONE'`
    - `PredictionStatus = 'CLEAR' | 'APPROACHING' | 'GATE_CLOSING' | 'TRAIN_PASSING' | 'CANCELLED_SHUNTING' | 'FALLBACK_LOCAL'`
    - `VehicleKind = 'car' | 'motorbike' | 'truck'`
    - `StreamId = 'NB_LEFT' | 'SB_STRAIGHT' | 'NB_STRAIGHT'`
    - `Pose2D`, `TrainState`, `PredictorConfig`, `PredictionOutput`, `BarrierState`, `SignalConfig`, `SignalState`, `Vehicle`, `WorldMetrics`, `ScenarioConfig`, `RuntimeParams`, `WorldState`, `ComparisonState`
  - Constants & functions in `demo/src/core/geometry.ts`:
    - `WORLD_GEOMETRY` (world `160 × 110`, Ngọc Hồi `x ∈ [92, 116]`, opposite lanes `x ∈ [92, 104]`, NB left lane `x = 107`, NB straight lane `x = 113`, stop line `y = 74`, railway centerline `x = 68`, east barrier `x = 74`, west barrier `x = 62`, Phan Trọng Tuệ `y ∈ [48, 62]`, left-turn total path length)
    - `sampleLeftTurnPose(distanceM: number): Pose2D`
    - `isVehicleInTrackZone(vehicle: Vehicle): boolean`
    - `isVehicleInBufferZone(vehicle: Vehicle): boolean`
    - `isVehicleBlockingOpposite(vehicle: Vehicle): boolean`

- [ ] **Step 1: Khởi tạo dự án Vite + TypeScript + Vitest trong `demo/`**

Tạo `demo/package.json` (scripts: `dev`, `build`, `preview`, `test`, `test:coverage`, `typecheck`), `demo/tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`), `demo/vite.config.ts` (`base: './'`, Vitest config với `environment: 'jsdom'`), `demo/index.html` (chứa `#app` và tiêu đề *"Đèn Xả Ray – Demo Dự báo Tàu & Xả Dòng Xe Nút Văn Điển"*). Chạy `git init` trong `demo/` và cài dependencies (`vite`, `typescript`, `vitest`, `@vitest/coverage-v8`, `jsdom`).

Run: `cd demo && npm install`
Expected: Cài đặt thành công, `node_modules` được tạo, không lỗi peer dependency.

- [ ] **Step 2: Định nghĩa toàn bộ kiểu bất biến trong `demo/src/core/types.ts`**

Khai báo đầy đủ các `type` và `readonly interface` nêu ở mục **Produces**. Giá trị mặc định cấu hình đèn tín hiệu phải chứa rõ:
- `greenCountdownSec: 8`
- `yellowSec: 3`
- `clearanceWindowSec: 24`
- `recoveryHoldSec: 6`
- `minRedAfterCancelSec: 5`
- `maxRedHoldSec: 240`

- [ ] **Step 3: Viết failing test cho hình học nút Văn Điển trong `demo/tests/geometry.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  WORLD_GEOMETRY,
  sampleLeftTurnPose,
  isVehicleInTrackZone,
  isVehicleBlockingOpposite,
} from '../src/core/geometry';
import type { Vehicle } from '../src/core/types';

describe('Van Dien intersection geometry', () => {
  it('keeps vehicle behind stop line vertically inside NB left lane without blocking opposite lanes', () => {
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.stopLineProgressM - 1);
    expect(pose.x).toBeCloseTo(107, 1);
    expect(pose.y).toBeGreaterThanOrEqual(WORLD_GEOMETRY.stopLineY);
    const truck: Vehicle = {
      id: 't1', kind: 'truck', stream: 'NB_LEFT',
      lengthM: 12, widthM: 2.6, progressM: WORLD_GEOMETRY.stopLineProgressM - 1,
      speedMps: 0, maxSpeedMps: 7, committed: false, waitedSec: 0, hasStopped: false,
      pose,
    };
    expect(isVehicleBlockingOpposite(truck)).toBe(false);
  });

  it('detects opposite-lane blockage when a 12m truck stops behind a queued car before east barrier', () => {
    // Nose stopped ~8m behind east barrier x=74 (around x=82..86), tail extends past x=92 into [92, 104]
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.eastBarrierProgressM - 9);
    const truck: Vehicle = {
      id: 't2', kind: 'truck', stream: 'NB_LEFT',
      lengthM: 12, widthM: 2.6, progressM: WORLD_GEOMETRY.eastBarrierProgressM - 9,
      speedMps: 0, maxSpeedMps: 7, committed: true, waitedSec: 4, hasStopped: true,
      pose,
    };
    expect(isVehicleBlockingOpposite(truck)).toBe(true);
  });

  it('detects vehicle inside railway track zone between x=62 and x=76', () => {
    const pose = sampleLeftTurnPose(WORLD_GEOMETRY.trackCenterProgressM);
    const car: Vehicle = {
      id: 'c1', kind: 'car', stream: 'NB_LEFT',
      lengthM: 4.5, widthM: 1.9, progressM: WORLD_GEOMETRY.trackCenterProgressM,
      speedMps: 2, maxSpeedMps: 9, committed: true, waitedSec: 0, hasStopped: false,
      pose,
    };
    expect(isVehicleInTrackZone(car)).toBe(true);
  });
});
```

- [ ] **Step 4: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/geometry.test.ts`
Expected: FAIL vì chưa có `src/core/geometry.ts`.

- [ ] **Step 5: Triển khai `demo/src/core/geometry.ts`**

Xây dựng tuyến đường rẽ trái gồm 3 đoạn mượt liên tục theo độ dài cung `distanceM`:
1. Đoạn thẳng lên vạch dừng Ngọc Hồi: `(107, 110) → (107, 74)` (`36m`, `stopLineProgressM = 36`).
2. Cung tròn phần tư góc rẽ trái từ `(107, 74)` bán kính `R = 15.5m` tâm `(91.5, 74)` tới `(91.5, 58.5)` (độ dài `π * 15.5 / 2 ≈ 24.35m`, đi cắt qua làn đối diện `x ∈ [92, 104]` và đổ đúng vào mép đường Phan Trọng Tuệ `y = 58.5m`).
3. Đoạn thẳng về phía Tây qua vùng đệm (`x = 91.5 → 74m`), qua đường ray (`x = 74 → 62m`, tâm ray `x = 68m`), tới biên trái (`x = 0m`).
Tính toán điểm mũi xe (`pose`) và điểm đuôi xe (`sampleLeftTurnPose(progressM - lengthM)`) cho `isVehicleInTrackZone`, `isVehicleInBufferZone` và `isVehicleBlockingOpposite` (true khi xe dừng hoặc bò `< 0.5 m/s` và bất kỳ điểm dọc thân xe nào nằm trong `x ∈ [92, 104]` và `y ∈ [50, 72]`).

- [ ] **Step 6: Chạy test và typecheck xác nhận PASS**

Run: `cd demo && npx vitest run tests/geometry.test.ts && npm run typecheck`
Expected: Tất cả 3 test PASS, typecheck exit 0.

- [ ] **Step 7: Commit Task 1**

```bash
cd demo && git add package.json tsconfig.json vite.config.ts index.html src/core/types.ts src/core/geometry.ts tests/geometry.test.ts && git commit -m "feat: scaffold demo project with core types and Van Dien geometry"
```

---

### Task 2: Two-Tier Train Arrival Predictor & Shunting Filter

**Files:**
- Create: `demo/src/core/trainPredictor.ts`
- Test: `demo/tests/trainPredictor.test.ts`

**Interfaces:**
- Consumes: `TrainState`, `PredictorConfig`, `PredictionOutput`, `BarrierState`, `ScenarioConfig` from `demo/src/core/types.ts`
- Produces in `demo/src/core/trainPredictor.ts`:
  - `DEFAULT_PREDICTOR_CONFIG: PredictorConfig` (`sensorADistanceM = 1200`, `sensorBDistanceM = 1000`, `bellLeadSec = 30`, `gateStartLeadSec = 20`, `gateClosedLeadSec = 12`, `gateOpenClearDistanceM = 40`, `shuntingStopTimeoutSec = 6`)
  - `createInitialTrain(scenario: ScenarioConfig): TrainState`
  - `stepTrainAndPredict(train: TrainState, dt: number, config: PredictorConfig): { train: TrainState; prediction: PredictionOutput; barrier: BarrierState }`

- [ ] **Step 1: Viết failing test cho dự báo `T_ETA`, lọc tàu dồn toa và tầng dự phòng tại nút trong `demo/tests/trainPredictor.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREDICTOR_CONFIG,
  stepTrainAndPredict,
} from '../src/core/trainPredictor';
import type { TrainState } from '../src/core/types';

describe('trainPredictor', () => {
  it('computes dynamic T_ETA from actual speed after passing upstream sensors', () => {
    const train: TrainState = {
      distanceToCrossingM: 900,
      speedMps: 15, // 54 km/h -> 60s to crossing, 40s to gate start
      trainLengthM: 120,
      sensorOnline: true,
      shuntingPlan: null,
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    const { prediction, barrier } = stepTrainAndPredict(train, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(prediction.source).toBe('UPSTREAM_SENSOR');
    expect(prediction.status).toBe('APPROACHING');
    expect(prediction.etaToTrainSec).toBeCloseTo(59.9, 1);
    expect(prediction.etaToGateStartSec).toBeCloseTo(39.9, 1);
    expect(barrier.phase).toBe('OPEN');
  });

  it('cancels approach alert when shunting locomotive stops/reverses for >= shuntingStopTimeoutSec', () => {
    let train: TrainState = {
      distanceToCrossingM: 860,
      speedMps: 5.5,
      trainLengthM: 40,
      sensorOnline: true,
      shuntingPlan: { stopAtDistanceM: 850, reverseSpeedMps: -3 },
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    let lastStatus = 'CLEAR';
    for (let i = 0; i < 120; i += 1) {
      const res = stepTrainAndPredict(train, 0.1, DEFAULT_PREDICTOR_CONFIG);
      train = res.train;
      lastStatus = res.prediction.status;
    }
    expect(lastStatus).toBe('CANCELLED_SHUNTING');
    expect(train.cancelledShunting).toBe(true);
  });

  it('falls back to local crossing bell at 30s lead when upstream sensor is offline', () => {
    const farTrain: TrainState = {
      distanceToCrossingM: 750, // 50s at 15 m/s -> outside 30s bell lead
      speedMps: 15,
      trainLengthM: 120,
      sensorOnline: false,
      shuntingPlan: null,
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    const farRes = stepTrainAndPredict(farTrain, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(farRes.prediction.source).toBe('NONE');
    expect(farRes.prediction.status).toBe('CLEAR');

    const nearTrain: TrainState = { ...farTrain, distanceToCrossingM: 420 }; // 28s <= 30s bell lead
    const nearRes = stepTrainAndPredict(nearTrain, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(nearRes.prediction.source).toBe('LOCAL_BELL_FALLBACK');
    expect(nearRes.prediction.status).toBe('FALLBACK_LOCAL');
    expect(nearRes.barrier.bellFlashing).toBe(true);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/trainPredictor.test.ts`
Expected: FAIL vì chưa có `src/core/trainPredictor.ts`.

- [ ] **Step 3: Triển khai `demo/src/core/trainPredictor.ts`**

Quy tắc tính toán thuần hàm (không mutate `train`):
- Cập nhật `distanceToCrossingM -= speedMps * dt`. Nếu có `shuntingPlan` và `distanceToCrossingM <= shuntingPlan.stopAtDistanceM`, giảm tốc về `0` rồi lùi với `shuntingPlan.reverseSpeedMps`.
- Theo dõi `stoppedOrReversingSec`: tăng `dt` khi `speedMps <= 0.5`; nếu `>= config.shuntingStopTimeoutSec`, đánh dấu `cancelledShunting = true` và xuất `status = 'CANCELLED_SHUNTING'`, `etaToTrainSec = null`, `etaToGateStartSec = null`.
- Tính `rawEtaSec = distanceToCrossingM / speedMps` khi `speedMps > 0.5 && distanceToCrossingM > 0`.
- Trạng thái barie `BarrierState` (`OPEN` / `LOWERING` / `CLOSED` / `RAISING`, `closeRatio ∈ [0, 1]`, `bellFlashing`):
  - Chuông nháy khi `rawEtaSec <= config.bellLeadSec` hoặc tàu đang đi qua giao cắt (`distanceToCrossingM <= 0 && distanceToCrossingM > -trainLengthM - config.gateOpenClearDistanceM`).
  - Barie hạ dần tuyến tính từ `rawEtaSec = 20s` về `12s` (`closeRatio: 0 → 1`), giữ kín trong lúc tàu đi qua, mở lên trong `5s` sau khi đuôi tàu thoát khỏi đường ngang (`distanceToCrossingM <= -trainLengthM - config.gateOpenClearDistanceM`).
- Dự báo đầu ra:
  - Nếu `sensorOnline` và tàu đã vào vùng cảm biến thượng lưu (`distanceToCrossingM <= config.sensorADistanceM`) và chưa bị hủy dồn toa: `source = 'UPSTREAM_SENSOR'`, `etaToTrainSec = rawEtaSec`, `etaToGateStartSec = Math.max(0, rawEtaSec - config.gateStartLeadSec)`.
  - Nếu `!sensorOnline`: chỉ kích hoạt khi chuông đường ngang nháy (`rawEtaSec <= config.bellLeadSec`), `source = 'LOCAL_BELL_FALLBACK'`, `status = 'FALLBACK_LOCAL'`.

- [ ] **Step 4: Chạy test xác nhận PASS**

Run: `cd demo && npx vitest run tests/trainPredictor.test.ts`
Expected: Tất cả 3 test PASS.

- [ ] **Step 5: Commit Task 2**

```bash
cd demo && git add src/core/trainPredictor.ts tests/trainPredictor.test.ts && git commit -m "feat: add two-tier train ETA predictor and shunting filter"
```

---

### Task 3: Safety-Invariant Left-Turn Signal Controller (`8s Green Countdown + 3s Yellow`)

**Files:**
- Create: `demo/src/core/signalController.ts`
- Test: `demo/tests/signalController.test.ts`

**Interfaces:**
- Consumes: `SignalConfig`, `SignalState`, `PredictionOutput`, `BarrierState`, `ControlMode`, `LampState` from `demo/src/core/types.ts`
- Produces in `demo/src/core/signalController.ts`:
  - `DEFAULT_SIGNAL_CONFIG: SignalConfig` (`greenCountdownSec = 8`, `yellowSec = 3`, `clearanceWindowSec = 24`, `recoveryHoldSec = 6`, `minRedAfterCancelSec = 5`, `maxRedHoldSec = 240`)
  - `createInitialSignal(config?: Partial<SignalConfig>): SignalState`
  - `stepSignalController(signal: SignalState, prediction: PredictionOutput, barrier: BarrierState, dt: number, config: SignalConfig, mode: ControlMode): SignalState`

- [ ] **Step 1: Viết failing test (bao gồm Pin Tests cho Review Focus #1 và #2) trong `demo/tests/signalController.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SIGNAL_CONFIG,
  createInitialSignal,
  stepSignalController,
} from '../src/core/signalController';
import type { BarrierState, PredictionOutput } from '../src/core/types';

const openBarrier: BarrierState = { phase: 'OPEN', closeRatio: 0, bellFlashing: false };
const closedBarrier: BarrierState = { phase: 'CLOSED', closeRatio: 1, bellFlashing: true };

describe('signalController safety invariants', () => {
  it('always runs 8s GREEN_COUNTDOWN then 3s YELLOW before RED_CLEARANCE', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const pred: PredictionOutput = {
      source: 'UPSTREAM_SENSOR',
      status: 'APPROACHING',
      etaToTrainSec: 54,
      etaToGateStartSec: 34, // <= 8 + 3 + 24 = 35s
    };

    const visited: string[] = [sig.leftTurnLamp];
    let greenCdTime = 0;
    let yellowTime = 0;
    for (let i = 0; i < 150; i += 1) {
      sig = stepSignalController(sig, pred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (visited[visited.length - 1] !== sig.leftTurnLamp) visited.push(sig.leftTurnLamp);
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') greenCdTime += 0.1;
      if (sig.leftTurnLamp === 'YELLOW') yellowTime += 0.1;
    }

    expect(visited).toEqual(['GREEN_FREE', 'GREEN_COUNTDOWN', 'YELLOW', 'RED_CLEARANCE']);
    expect(greenCdTime).toBeCloseTo(8.0, 1);
    expect(yellowTime).toBeCloseTo(3.0, 1);
    expect(sig.straightLamp).toBe('GREEN');
  });

  // Review Focus #1
  it('test_shunting_cancel_mid_countdown_never_jumps_back', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const approaching: PredictionOutput = {
      source: 'UPSTREAM_SENSOR', status: 'APPROACHING', etaToTrainSec: 50, etaToGateStartSec: 30,
    };
    const cancelled: PredictionOutput = {
      source: 'UPSTREAM_SENSOR', status: 'CANCELLED_SHUNTING', etaToTrainSec: null, etaToGateStartSec: null,
    };

    // Enter GREEN_COUNTDOWN and run 3s (remaining ~5s)
    for (let i = 0; i < 30; i += 1) {
      sig = stepSignalController(sig, approaching, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.leftTurnLamp).toBe('GREEN_COUNTDOWN');

    // Now shunting cancels alert mid-countdown: countdown MUST stay monotonic and pass YELLOW -> min RED -> GREEN_FREE
    let prevRemaining = sig.phaseRemainingSec;
    const transitions: string[] = [sig.leftTurnLamp];
    for (let i = 0; i < 160; i += 1) {
      sig = stepSignalController(sig, cancelled, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') {
        expect(sig.phaseRemainingSec).toBeLessThanOrEqual(prevRemaining + 1e-6);
        prevRemaining = sig.phaseRemainingSec;
      }
      if (transitions[transitions.length - 1] !== sig.leftTurnLamp) transitions.push(sig.leftTurnLamp);
    }
    expect(transitions).toEqual(['GREEN_COUNTDOWN', 'YELLOW', 'RED_CLEARANCE', 'GREEN_FREE']);
  });

  // Review Focus #2
  it('test_late_fallback_still_enforces_8s_green_and_3s_yellow', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const lateFallback: PredictionOutput = {
      source: 'LOCAL_BELL_FALLBACK', status: 'FALLBACK_LOCAL', etaToTrainSec: 25, etaToGateStartSec: 5,
    };
    const transitions: string[] = [sig.leftTurnLamp];
    let greenCd = 0;
    let yellow = 0;
    for (let i = 0; i < 130; i += 1) {
      const bar = i >= 50 ? closedBarrier : openBarrier;
      sig = stepSignalController(sig, lateFallback, bar, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
      if (sig.leftTurnLamp === 'GREEN_COUNTDOWN') greenCd += 0.1;
      if (sig.leftTurnLamp === 'YELLOW') yellow += 0.1;
      if (transitions[transitions.length - 1] !== sig.leftTurnLamp) transitions.push(sig.leftTurnLamp);
    }
    expect(transitions.slice(0, 3)).toEqual(['GREEN_FREE', 'GREEN_COUNTDOWN', 'YELLOW']);
    expect(greenCd).toBeCloseTo(8.0, 1);
    expect(yellow).toBeCloseTo(3.0, 1);
  });

  it('keeps BASELINE left-turn lamp permanently GREEN_FREE without rail preemption', () => {
    let sig = createInitialSignal(DEFAULT_SIGNAL_CONFIG);
    const pred: PredictionOutput = {
      source: 'UPSTREAM_SENSOR', status: 'APPROACHING', etaToTrainSec: 30, etaToGateStartSec: 10,
    };
    sig = stepSignalController(sig, pred, closedBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'BASELINE');
    expect(sig.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('holds RED_RECOVERY for recoveryHoldSec after barrier reopens before returning to GREEN_FREE', () => {
    let sig: ReturnType<typeof createInitialSignal> = {
      ...createInitialSignal(DEFAULT_SIGNAL_CONFIG),
      leftTurnLamp: 'RED_GATE_CLOSED',
      phaseElapsedSec: 20,
      phaseRemainingSec: 0,
      redTotalElapsedSec: 40,
    };
    const clearPred: PredictionOutput = {
      source: 'NONE', status: 'CLEAR', etaToTrainSec: null, etaToGateStartSec: null,
    };
    sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    expect(sig.leftTurnLamp).toBe('RED_RECOVERY');
    for (let i = 0; i < 65; i += 1) {
      sig = stepSignalController(sig, clearPred, openBarrier, 0.1, DEFAULT_SIGNAL_CONFIG, 'SOLUTION');
    }
    expect(sig.leftTurnLamp).toBe('GREEN_FREE');
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/signalController.test.ts`
Expected: FAIL vì chưa có `src/core/signalController.ts`.

- [ ] **Step 3: Triển khai `demo/src/core/signalController.ts`**

Xây dựng máy trạng thái thuần hàm:
- Nếu `mode === 'BASELINE'`: luôn giữ `leftTurnLamp: 'GREEN_FREE'`, `straightLamp: 'GREEN'` (mô phỏng nút đèn hiện trạng chưa liên kết dự báo tàu).
- Nếu `mode === 'SOLUTION'`:
  - Ngưỡng kích hoạt `triggerThresholdSec = config.greenCountdownSec + config.yellowSec + config.clearanceWindowSec` (mặc định `8 + 3 + 24 = 35s` trước khi cần chắn bắt đầu hạ).
  - `shouldPreempt = (prediction.etaToGateStartSec !== null && prediction.etaToGateStartSec <= triggerThresholdSec) || barrier.phase === 'LOWERING' || barrier.phase === 'CLOSED'`.
  - `GREEN_FREE`: nếu `shouldPreempt` → sang `GREEN_COUNTDOWN` với `phaseRemainingSec = config.greenCountdownSec` (`8.0s`).
  - `GREEN_COUNTDOWN`: giảm `phaseRemainingSec -= dt` đơn điệu bất kể `shouldPreempt` có đổi không; khi `<= 0` → sang `YELLOW` với `phaseRemainingSec = config.yellowSec` (`3.0s`), ghi nhận `completedGreenCountdownSec`.
  - `YELLOW`: giảm `phaseRemainingSec -= dt` đơn điệu; khi `<= 0` → sang `RED_GATE_CLOSED` (nếu barie đang hạ/đóng) hoặc `RED_CLEARANCE`, ghi nhận `completedYellowSec`.
  - `RED_CLEARANCE`: chuyển sang `RED_GATE_CLOSED` ngay khi `barrier.phase === 'LOWERING' || barrier.phase === 'CLOSED'`; nếu `!shouldPreempt` (ví dụ `CANCELLED_SHUNTING`) và `phaseElapsedSec >= config.minRedAfterCancelSec` → về `GREEN_FREE`; failsafe nếu `redTotalElapsedSec >= config.maxRedHoldSec` → đặt `failsafeTriggered = true` và về `GREEN_FREE`.
  - `RED_GATE_CLOSED`: khi `barrier.phase === 'OPEN'` và `!shouldPreempt` → sang `RED_RECOVERY` với `phaseRemainingSec = config.recoveryHoldSec` (nếu `recoveryHoldSec <= 0` về thẳng `GREEN_FREE`).
  - `RED_RECOVERY`: đếm ngược hết `recoveryHoldSec` → về `GREEN_FREE`.
  - `straightLamp` luôn là `'GREEN'`.

- [ ] **Step 4: Chạy test xác nhận PASS**

Run: `cd demo && npx vitest run tests/signalController.test.ts`
Expected: Tất cả 5 test PASS.

- [ ] **Step 5: Commit Task 3**

```bash
cd demo && git add src/core/signalController.ts tests/signalController.test.ts && git commit -m "feat: add safety-invariant signal controller with 8s green countdown and 3s yellow"
```

---

### Task 4: Traffic Physics Engine & Opposite-Lane Blocking Simulation

**Files:**
- Create: `demo/src/core/simulationEngine.ts`
- Test: `demo/tests/simulationEngine.test.ts`

**Interfaces:**
- Consumes:
  - `WORLD_GEOMETRY`, `sampleLeftTurnPose`, `isVehicleBlockingOpposite` from `demo/src/core/geometry.ts`
  - `createInitialTrain`, `stepTrainAndPredict`, `DEFAULT_PREDICTOR_CONFIG` from `demo/src/core/trainPredictor.ts`
  - `createInitialSignal`, `stepSignalController`, `DEFAULT_SIGNAL_CONFIG` from `demo/src/core/signalController.ts`
  - `WorldState`, `ScenarioConfig`, `ControlMode`, `Vehicle` from `demo/src/core/types.ts`
- Produces in `demo/src/core/simulationEngine.ts`:
  - `createInitialWorld(scenario: ScenarioConfig, mode: ControlMode): WorldState`
  - `stepWorld(world: WorldState, dt: number): WorldState`

- [ ] **Step 1: Viết failing test (bao gồm Pin Test cho Review Focus #3) trong `demo/tests/simulationEngine.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createInitialWorld, stepWorld } from '../src/core/simulationEngine';
import { WORLD_GEOMETRY } from '../src/core/geometry';
import type { ScenarioConfig } from '../src/core/types';

const minimalScenario: ScenarioConfig = {
  id: 'peak-standard',
  name: 'Test',
  description: 'Test scenario',
  durationSec: 90,
  trainStartDistanceM: 750,
  trainSpeedKmh: 54,
  trainLengthM: 120,
  sensorOnline: true,
  shuntingPlan: null,
  spawns: [
    { timeSec: 0, stream: 'NB_LEFT', kind: 'car' },
    { timeSec: 5, stream: 'NB_LEFT', kind: 'truck' },
    { timeSec: 8, stream: 'SB_STRAIGHT', kind: 'car', laneIndex: 0 },
  ],
};

describe('simulationEngine', () => {
  // Review Focus #3
  it('test_committed_vehicle_past_stop_line_clears_instead_of_freezing', () => {
    let world = createInitialWorld(minimalScenario, 'SOLUTION');
    // Force car past stop line while signal becomes RED_CLEARANCE and barrier is still OPEN
    const committedCar = {
      id: 'c-committed',
      kind: 'car' as const,
      stream: 'NB_LEFT' as const,
      lengthM: 4.5,
      widthM: 1.9,
      progressM: WORLD_GEOMETRY.stopLineProgressM + 4,
      speedMps: 6,
      maxSpeedMps: 9,
      committed: true,
      waitedSec: 0,
      hasStopped: false,
      pose: { x: 105, y: 70, headingRad: -Math.PI / 2 },
    };
    world = {
      ...world,
      vehicles: [committedCar],
      signal: { ...world.signal, leftTurnLamp: 'RED_CLEARANCE' },
    };

    for (let i = 0; i < 80; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const remaining = world.vehicles.find((v) => v.id === 'c-committed');
    // Must have cleared well past the west barrier (or exited the world)
    expect(remaining === undefined || remaining.progressM > WORLD_GEOMETRY.westBarrierProgressM + 10).toBe(true);
  });

  it('halts SB_STRAIGHT traffic when a stopped NB_LEFT truck protrudes into opposite lanes', () => {
    let world = createInitialWorld(
      { ...minimalScenario, trainStartDistanceM: 350, spawns: [] },
      'BASELINE',
    );
    // Place stopped truck right behind barrier so tail blocks x in [92, 104], and SB car approaching from y=25
    const blockingTruck = {
      id: 't-block', kind: 'truck' as const, stream: 'NB_LEFT' as const,
      lengthM: 12, widthM: 2.6,
      progressM: WORLD_GEOMETRY.eastBarrierProgressM - 9,
      speedMps: 0, maxSpeedMps: 7, committed: true, waitedSec: 2, hasStopped: true,
      pose: { x: 83, y: 58.5, headingRad: Math.PI },
    };
    const sbCar = {
      id: 'sb-1', kind: 'car' as const, stream: 'SB_STRAIGHT' as const,
      lengthM: 4.5, widthM: 1.9,
      progressM: 42, // approaching conflict zone y=[50, 72]
      speedMps: 9, maxSpeedMps: 10, committed: false, waitedSec: 0, hasStopped: false,
      pose: { x: 95, y: 42, headingRad: Math.PI / 2 },
    };
    world = {
      ...world,
      vehicles: [blockingTruck, sbCar],
      barrier: { phase: 'CLOSED', closeRatio: 1, bellFlashing: true },
    };

    for (let i = 0; i < 30; i += 1) {
      world = stepWorld(world, 0.1);
    }
    const updatedSb = world.vehicles.find((v) => v.id === 'sb-1');
    expect(updatedSb).toBeDefined();
    expect(updatedSb!.speedMps).toBeLessThan(0.5);
    expect(updatedSb!.pose.y).toBeLessThan(52);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/simulationEngine.test.ts`
Expected: FAIL vì chưa có `src/core/simulationEngine.ts`.

- [ ] **Step 3: Triển khai `demo/src/core/simulationEngine.ts`**

Mô hình vật lý theo làn (1D car-following IDM-rút-gọn mượt, tất định, bất biến):
- **Spawn tất định:** Tại mỗi bước `dt`, sinh các xe có `spawn.timeSec` rơi trong `(prevTime, nextTime]` (từ danh sách `scenario.spawns`).
- **Luồng `NB_LEFT`:**
  - Chướng ngại phía trước tính theo khoảng cách tối thiểu đến: (a) đuôi xe đi trước cùng luồng (`gap >= 2.2m`), (b) vạch dừng `stopLineProgressM` nếu `progressM <= stopLineProgressM` và đèn là `RED_*` (hoặc `YELLOW` khi khoảng cách tới vạch dừng lớn hơn quãng đường phanh an toàn `v² / (2 * decel)`), (c) barie phía Đông `eastBarrierProgressM - 1.5m` khi `barrier.phase !== 'OPEN'` và đầu xe chưa vượt qua barie phía Đông (`progressM <= eastBarrierProgressM`).
  - **Quy tắc chống đứng chết (Review Focus #3):** Xe có `progressM > stopLineProgressM` được đánh dấu `committed = true`, bỏ qua ràng buộc vạch dừng và tiếp tục chạy qua đường ray (chỉ dừng nếu barie đã hạ hoặc có xe chặn phía trước).
- **Luồng `SB_STRAIGHT` (2 làn `x = 95, 101`):**
  - Kiểm tra `anyOppositeBlocked = nbLeftVehicles.some(isVehicleBlockingOpposite)`. Nếu bị chặn, xe chưa đi qua `y = 50m` sẽ dừng trước `y = 48m` (hoặc sau xe phía trước) và đánh dấu `hasStopped = true`.
- **Luồng `NB_STRAIGHT` (`x = 113`):**
  - Chạy thẳng từ `y = 110 → 0`, luôn có pha xanh.
- Xóa xe đã ra khỏi biên thế giới (`progressM > exitProgressM`).

- [ ] **Step 4: Chạy test xác nhận PASS**

Run: `cd demo && npx vitest run tests/simulationEngine.test.ts`
Expected: Cả 2 test PASS.

- [ ] **Step 5: Commit Task 4**

```bash
cd demo && git add src/core/simulationEngine.ts tests/simulationEngine.test.ts && git commit -m "feat: add deterministic traffic physics engine with opposite-lane blocking"
```

---

### Task 5: 4 Scenarios, KPI Metrics & Dual-World Comparison Runner

**Files:**
- Create: `demo/src/core/scenarios.ts`
- Create: `demo/src/core/metrics.ts`
- Create: `demo/src/core/comparisonRunner.ts`
- Test: `demo/tests/comparisonRunner.test.ts`

**Interfaces:**
- Consumes:
  - `createInitialWorld`, `stepWorld` from `demo/src/core/simulationEngine.ts`
  - `isVehicleInTrackZone`, `isVehicleInBufferZone`, `isVehicleBlockingOpposite` from `demo/src/core/geometry.ts`
  - `ScenarioId`, `ScenarioConfig`, `RuntimeParams`, `WorldMetrics`, `WorldState`, `ComparisonState` from `demo/src/core/types.ts`
- Produces:
  - `demo/src/core/scenarios.ts`: `SCENARIOS: readonly ScenarioConfig[]`, `getScenario(id: ScenarioId): ScenarioConfig`
  - `demo/src/core/metrics.ts`: `createEmptyMetrics(): WorldMetrics`, `updateMetrics(metrics: WorldMetrics, prev: WorldState, next: WorldState, dt: number): WorldMetrics`
  - `demo/src/core/comparisonRunner.ts`: `createComparison(scenarioId: ScenarioId, overrides?: Partial<RuntimeParams>): ComparisonState`, `stepComparison(state: ComparisonState, dt: number): ComparisonState`

- [ ] **Step 1: Viết failing test kiểm chứng hiệu quả KPI của cả 4 kịch bản & Review Focus #4 trong `demo/tests/comparisonRunner.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createComparison, stepComparison } from '../src/core/comparisonRunner';

function runFullScenario(scenarioId: 'peak-standard' | 'freight-vs-express' | 'shunting-van-dien' | 'sensor-outage-fallback') {
  let state = createComparison(scenarioId);
  const dt = 0.05;
  const steps = Math.ceil(state.scenario.durationSec / dt);
  for (let i = 0; i < steps; i += 1) {
    state = stepComparison(state, dt);
  }
  return state;
}

describe('comparisonRunner and 4 demo scenarios', () => {
  it('peak-standard eliminates opposite-lane blockage and track traps compared to baseline', () => {
    const res = runFullScenario('peak-standard');
    expect(res.baselineMetrics.oppositeBlockedSec).toBeGreaterThan(10);
    expect(res.baselineMetrics.oppositeStoppedVehicles).toBeGreaterThanOrEqual(4);
    expect(res.solutionMetrics.oppositeBlockedSec).toBe(0);
    expect(res.solutionMetrics.vehiclesInTrackZoneAtGateClose).toBe(0);
    expect(res.solutionMetrics.vehiclesInBufferAtGateClose).toBe(0);
    expect(res.solutionMetrics.minGreenCountdownObservedSec).toBeCloseTo(8.0, 1);
    expect(res.solutionMetrics.minYellowObservedSec).toBeCloseTo(3.0, 1);
  });

  it('shunting-van-dien cancels red hold safely without keeping left-turn locked', () => {
    const res = runFullScenario('shunting-van-dien');
    expect(res.solution.prediction.status).toBe('CANCELLED_SHUNTING');
    expect(res.solution.signal.leftTurnLamp).toBe('GREEN_FREE');
  });

  it('sensor-outage-fallback uses local bell and still enforces 8s green + 3s yellow', () => {
    const res = runFullScenario('sensor-outage-fallback');
    expect(res.solutionMetrics.usedLocalFallback).toBe(true);
    expect(res.solutionMetrics.minGreenCountdownObservedSec).toBeCloseTo(8.0, 1);
    expect(res.solutionMetrics.minYellowObservedSec).toBeCloseTo(3.0, 1);
  });

  // Review Focus #4
  it('test_reset_and_scenario_switch_preserve_apples_to_apples_determinism', () => {
    const runA = runFullScenario('peak-standard');
    const runB = runFullScenario('peak-standard');
    expect(runA.baselineMetrics).toEqual(runB.baselineMetrics);
    expect(runA.solutionMetrics).toEqual(runB.solutionMetrics);
    expect(runA.baseline.spawnCount).toBe(runA.solution.spawnCount);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/comparisonRunner.test.ts`
Expected: FAIL vì chưa có `scenarios.ts`, `metrics.ts`, `comparisonRunner.ts`.

- [ ] **Step 3: Triển khai `demo/src/core/scenarios.ts`, `demo/src/core/metrics.ts`, `demo/src/core/comparisonRunner.ts`**

- **`scenarios.ts`:** Thiết kế thời điểm sinh xe & vị trí tàu ban đầu khớp toán học cho đúng 4 kịch bản:
  1. `peak-standard` (`durationSec = 105s`, tàu khách `54 km/h` = `15 m/s`, bắt đầu ở `1050m` → `T_ETA = 70s`, barie bắt đầu hạ ở `t = 50s`, mở xong ở `t = 85.7s`, hết phục hồi ở `t = 91.7s`): xe cũ (`car`, `motorbike`) sinh ở `t = 14s, 19s` (vượt vạch dừng trước `t = 26s` khi đèn ĐỎ bật và xả sạch qua ray trước `t = 35s`); xe mới (`car`, `car`, `truck 12m`) sinh ở `t = 38s, 41s, 44s` + dòng `SB_STRAIGHT` đều mỗi `3.5s` → **Hiện trạng**: 2 xe con dừng trước barie, xe tải `12m` dừng phía sau có đuôi chắn ngang làn đối diện `x ∈ [92, 104]` >15 giây; **Giải pháp**: tại `t = 15s` (`etaToGateStart = 35s`) chạy `8s xanh cuối + 3s vàng` → bật ĐỎ lúc `t = 26s`, xe cũ thoát sạch qua đường ray, 2 xe con + xe tải dừng gọn dọc làn rẽ trái (`25.4m < 36m`), chiều thẳng Ngọc Hồi dừng `0s`.
  2. `freight-vs-express` (`durationSec = 115s`, tàu hàng `32 km/h`, bắt đầu ở `780m` — kéo slider tốc độ `20–80 km/h` để chứng minh dự báo động `T_ETA = D / v`).
  3. `shunting-van-dien` (`durationSec = 45s`, đầu máy dồn toa `24 km/h` = `6.67 m/s`, bắt đầu ở `360m` → kích hoạt `GREEN_COUNTDOWN` ngay ở đầu kịch bản, rồi dừng tại `335m` ở `t ≈ 3.75s` và lùi `-3 m/s` về ga → sau `6s` bộ lọc phát `CANCELLED_SHUNTING`, đồng hồ vẫn hoàn tất an toàn `8s xanh → 3s vàng → 5s đỏ tối thiểu` rồi nhả xanh ở `t ≈ 16s`).
  4. `sensor-outage-fallback` (`durationSec = 85s`, `sensorOnline: false`, tàu khách `54 km/h`, bắt đầu ở `750m` → đến `t = 20s` khi `T_ETA = 30s`, chuông đường ngang nháy kích hoạt tầng dự phòng `LOCAL_BELL_FALLBACK`, vẫn tuân thủ cứng `8s xanh + 3s vàng` rồi ĐỎ).
- **`metrics.ts`:** Ghi nhận đúng thời điểm `barrier.phase` chuyển sang `'LOWERING'` (và `'CLOSED'`) để chốt `vehiclesInTrackZoneAtGateClose` và `vehiclesInBufferAtGateClose`; tích lũy `oppositeBlockedSec`, đếm `oppositeStoppedVehicles` (theo `Set` id xe duy nhất đã dừng), `leftTurnAvgDelaySec`, `minGreenCountdownObservedSec`, `minYellowObservedSec`, `usedLocalFallback`.
- **`comparisonRunner.ts`:** Bước đồng bộ `baseline` và `solution`, hỗ trợ override `trainSpeedKmh`, `clearanceWindowSec`, `recoveryHoldSec`.

- [ ] **Step 4: Chạy toàn bộ test suite & kiểm tra coverage `src/core/` ≥ 80%**

Run: `cd demo && npm run test:coverage`
Expected: Tất cả test PASS, line/branch coverage của `src/core/` đạt ≥ 80%.

- [ ] **Step 5: Commit Task 5**

```bash
cd demo && git add src/core/scenarios.ts src/core/metrics.ts src/core/comparisonRunner.ts tests/comparisonRunner.test.ts && git commit -m "feat: add 4 demo scenarios, KPI metrics, and lock-step comparison runner"
```

---

### Task 6: High-Contrast Canvas 2D Renderer & Vietnamese Phase Narrator

**Files:**
- Create: `demo/src/ui/phaseNarrator.ts`
- Create: `demo/src/ui/canvasRenderer.ts`
- Test: `demo/tests/phaseNarrator.test.ts`

**Interfaces:**
- Consumes: `WorldState`, `WorldMetrics`, `LampState` from `demo/src/core/types.ts`, `WORLD_GEOMETRY`, `isVehicleBlockingOpposite` from `demo/src/core/geometry.ts`
- Produces:
  - `demo/src/ui/phaseNarrator.ts`:
    - `PhaseNarration` (`phaseIndex: 0 | 1 | 2 | 3 | 4`, `badge: string`, `headline: string`, `subtitle: string`, `tone: 'neutral' | 'warning' | 'active' | 'danger' | 'success'`)
    - `describePhase(world: WorldState): PhaseNarration`
  - `demo/src/ui/canvasRenderer.ts`:
    - `RenderOptions` (`showZoneGuides: boolean`, `presentationMode: boolean`, `panelTitle: string`)
    - `renderWorldCanvas(ctx: CanvasRenderingContext2D, world: WorldState, metrics: WorldMetrics, width: number, height: number, options: RenderOptions): void`

- [ ] **Step 1: Viết failing test cho bộ diễn giải phụ đề tiếng Việt từng pha trong `demo/tests/phaseNarrator.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { describePhase } from '../src/ui/phaseNarrator';
import { createInitialWorld } from '../src/core/simulationEngine';
import { getScenario } from '../src/core/scenarios';

describe('phaseNarrator', () => {
  it('announces 8s green countdown and 3s yellow clearly in Vietnamese', () => {
    const base = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const greenCd = describePhase({
      ...base,
      signal: { ...base.signal, leftTurnLamp: 'GREEN_COUNTDOWN', phaseRemainingSec: 5.4 },
    });
    expect(greenCd.headline).toContain('8 giây cuối xanh');
    expect(greenCd.subtitle).toContain('6');

    const yellow = describePhase({
      ...base,
      signal: { ...base.signal, leftTurnLamp: 'YELLOW', phaseRemainingSec: 2.2 },
    });
    expect(yellow.headline).toContain('Đèn vàng');
  });

  it('highlights cleared track buffer during RED_CLEARANCE and blockage in BASELINE', () => {
    const sol = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const clearNarr = describePhase({
      ...sol,
      signal: { ...sol.signal, leftTurnLamp: 'RED_CLEARANCE', phaseElapsedSec: 10 },
    });
    expect(clearNarr.headline).toContain('Đỏ sớm');
    expect(clearNarr.subtitle).toContain('xả');
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/phaseNarrator.test.ts`
Expected: FAIL vì chưa có `src/ui/phaseNarrator.ts`.

- [ ] **Step 3: Triển khai `demo/src/ui/phaseNarrator.ts` và `demo/src/ui/canvasRenderer.ts`**

- **`phaseNarrator.ts`:** Map chính xác 5 trạng thái (`Bình thường` → `Báo trước 8s xanh + 3s vàng` → `Đỏ sớm: Xả dòng xe cũ qua ray` → `Đóng chắn: Trục Ngọc Hồi thông suốt` → `Mở chắn & Phục hồi`), kèm nhánh riêng cho `CANCELLED_SHUNTING`, `FALLBACK_LOCAL`, và cảnh báo khi `BASELINE` có xe tải chắn ngang làn ngược chiều.
- **`canvasRenderer.ts`:** Thiết kế thị giác sạch sẽ, đồng bộ bảng màu với [`Van-Dien-xe-lon-re-trai.mp4`](../un-tac-giao-thong/Van-Dien-xe-lon-re-trai.mp4):
  - Nền xanh lục đậm `#1c3129`, mặt đường nhựa `#424d4a`, vạch đứt vàng/trắng, nhãn đường **NGỌC HỒI (QL1A)** và **PHAN TRỌNG TUỆ (TL70)**, ray sắt + tà vẹt, cần chắn sọc đỏ-trắng xoay mượt theo `closeRatio`, đèn đường ngang nháy đỏ khi `bellFlashing`.
  - **Vùng xả ray (`x ∈ [62, 92]`):** Đường viền nét đứt nổi bật — chuyển xanh ngọc (*"VÙNG TRƯỚC RÀO ĐÃ TRỐNG"*) khi không còn xe lúc barie hạ, chuyển đỏ (*"CÒN XE TRONG VÙNG RAY / TRƯỚC RÀO"*) nếu vẫn kẹt xe.
  - **Cột đèn tín hiệu lớn & dễ đọc ngay trong 2 giây:** Vẽ rõ 2 mặt đèn tách biệt tại góc nút Ngọc Hồi:
    - Mặt **Đi thẳng** (mũi tên thẳng xanh sáng liên tục).
    - Mặt **Rẽ trái** (mũi tên rẽ trái `GREEN / YELLOW / RED`) kèm **đồng hồ số LED lớn**: chỉ hiện khi ở `GREEN_COUNTDOWN` (`08 → 01` màu xanh lá) và `YELLOW` (`03 → 01` màu vàng hổ phách) — không hiện số khi `GREEN_FREE` để chứng minh không bao giờ nhảy lùi số!
  - **Tàu hỏa & Thanh dự báo `T_ETA`:** Hiển thị tàu di chuyển dọc đường ray kèm thẻ nổi `Tàu tới sau: XXs` (hoặc `Dự phòng chuông tại nút` / `Hủy: Tàu dồn toa`).
  - **Xe tải `12m`** màu cam-vàng nổi bật (`#f59e0b`) có cabin + thùng rõ; khi `isVehicleBlockingOpposite(v)` vẽ đường chỉ chú thích màu đỏ *"Thùng xe chắn ngang chiều đi thẳng"*.

- [ ] **Step 4: Chạy test & typecheck xác nhận PASS**

Run: `cd demo && npx vitest run tests/phaseNarrator.test.ts && npm run typecheck`
Expected: PASS, typecheck exit 0.

- [ ] **Step 5: Commit Task 6**

```bash
cd demo && git add src/ui/phaseNarrator.ts src/ui/canvasRenderer.ts tests/phaseNarrator.test.ts && git commit -m "feat: add high-contrast Canvas 2D renderer and Vietnamese phase narrator"
```

---

### Task 7: Interactive Web App, Presentation Mode & Video/PNG Export

**Files:**
- Create: `demo/src/styles/main.css`
- Create: `demo/src/ui/recorder.ts`
- Create: `demo/src/ui/controls.ts`
- Create: `demo/src/main.ts`
- Test: `demo/tests/recorder.test.ts`

**Interfaces:**
- Consumes:
  - `createComparison`, `stepComparison` from `demo/src/core/comparisonRunner.ts`
  - `SCENARIOS` from `demo/src/core/scenarios.ts`
  - `renderWorldCanvas` from `demo/src/ui/canvasRenderer.ts`
  - `describePhase` from `demo/src/ui/phaseNarrator.ts`
- Produces:
  - `demo/src/ui/recorder.ts`: `detectRecorderSupport(win?: Partial<Window>): RecorderSupport`, `createCanvasRecorder(canvas: HTMLCanvasElement): CanvasRecorderHandle`, `exportCanvasPng(canvas: HTMLCanvasElement, filename: string): void`
  - `demo/src/ui/controls.ts`: `mountAppShell(root: HTMLElement, callbacks: AppCallbacks): AppShellHandle`
  - `demo/src/main.ts`: `bootstrapApp(root: HTMLElement): void`

- [ ] **Step 1: Viết failing test (bao gồm Pin Test cho Review Focus #5) trong `demo/tests/recorder.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { detectRecorderSupport } from '../src/ui/recorder';

describe('recorder capability detection', () => {
  // Review Focus #5
  it('test_detect_recorder_support_handles_missing_mediarecorder_gracefully', () => {
    const support = detectRecorderSupport({} as Window);
    expect(support.canRecordVideo).toBe(false);
    expect(support.mimeType).toBeNull();
    expect(support.reason).toContain('MediaRecorder');
  });

  it('selects preferred webm vp9/vp8 codec when MediaRecorder supports it', () => {
    const fakeWin = {
      MediaRecorder: {
        isTypeSupported: (mime: string) => mime === 'video/webm;codecs=vp8',
      },
    } as unknown as Window;
    const support = detectRecorderSupport(fakeWin);
    expect(support.canRecordVideo).toBe(true);
    expect(support.mimeType).toBe('video/webm;codecs=vp8');
  });
});
```

- [ ] **Step 2: Chạy test xác nhận FAIL**

Run: `cd demo && npx vitest run tests/recorder.test.ts`
Expected: FAIL vì chưa có `src/ui/recorder.ts`.

- [ ] **Step 3: Triển khai `demo/src/ui/recorder.ts`, `demo/src/ui/controls.ts`, `demo/src/styles/main.css`, và `demo/src/main.ts`**

- **`recorder.ts`:** Kiểm tra lần lượt `video/webm;codecs=vp9`, `video/webm;codecs=vp8`, `video/webm`; cung cấp bộ ghi hình trực tiếp từ Canvas tổng hợp (`captureStream(30)` → tải file `.webm`) và hàm chụp ảnh `.png` (`toDataURL('image/png')`).
- **`controls.ts` & `main.css`:**
  - Header gọn: tên đề tài **ĐÈN XẢ RAY — NÚT VĂN ĐIỂN**, nút chọn 3 chế độ xem (**Song song Trước / Sau**, **Chỉ Giải pháp**, **Chỉ Hiện trạng**), 4 nút kịch bản mẫu.
  - Sân khấu Canvas tổng hợp (vẽ 1 Canvas gộp 2 panel khi ở Split-view để quay video & chụp slide ra đúng 1 khung hình 16:9 đồng bộ!; tự chuyển sang xếp dọc nếu màn hình `< 960px` và scale đúng `window.devicePixelRatio`).
  - Thanh tiến trình 5 bước của Giải pháp (`Bình thường` → `8s xanh + 3s vàng` → `Đỏ sớm: Xả xe cũ` → `Đóng chắn` → `Phục hồi`) + phụ đề tiếng Việt lớn bên dưới.
  - **4 thẻ KPI đối chiếu trực tiếp (Hiện trạng → Giải pháp):**
    1. Xe còn trong vùng ray / trước rào lúc hạ chắn (`X → 0 xe`)
    2. Thời gian chiều đi thẳng bị thùng xe chắn (`Xs → 0s`)
    3. Số xe đi thẳng phải dừng chờ (`X → 0 xe`)
    4. Thời gian chờ TB làn rẽ trái Ngọc Hồi *(minh bạch đánh đổi chiều cùng hướng)* + huy hiệu xác minh an toàn (`✓ 8s xanh cuối + 3s vàng`).
  - Thanh điều khiển dưới cùng: Play/Pause, Reset, Tốc độ phát (`0.5x / 1x / 2x`), Sliders (`Tốc độ tàu 20–80 km/h`, `Cửa sổ xả ray 10–35s`, `Phục hồi sau mở chắn 0–12s`), nút **Chế độ Quay Video (16:9)**, **Ghi Video (.webm)** (tự disable kèm tooltip nếu trình duyệt không hỗ trợ), và **Chụp Slide (.png)**.
- **`main.ts`:** Vòng lặp fixed-timestep accumulator (`FIXED_DT = 1 / 60`, clamp frame delta `<= 0.1s` để chuyển tab không gây nhảy xe).

- [ ] **Step 4: Chạy toàn bộ test + production build kiểm tra không lỗi**

Run: `cd demo && npm test && npm run typecheck && npm run build`
Expected: Tất cả unit test PASS, typecheck exit 0, `demo/dist/index.html` build sạch không cảnh báo lỗi.

- [ ] **Step 5: Commit Task 7**

```bash
cd demo && git add src/ui/recorder.ts src/ui/controls.ts src/styles/main.css src/main.ts tests/recorder.test.ts && git commit -m "feat: add interactive split-view web UI, presentation mode, and video/PNG export"
```

---

### Task 8: Video Conversion Script, Static Deploy Guide & Contest Submission Kit

**Files:**
- Create: `demo/scripts/webm-to-mp4.sh`
- Create: `demo/README.md`
- Create: `demo/SUBMISSION_KIT.md`

**Interfaces:**
- Consumes: built static site in `demo/dist/`, exported `.webm` / `.png` from Task 7, original reference `un-tac-giao-thong/rail.md`
- Produces:
  - Executable CLI helper `demo/scripts/webm-to-mp4.sh <input.webm> [output.mp4]`
  - `demo/README.md` (run / test / build / deploy HTTPS link instructions)
  - `demo/SUBMISSION_KIT.md` (storyboard 60–90s, slide screenshot checklist, contest form alignment notes)

- [ ] **Step 1: Tạo script chuyển đổi video `demo/scripts/webm-to-mp4.sh`**

Script bash kiểm tra đầu vào, gọi `ffmpeg -y -i "$INPUT" -c:v libx264 -pix_fmt yuv420p -movflags +faststart -crf 18 "$OUTPUT"` để tạo MP4 chuẩn chạy mượt trên mọi trình duyệt, PowerPoint, Canva và Google Drive. Cấp quyền `chmod +x demo/scripts/webm-to-mp4.sh`.

Run: `bash -n demo/scripts/webm-to-mp4.sh`
Expected: Exit code 0 (không lỗi cú pháp).

- [ ] **Step 2: Viết `demo/README.md` và `demo/SUBMISSION_KIT.md`**

- **`demo/README.md`:** Lệnh chạy `npm run dev`, `npm test`, `npm run build`, và hướng dẫn 3 bước deploy miễn phí lên GitHub Pages / Vercel / Cloudflare Pages để lấy 1 link HTTPS sạch dán vào hồ sơ nộp BTC.
- **`demo/SUBMISSION_KIT.md`:**
  1. **Kịch bản quay Video thuyết minh 75 giây** từ Chế độ Quay Video (4 phân đoạn: 0–15s vấn đề nút Văn Điển trên khung Hiện trạng; 15–45s giải pháp dự báo `T_ETA` + `8s xanh + 3s vàng` + Đỏ sớm xả sạch dòng xe cũ trên khung Song song; 45–60s hai tình huống khó: tàu dồn toa tự hủy không nhảy số & mất cảm biến dự phòng tại nút; 60–75s tổng kết KPI đối chứng & thông điệp triển khai độc lập).
  2. **Bộ 5 ảnh chụp màn hình `.png` cần đưa vào slide Figma / PowerPoint / Canva** (tương ứng từng mục trong thể lệ nộp bài: Lý do ra đời, Kiến trúc dự báo 2 tầng, Quy tắc an toàn `8s xanh + 3s vàng`, So sánh Trước/Sau giờ cao điểm, Bảng KPI & lộ trình khảo sát thực tế Văn Điển).
  3. **Bảng đối chiếu 3 điểm điều chỉnh so với [`un-tac-giao-thong/rail.md`](../un-tac-giao-thong/rail.md)** (bỏ $L_{\text{trống}}$, chuyển sang dự báo `T_ETA` xả dòng cũ, bổ sung cứng `8s xanh + 3s vàng`) để người dự thi đồng bộ bản mô tả nộp form BTC mà không bị mâu thuẫn giữa văn bản và link demo.

- [ ] **Step 3: Kiểm tra tổng thể cuối cùng (End-to-End Smoke Check)**

Run: `cd demo && npm run test:coverage && npm run typecheck && npm run build && bash -n scripts/webm-to-mp4.sh`
Expected: Toàn bộ test PASS (coverage `src/core/` ≥ 80%), typecheck sạch, build `dist/` thành công, script hợp lệ.

- [ ] **Step 4: Commit Task 8**

```bash
cd demo && git add scripts/webm-to-mp4.sh README.md SUBMISSION_KIT.md && git commit -m "docs: add ffmpeg video script, deploy guide, and contest submission kit"
```
