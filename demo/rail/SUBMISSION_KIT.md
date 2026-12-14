# Bộ Tư liệu Nộp Hồ sơ Dự thi — Đèn Xả Ray Văn Điển

Tài liệu hướng dẫn quay video thuyết minh, chụp ảnh chèn slide Figma / PowerPoint / Canva, và đồng bộ nội dung mô tả nộp Ban Tổ chức dựa trên Web Demo tại `demo/rail/`.

---

## 1. Kịch bản Quay Video Thuyết minh (75 giây, khung hình 16:9)

**Chuẩn bị trước khi bấm ghi:**
1. Chạy `cd demo/rail && npm run dev`, mở trên Chrome/Edge ở độ phân giải cửa sổ rộng (`>= 1280px`).
2. Bấm nút **Quay Video 16:9** (hoặc phím `P`) để bật khung 16:9 sạch trùng lặp với thanh pha, phụ đề tiếng Việt và bảng KPI đối chứng tích hợp ngay trong Canvas.
3. Chọn chế độ **Song song Trước / Sau**, bấm **Đặt lại** (`R`), sau đó bấm **Ghi .webm** trên thanh nổi và thực hiện theo 4 phân đoạn (hoặc dùng hàng nút **Nhảy tới mốc** để căn khung chụp `.png`):

| Thời lượng | Thao tác trên Demo | Lời thuyết minh / Nội dung cần nhấn mạnh |
|---|---|---|
| **00s – 15s** | Chạy kịch bản **1. Giờ cao điểm (Tàu khách 54 km/h)** (hoặc chuyển nhanh sang **Chỉ Hiện trạng** trong 5s đầu rồi quay về **Song song**). | Nêu bài toán 5 giây tại nút Ngọc Hồi – Phan Trọng Tuệ (ga Văn Điển): khoảng đệm trước rào chỉ 18m, khi chắn đóng, xe tải 12m rẽ trái dừng sau hàng chờ làm thùng xe chắn ngang 2 làn đi thẳng Ngọc Hồi. |
| **15s – 45s** | Để kịch bản **1. Giờ cao điểm** chạy qua mốc `t = 15s` → `t = 26s` → `t = 50s` → `t = 85.7s`. Chỉ trỏ vào cột đèn và vùng xanh ngọc trước rào. | Trình diễn cơ chế Giải pháp: cảm biến thượng lưu tính động $T_{\text{ETA}}$; đúng lúc chạy **8 giây cuối xanh có đếm ngược (`08 → 01`) + 3 giây vàng (`03 → 01`)**; bật **Đỏ sớm** chặn dòng xe mới trước vạch dừng để xả sạch xe cũ qua đường ray. Khi barie hạ, vùng đệm trống 100%, chiều đi thẳng Ngọc Hồi vẫn xanh và thông suốt. |
| **45s – 60s** | Chuyển sang kịch bản **3. Tàu dồn toa ga Văn Điển** (cho chạy 16s), sau đó chuyển nhanh sang **4. Mất cảm biến từ xa**. | Chứng minh 2 tình huống khó ngoài thực địa: (1) đầu máy dồn toa dừng/lùi được lọc hủy sau 6s nhưng đồng hồ vẫn hoàn tất an toàn `8s xanh → 3s vàng → 5s đỏ` trước khi nhả xanh, tuyệt đối không nhảy lùi số; (2) khi mất cảm biến thượng lưu, tầng dự phòng chuông tại nút vẫn kích hoạt và giữ nguyên `8s xanh + 3s vàng`. |
| **60s – 75s** | Tắt *Chế độ Quay Video* 2 giây cuối hoặc chuyển về bảng **4 thẻ KPI đối chiếu** của kịch bản 1. | Chốt KPI đối chứng: **0 xe kẹt vùng ray/đệm**, **0s chiều đi thẳng bị chắn**, giữ an toàn chuyển pha `8s + 3s`, và khẳng định mô hình triển khai độc lập (*Shadow Mode / ngoài hành lang ray*), không can thiệp tủ đèn hiện hữu hay mạch an toàn đường sắt. |

Sau khi bấm **Dừng & Lưu .webm**, chạy `./scripts/webm-to-mp4.sh <file.webm>` để chuyển sang `.mp4` chuẩn nộp BTC.

---

## 2. Bộ 5 Ảnh Chụp Màn hình (`.png`) cho Slide Figma / PowerPoint / Canva

Dùng nút **Chụp .png** (hoặc bấm **Nhảy tới mốc** trên thanh Timeline để nhảy thẳng tới từng thời điểm vàng):

1. **Slide 1 — Lý do ra đời (Hiện trạng tắc ngang):**
   - *Kịch bản:* **1. Giờ cao điểm**, chế độ **Chỉ Hiện trạng** (hoặc **Song song**), bấm mốc **Hạ chắn & Tàu qua** (`t ≈ 65s`) khi thẻ đỏ *"Thùng xe chắn ngang chiều đi thẳng"* trỏ thẳng vào xe tải 12m và đèn phanh đỏ của hàng xe Ngọc Hồi bật sáng.
