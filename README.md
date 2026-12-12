# Rút Gọn Link — Ứng dụng rút gọn liên kết cá nhân

Ứng dụng rút gọn link gọn nhẹ, giao diện tiếng Việt, chạy mượt ngay trên máy cá nhân (local) và sẵn sàng đưa lên mạng miễn phí bằng **Vercel + Upstash Redis**.

## Tính năng chính

- **Rút gọn link nhanh:** Tự động tạo đuôi ngắn ngẫu nhiên hoặc tự đặt đuôi dễ nhớ theo ý muốn (ví dụ: `/bao-cao`).
- **Quản lý danh sách:** Tìm kiếm, chỉnh sửa link đích/ghi chú, xóa link, sao chép nhanh chỉ với 1 bấm.
- **Tạo & tải mã QR:** Tự động sinh mã QR chất lượng cao cho từng link, hỗ trợ tải ảnh `.png`.
- **Đếm lượt bấm:** Tự động thống kê số lượt truy cập của từng link và link nổi bật nhất.
- **Tùy chọn mật khẩu:** Có thể bật mật khẩu bảo vệ trang quản lý bằng biến môi trường `ADMIN_PASSWORD`.

---

## 1. Chạy trên máy cá nhân (Local)

Khi chạy trên máy, dữ liệu được lưu trực tiếp vào file `data/links.json` trong thư mục dự án (không cần cài đặt cơ sở dữ liệu).

```bash
npm install
npm run dev
```

Sau đó mở trình duyệt và truy cập: `http://localhost:3000`

---

## 2. Đưa lên mạng miễn phí (Vercel + Upstash Redis)

Để gửi link ngắn cho người khác ở xa mở được, chị chỉ cần làm theo 3 bước sau:

1. **Đưa code lên GitHub:** Tạo một repository mới trên GitHub và push toàn bộ thư mục dự án này lên.
2. **Deploy lên Vercel:**
   - Truy cập [vercel.com](https://vercel.com), đăng nhập bằng GitHub và chọn **Add New... → Project** → chọn repository vừa tạo → bấm **Deploy**.
3. **Gắn Upstash Redis miễn phí để lưu link lâu dài:**
   - Trong trang quản lý project trên Vercel, vào tab **Storage** → chọn **Create Database** → chọn **Upstash Redis** (gói Free).
   - Kết nối database đó với project (Vercel sẽ tự động thêm biến `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN`).
   - *(Khuyên dùng khi lên mạng)* Vào **Settings → Environment Variables**, thêm biến `ADMIN_PASSWORD` với mật khẩu riêng của chị để người ngoài không vào sửa/xóa link được.
   - Bấm **Redeploy** ở tab Deployments để áp dụng.
