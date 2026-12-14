# Thiết kế: Đồng bộ Đếm ngược Đèn Xanh (3s cuối) – Đèn Đỏ Đường Cắt (8s) & Viền Đỏ Bo Góc Từng Map Demo

**Ngày:** 2026-11-20  
**Phạm vi:** `demo/gridlock/` (tín hiệu `3s → 8s` + khung viền đỏ bo góc) và đồng bộ khung viền đỏ bo góc sang `demo/rail/`  
**Trạng thái:** Đã được người dùng duyệt (**Cách 1** + **Phương án A**)

---

## 1. Mục tiêu & Lý do (Intent & Why)

Trong hệ thống đèn tín hiệu thích ứng (*Đèn Biết Nhìn Xa*), thời lượng pha xanh có thể kéo dài hoặc cắt sớm theo áp lực PWBP nên đèn đỏ đường cắt không thể hiển thị tổng thời gian chờ ngay từ đầu pha (tránh nhảy lùi số gây vượt đèn đỏ sớm). Khi cập nhật bản demo `demo/gridlock/`, cần thể hiện trực quan đúng cơ chế vận hành ngoài thực địa:
1. **Đồng bộ đếm ngược hai hướng (Cách 1 — chỉ áp dụng cho `demo/gridlock/`):** Hướng đang xanh vẫn giữ bất biến **`8s` xanh đếm ngược (`08 → 01`)** rồi **`3s` vàng (`03 → 01`)** và bổ sung **`2s` toàn đỏ (`02 → 01`)** để quét sạch lòng nút trước khi hướng vuông góc bật xanh. Trong `5s` đầu của xanh đếm ngược (`08 → 04`), đèn đỏ đường cắt chỉ báo `ĐỎ` (chưa hiện số); đúng khoảnh khắc đèn xanh bước vào **3 giây cuối (`03 → 01`)**, đèn đỏ của đường cắt mới bắt đầu đếm ngược từ **`8` giây (`08 → 01`)** (`3s xanh cuối + 3s vàng + 2s toàn đỏ = 8s`) rồi chuyển xanh. *(Không áp dụng cho `demo/rail/` vì Đèn Xả Ray chỉ cắt mũi tên rẽ trái theo rào chắn đường sắt, không có đèn đỏ đường cắt luân phiên).*
2. **Phân tách trực quan từng bản đồ demo (Phương án A — áp dụng đồng bộ cho cả `demo/gridlock/` và `demo/rail/`):** Mỗi bản đồ demo (`Hiện trạng`, `Giải pháp`, kể cả khi xem đơn hoặc xem `Song song` ngang/dọc) được đóng khung bằng **viền đỏ `#D93025` bo góc** có khoảng hở tách bạch rõ ràng, và mọi viền khung trong giao diện/canvas đều bo góc đồng bộ.

---

## 2. Mục tiêu, Phi mục tiêu & Điều cấm (Goals / Non-Goals / Anti-Goals)

- **Goals:**
  - Thực thi bất biến chuyển pha **`8s xanh đếm ngược → 3s vàng → 2s toàn đỏ → xanh hướng cắt`** đồng nhất cho cả **Nút A & Nút B**, cả **2 chiều (`Trục ↔ Cắt`)**, và cả **2 chế độ (`BASELINE` & `SOLUTION`)** (kể cả chế độ fail-safe khi mất camera) trong `demo/gridlock/`.
  - Hiển thị đồng thời **2 ô LED bo góc độc lập** (`TRỤC` | `CẮT NGANG`) trên widget đèn tại Nút A và Nút B để người xem quan sát rõ khoảnh khắc `03` (xanh) kích hoạt `08` (đỏ).
  - Khung hóa từng map demo với viền đỏ `#D93025` (`2px`, bo góc `14px`) + khoảng đệm `10px` + rãnh phân cách `12px`, đồng thời bo góc mọi khung viền sắc cạnh còn lại trên canvas (`drawBoxAStatusOverlay`, `drawKeepClearBoxA`, thanh ô lưới 10m ở `demo/gridlock`; `drawZoneGuides` ở `demo/rail`) và bỏ đường viền đỏ phẳng trên đỉnh `.stage-card` ở cả hai demo.
- **Non-Goals:**
  - Không thay đổi lõi điều khiển đèn xả ray (`demo/rail/src/core/`).
  - Không thêm nút điều khiển mới, không thêm kịch bản mới, không đổi bảng màu Light Mode / A/B Street hay thuật toán PWBP đo 10 ô `10m`.