2. **Slide 2 — Kiến trúc dự báo 2 tầng & Radar thượng lưu `1200m → 0m`:**
   - *Kịch bản:* **2. Tàu hàng chậm vs Tàu nhanh**, chế độ **Chỉ Giải pháp**, bấm mốc **8s xanh + 3s vàng** (`t ≈ 34s`) để thấy rõ thanh **Radar đường sắt thượng lưu (`1200m → Đường ngang`)**, vị trí tàu từ xa kèm `T_ETA`, tốc độ thực tế `32 km/h` và cột đèn đang đếm ngược `08 → 01`.
3. **Slide 3 — Bất biến an toàn chuyển pha (`8s xanh + 3s vàng`) & Lọc dồn toa:**
   - *Kịch bản:* **3. Tàu dồn toa ga Văn Điển**, bấm mốc **Dồn toa lùi ga** (`t ≈ 11.5s`) khi Radar đổi sang mũi tên vàng lùi ga (`Dồn toa lùi ga (Hủy)`) đồng thời đèn hoàn tất chu trình đỏ an toàn tối thiểu.
4. **Slide 4 — So sánh Trước / Sau khi barie đóng hoàn toàn:**
   - *Kịch bản:* **1. Giờ cao điểm**, chế độ **Song song Trước / Sau**, bật **Quay Video 16:9** (`P`) tại mốc **Hạ chắn & Tàu qua** (`t ≈ 65s`): bên trái hiện họa tiết gạch chéo đỏ cảnh báo kẹt vùng đệm + xe phanh đỏ đèn; bên phải viền đôi xanh *"VÙNG TRƯỚC RÀO ĐÃ TRỐNG"* cùng dải KPI đối chứng ngay đáy khung hình.
5. **Slide 5 — Bảng KPI Thanh So sánh Trước/Sau & Lộ trình Khảo sát:**
   - Chụp toàn trang ở cuối kịch bản **1. Giờ cao điểm** (`t = 105s`, thoát `16:9` bằng `Esc` để lộ đủ **4 thẻ KPI dạng thanh so sánh Trước/Sau** + badge giảm `100%` + huy hiệu xác minh `8s xanh + 3s vàng`), ghép cùng ảnh thực địa nút Văn Điển.

---

## 3. Bảng Đối chiếu Các Điểm Cập nhật so với `un-tac-giao-thong/rail.md`

> Lưu ý: Tài liệu [`../../un-tac-giao-thong/rail.md`](../../un-tac-giao-thong/rail.md) được giữ nguyên làm tư liệu gốc. Khi điền form mô tả nộp Ban Tổ chức, sử dụng 3 cập nhật dưới đây để **văn bản mô tả và link Web Demo khớp 100%**:

| Hạng mục | Bản cũ trong `rail.md` | Bản cập nhật khớp với Web Demo | Lý do điều chỉnh |
|---|---|---|---|
| **1. Cơ chế quyết định đóng pha rẽ trái** | Kết hợp báo tàu với ước lượng chỗ trống còn lại trước rào ($L_{\text{trống}} < L_{\text{xe dài}}$). | **Bỏ hoàn toàn $L_{\text{trống}}$.** Dùng **dự đoán thời điểm tàu chạy tới ($T_{\text{ETA}}$)** để chủ động bật Đỏ sớm chặn dòng xe mới nạp vào đường ngang, tạo khoảng đệm xả sạch dòng xe cũ thoát qua ray trước khi barie hạ. | Loại bỏ sai số đo độ dài hàng xe đang di chuyển/rẽ cong; đảm bảo trước khi chắn hạ không còn xe cũ hay xe mới kẹt trong khoang đệm 18m. |
| **2. Bất biến chuyển pha đèn tín hiệu** | Chỉ nêu *"chuyển pha đèn tín hiệu rẽ trái sang ĐỎ"* khi kích hoạt báo tàu. | Bắt buộc đi qua **8 giây cuối xanh có đếm ngược (`08 → 01`) + 3 giây đèn vàng (`03 → 01`)** trước khi bật ĐỎ (kể cả khi kích hoạt trễ qua tầng dự phòng chuông hoặc khi hủy tàu dồn toa giữa chừng). | Tuân thủ quy tắc an toàn giao thông ngoài thực tế: không cắt xanh đột ngột gây phanh gấp giữa nút, không nhảy lùi số đếm ngược. |
| **3. Phạm vi bản mẫu giai đoạn dự thi** | Đề cập chạy video thực địa kết hợp mô hình cột đèn vật lý (*Hardware-in-the-loop*). | Giai đoạn nộp vòng hồ sơ cung cấp **Web Demo tương tác 2D chạy trực tiếp qua link HTTPS + Video thuyết minh 75s + Bộ ảnh slide**, mô phỏng đầy đủ 2 tầng dự báo và kiểm chứng trên 4 kịch bản Văn Điển trước khi ra hiện trường đo 4 chỉ số khảo sát. | Giúp Ban Giám khảo trải nghiệm trực tiếp cơ chế trong 5 giây qua trình duyệt mà không phụ thuộc phần cứng hay thủ tục mở tủ đèn hiện trường. |
