# 0024. Giám sát lỗi runtime bằng Sentry gói free

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Sau khi người nhà cài PWA và dùng hằng ngày trên nhiều dòng điện thoại Android/iOS khác nhau, lỗi runtime (đặc biệt lỗi JS trên iOS WebKit, lỗi replay hàng đợi mạng yếu hoặc lỗi gọi RPC) khó tái hiện lại nếu không có công cụ ghi nhận tự động.

## Quyết định

Tích hợp **Sentry gói free** để thu thập và cảnh báo lỗi runtime ở frontend.

Không gửi thông tin nhạy cảm hoặc token bí mật trong payload lỗi (đặc biệt phải lọc/che URL `/join/<token>` và nội dung cá nhân nếu có).

## Các phương án đã cân nhắc

### Phương án A: Sentry gói free (được chọn)
- **Ưu điểm:** bắt lỗi tự động kèm stack trace (hỗ trợ source maps từ Vite), không tốn chi phí ban đầu, tích hợp tốt với React/TypeScript.
- **Nhược điểm:** tăng nhẹ dung lượng bundle client; cần cấu hình lọc dữ liệu nhạy cảm (PII/token mời) và cập nhật CSP `_headers` cho phép gửi sự kiện.

### Phương án B: Chỉ dựa vào phản hồi thủ công từ người nhà hoặc console log
- **Ưu điểm:** không thêm dependency và không cần CSP ngoại vi.
- **Nhược điểm:** không biết stack trace hay thiết bị nào gây lỗi, khó debug lỗi xảy ra trên iPhone không gắn máy tính.

### Phương án C: Tự dựng hệ thống thu thập lỗi (self-hosted Sentry / GlitchTip)
- **Ưu điểm:** toàn quyền sở hữu log.
- **Nhược điểm:** tốn chi phí server và công vận hành, đi ngược quyết định không tự vận hành backend server (ADR 0003).

## Hệ quả

- **Tích cực:** phát hiện nhanh lỗi sản xuất trên thiết bị thật của người nhà mà không tốn phí.
- **Tiêu cực:** cần quản lý upload source map hoặc dọn PII trong hook `beforeSend` của Sentry.
- **Rủi ro:** vô tình gửi token mời `/join/<token>` hoặc dữ liệu riêng tư ra bên thứ ba; cần cấu hình che đường dẫn trong `beforeSend` và nêu rõ việc dùng công cụ báo lỗi trong trang chính sách quyền riêng tư.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 8)
- Cơ chế lời mời: [0013-co-che-loi-moi-bang-hash-token.md](./0013-co-che-loi-moi-bang-hash-token.md)
- Hosting và CSP `_headers`: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
