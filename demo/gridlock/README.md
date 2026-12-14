# Đèn Biết Nhìn Xa — Mô phỏng Chống Khóa Cứng Nút Giao

Mô phỏng song song **Hiện trạng (đèn cố định)** và **Giải pháp Đèn Biết Nhìn Xa** trên cụm 2 nút giao liên tiếp (**Nút A → Nút B**):
cặp **camera đầu–cuối ≤ 50m** đo mật độ chiếm dụng diện tích (*Area Occupancy* $\rho_k$ trên 10 ô × 10m cho dòng xe máy phi làn) → tính áp lực trọng số vị trí **PWBP** ($\tilde{q} = \sum w_k \rho_k$) → thực thi bất biến chu kỳ **8s xanh (`08 → 01`, 3s cuối kích đỏ cắt đếm ngược 8s `08 → 01`) + 3s vàng (`03 → 01`) + 2s toàn đỏ (`02 → 01`)**, chặn dòng nạp mới đúng lúc và ưu tiên xả hạ lưu tại Nút B để giữ sạch 100% lòng Nút A.

## Giao diện & Tính năng

- **Light Mode & Bản đồ A/B Street ban ngày:** Nền `#FAF9F6`, card trắng bo `16px`, mỗi map demo được đóng khung bằng **viền đỏ `#D93025` bo góc `14px`** tách bạch với rãnh phân cách `12px`, hiển thị 2 nút giao ban ngày (vỉa hè, vạch zebra 4 nhánh, ô cấm dừng vàng lòng Nút A, xe máy 3 tiểu làn, xe con, xe buýt `10.5m` có đèn phanh đỏ, LED đôi `TRỤC | CẮT NGANG`) kèm dải **2 Camera đầu–cuối & 10 ô 10m**.
- **Điều khiển tối giản:**
  - Chế độ xem: `Song song` | `Giải pháp` | `Hiện trạng`.
  - Thanh tua thời gian tất định `MM:SS / MM:SS` trên 5 phân đoạn pha.
  - Cài đặt mô phỏng: **Bắt đầu mô phỏng**, **Dừng mô phỏng**, và **Tốc độ** (`0.5x` | `1x` | `2x`), phím tắt `Space`.
- **Đối chứng số liệu thực tế:** 4 KPI card với thanh so sánh Trước → Sau (`KHÓA NÚT`, `HÀNG CHỜ`, `LƯU THÔNG`, `AN TOÀN`).

## Chạy thử, Kiểm thử & Build tĩnh

```bash
cd demo/gridlock
npm install
npm run dev
```

Kiểm thử, đo coverage lõi mô phỏng (`src/core/`) và build tĩnh ra `demo/gridlock/dist/`:

```bash
cd demo/gridlock
npm run test:coverage
npm run typecheck
npm run build
```
