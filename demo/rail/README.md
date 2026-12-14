# Đèn Xả Ray — Mô phỏng Giao cắt Đường sắt

Mô phỏng song song **Hiện trạng** và **Giải pháp Đèn Xả Ray** tại nút giao T kết hợp đường ngang đường sắt:
dự báo giờ tàu tới `T_ETA` từ cảm biến thượng lưu → kích hoạt **8 giây cuối xanh có đếm ngược + 3 giây vàng chuyển tiếp** → chuyển **Đỏ sớm** để dòng xe cũ kịp xả sạch qua ray và khoảng đệm trước khi barie hạ, giữ thông suốt cho 2 chiều đi thẳng trên đường chính.

## Giao diện & Tính năng

- **Light Mode & Bản đồ A/B Street ban ngày:** Nền kem ấm `#FAF9F6`, card trắng bo `16px`, từng bản đồ demo (`Hiện trạng`, `Giải pháp`, cả chế độ xem đơn và `Song song` ngang/dọc) được đóng khung bằng viền đỏ `#D93025` bo góc `14px` tách biệt rõ ràng; bản đồ trực quan với vỉa hè, vạch qua đường zebra, vạch dẫn hướng rẽ trái, radar tàu thượng lưu `1200m → 0m` và vùng xả ray bo góc gạch chéo mù màu an toàn.
- **Điều khiển tối giản:**
  - Chế độ xem: `Song song` | `Giải pháp` | `Hiện trạng`.
  - Thanh tua thời gian `MM:SS / MM:SS` trực tiếp trên dải tiến trình pha.
  - Cài đặt mô phỏng: **Bắt đầu mô phỏng**, **Dừng mô phỏng**, và **Tốc độ** (`0.5x` | `1x` | `2x`), hỗ trợ phím tắt `Space`.
- **Đối chứng số liệu thực tế:** 4 KPI card với thanh so sánh Trước → Sau (`Vùng ray`, `Cản trở`, `Lưu thông`, `An toàn`).

## Chạy thử & Kiểm thử

```bash
cd demo/rail
npm install
npm run dev
```

Kiểm thử & build sản xuất:

```bash
cd demo/rail
npm run test:coverage
npm run typecheck
npm run build
```