- **Anti-Goals (Điều làm tính năng thất bại dù code chạy được):**
  - Đồng hồ đỏ đường cắt nhảy lóe số `09` ở mốc `3.0s` do sai số dấu phẩy động `1/60s`, hoặc bật sớm khi đèn xanh vẫn đang ở `04`.
  - Đồng hồ đỏ đường cắt nhảy lùi hoặc tắt giữa chừng nếu áp lực PWBP hạ xuống trong lúc đang đếm ngược.
  - Phá vỡ kết quả đối chứng chính: `BASELINE` vẫn phải tái hiện rõ khóa cứng lòng nút A (`gridlockSec > 8s`), `SOLUTION` giữ `gridlockSec === 0` và `0` va chạm chéo.
  - Để lộ địa danh cụ thể (Hà Nội, Chùa Bộc, Tây Sơn...) hoặc có hai lớp viền đỏ chồng nhau gây rối mắt.

---

## 3. Ràng buộc (Constraints)

- Giữ nguyên kiến trúc 2 tầng thuần hàm/bất biến (`src/core/`) và UI Light Mode + A/B Street (`src/ui/`, `src/styles/`).
- TypeScript `strict` + `noUncheckedIndexedAccess`, không `any`, file nguồn `< 400` dòng, coverage `src/core/` ≥ `80%`, giữ tương phản WCAG 2.2 AA ≥ `4.5:1` và `prefers-reduced-motion`.
- Mọi chuyển đổi giây còn lại sang 2 chữ số LED dùng `Math.max(1, Math.ceil(sec - 1e-6))` và kẹp trong `[0, redPreGreenCountdownSec]`.

---

## 4. Các phương án đã cân nhắc & Lựa chọn

### Phần tín hiệu (Đã chốt: Cách 1)
- **Cách 1 (Đã chọn):** Giữ `8s` xanh đếm ngược như hồ sơ *Đèn Biết Nhìn Xa*, thêm `2s` toàn đỏ, kích hoạt đèn đỏ đường cắt đếm `08 → 01` đúng khi xanh vào `3s` cuối (`3 + 3 + 2 = 8s`). Bảo toàn chuẩn an toàn `8s xanh + 3s vàng` đã công bố.
- **Cách 2 (Loại):** Rút ngắn xanh đếm ngược còn `3s` (`03 → 01`). Nhanh hơn nhưng mâu thuẫn với tiêu chuẩn `8s` xanh đếm ngược trong tài liệu dự thi.

### Phần viền đỏ bo góc từng map demo (Đã chốt: Phương án A)
- **Phương án A (Đã chọn — Canvas-framed rounded panels trong `compositeRenderer.ts`):** Giữ nguyên 1 `<canvas>`, vẽ nền trắng `#FFFFFF`, thêm lề `10px` và rãnh phân cách `12px`, `clip` từng panel map theo `roundRect(..., 14)` rồi vẽ viền đỏ `#D93025` (`lineWidth = 2`, thụt vào `1px`) cho từng map (cả `Song song` ngang/dọc `< 960px` lẫn chế độ xem đơn). Không phá vỡ chữ ký `AppShellHandle.canvas`, `main.ts` và các test DOM hiện có.
- **Phương án B (Loại):** Tách thành 2 thẻ DOM `.map-card` + 2 `<canvas>` trong CSS Grid. Đòi hỏi sửa chữ ký `AppShellHandle`, `main.ts`, `controls.ts` và nhiều mock test DOM mà không mang lại khác biệt thị giác rõ rệt.

---

## 5. Quyết định đã chốt & Phần để lại cho người triển khai

- **Đã chốt:**
  - Hằng số cấu hình: `greenCountdownSec = 8`, `yellowSec = 3`, `allRedSec = 2`, `redPreGreenCountdownSec = 8` (mốc kích hoạt đỏ đường cắt suy ra `8 - 3 - 2 = 3s` cuối xanh).
  - Trường trạng thái mới trên `IntersectionSignalState`: `allRedNextAxis`, `mainRedCountdownSec`, `crossRedCountdownSec`, `completedAllRedSec`; trên `WorldMetrics`: `minAllRedObservedSec`.
  - Bố cục khung map: `PANEL_PAD_PX = 10`, `PANEL_GAP_PX = 12`, `PANEL_RADIUS_PX = 14`, `PANEL_BORDER_WIDTH_PX = 2`, màu viền `THEME_TOKENS.primaryRed` (`#D93025`).
- **Để lại cho bước kế hoạch & triển khai:**
  - Tách helper nội bộ trong `signalController.ts`, `canvasRenderer.ts`, `compositeRenderer.ts` sao cho mọi hàm `< 50` dòng, toàn bộ unit/integration tests pass và build `demo/gridlock/dist/` sạch.
