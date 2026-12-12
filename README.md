# Rút Gọn Link — Ứng dụng rút gọn liên kết cá nhân (Cloudflare Workers + KV)

Ứng dụng rút gọn link gọn nhẹ, giao diện tiếng Việt, chạy trên **Cloudflare Workers + Cloudflare KV** (miễn phí 100.000 lượt/ngày, chuyển hướng tức thì toàn cầu) và có thể chạy local để thử nghiệm.

- **Link đang chạy online:** https://short-link.mila-beam.workers.dev

## Tính năng chính

- **Rút gọn link nhanh:** Tự động tạo đuôi ngắn ngẫu nhiên hoặc tự đặt đuôi dễ nhớ theo ý muốn (ví dụ: `/bao-cao`).
- **Quản lý danh sách:** Tìm kiếm, chỉnh sửa link đích/ghi chú, xóa link, sao chép nhanh chỉ với 1 bấm.
- **Tạo & tải mã QR:** Tự động sinh mã QR chất lượng cao cho từng link, hỗ trợ tải ảnh `.png`.
- **Đếm lượt bấm:** Tự động thống kê số lượt truy cập của từng link và link nổi bật nhất.
- **Tùy chọn mật khẩu:** Có thể bật mật khẩu bảo vệ trang quản lý bằng secret `ADMIN_PASSWORD`.

---

## 1. Chạy thử trên máy cá nhân (Local)

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ được Wrangler in ra (mặc định `http://localhost:8787`).

---

## 2. Cập nhật lên Cloudflare Workers

Sau khi chỉnh sửa code, chạy lệnh sau để build và deploy bản mới lên Cloudflare:

```bash
npm run deploy
```

### Bật mật khẩu bảo vệ trang quản lý (khuyên dùng)

Để chỉ mình chị vào được trang tạo/sửa/xóa link (trong khi người ngoài vẫn bấm link rút gọn bình thường), chạy lệnh sau và nhập mật khẩu chị muốn:

```bash
npx wrangler secret put ADMIN_PASSWORD
```
