# 0030. Chốt tên sản phẩm Kho Nhà và domain `khonha.app`

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

[ADR 0025](./0025-yeu-cau-domain-rieng.md) yêu cầu chốt domain riêng trước khi đưa người nhà cài PWA vì Resend SMTP cần xác minh DNS và PWA cô lập dữ liệu IndexedDB, phiên đăng nhập và quyền thông báo theo origin. Cần thống nhất tên sản phẩm, slug kỹ thuật và phương án mua domain để mở khóa cấu hình staging/production.

## Quyết định

- **Tên sản phẩm chính thức:** **Kho Nhà**.
- **Slug kỹ thuật** (dùng trong code, repo, package, bucket): `khonha`.
- **Domain chính:** mua **`khonha.app`** qua **Cloudflare Registrar** (nguồn: [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/)). Đuôi `.app` nằm trong danh sách HSTS preload nên bắt buộc HTTPS; không ảnh hưởng vì Cloudflare Pages luôn bật HTTPS.
- **Môi trường:** production dùng `khonha.app`, staging dùng `staging.khonha.app`.
- **Phương án dự phòng theo thứ tự:**
  1. `khonha.me` qua GitHub Student Pack (chỉ chọn khi giá gia hạn từ năm thứ hai chấp nhận được).
  2. Tên khác nếu cả hai phương án trên không còn trống.
- **Trình tự phụ thuộc:** M0 và M1 chạy với Supabase local, email OTP đi vào Mailpit/Inbucket của Supabase CLI nên chưa bị chặn bởi domain. Domain chỉ chặn cấu hình Resend thật và Google OAuth trên staging/production, và bắt buộc phải có trước khi đưa người nhà cài app (M5).
- **Việc người dùng tự thực hiện:** kiểm tra tình trạng còn trống và thanh toán mua domain.

## Các phương án đã cân nhắc

### Phương án A: `khonha.app` qua Cloudflare Registrar (được chọn)
- **Ưu điểm:** bán theo giá gốc, giá gia hạn bằng giá mua; DNS nằm sẵn trên Cloudflare cùng Pages nên dễ quản lý bản ghi Resend và HTTPS.
- **Nhược điểm:** cần trả phí mua và gia hạn hằng năm ngay từ năm đầu; bắt buộc kiểm tra còn trống trước khi mua.

### Phương án B: `khonha.me` qua GitHub Student Pack
- **Ưu điểm:** miễn phí năm đầu.
- **Nhược điểm:** giá gia hạn từ năm thứ hai cần kiểm tra trước vì có thể cao hơn giá gốc `.app` trên Cloudflare; chỉ giữ làm phương án dự phòng.

### Phương án C: Tiếp tục dùng tên tạm và `*.pages.dev`
- **Ưu điểm:** không tốn phí mua domain.
- **Nhược điểm:** không xác minh được Resend SMTP và gây rủi ro phải cài lại PWA, mất hàng đợi mutation khi đổi origin sau này (xem [ADR 0025](./0025-yeu-cau-domain-rieng.md)).

## Hệ quả

- **Tích cực:** chốt tên và slug giúp thống nhất tên repo, package, bucket và bản ghi DNS từ M0; không làm chậm M0–M1 khi chưa mua xong domain.
- **Tiêu cực:** phát sinh chi phí gia hạn domain hằng năm.
- **Rủi ro:** domain `khonha.app` có thể đã có người đăng ký khi kiểm tra mua. Cách giảm thiểu: áp dụng đúng thứ tự dự phòng đã chốt và bật nhắc gia hạn sớm.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 9, 11)
- Yêu cầu domain riêng: [0025-yeu-cau-domain-rieng.md](./0025-yeu-cau-domain-rieng.md)
- Hosting Cloudflare Pages: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
- Xác thực OTP qua Resend: [0012-xac-thuc-otp-va-google.md](./0012-xac-thuc-otp-va-google.md)
