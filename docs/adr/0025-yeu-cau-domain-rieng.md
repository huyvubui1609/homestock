# 0025. Bắt buộc chốt domain riêng trước khi đưa người nhà dùng

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Có hai ràng buộc kỹ thuật gắn chặt với tên miền:
1. **Resend SMTP** chỉ gửi email đăng nhập (OTP 6 số) từ domain đã xác minh DNS.
2. **PWA gắn chặt với origin (scheme + domain + port):** dữ liệu IndexedDB, cache, trạng thái cài Home Screen, phiên đăng nhập và quyền thông báo web push đều cô lập theo origin. Đổi domain sau khi người nhà đã cài sẽ buộc tất cả mọi người cài lại app, đăng nhập lại, bật lại thông báo và làm mất các thao tác đang chờ gửi.

Ngoài ra, GitHub Student Pack tặng một domain `.me` qua Namecheap nhưng chỉ miễn phí **năm đầu**; từ năm thứ hai sẽ tính giá gia hạn thông thường.

## Quyết định

Chốt và mua/kích hoạt **domain riêng trước khi triển khai cho người nhà dùng** (trong giai đoạn phát triển nội bộ ở staging có thể dùng tạm subdomain preview/pages.dev cho giao diện, nhưng không mời người nhà cài app trên domain tạm).

Trước khi chọn đuôi domain:
- Kiểm tra trước **giá gia hạn từ năm thứ hai** (đặc biệt nếu dùng ưu đãi `.me` năm đầu của GitHub Student Pack).
- Có thể chuyển DNS của domain sang **Cloudflare (miễn phí)** để quản lý tập trung DNS cho cả Cloudflare Pages và bản ghi xác minh email Resend.

## Các phương án đã cân nhắc

### Phương án A: Chốt domain riêng ổn định từ trước khi rollout cho gia đình (được chọn)
- **Ưu điểm:** đảm bảo không phải cài lại PWA, giữ nguyên phiên/hàng đợi và xác minh được Resend SMTP để gửi OTP thật.
- **Nhược điểm:** phát sinh chi phí gia hạn domain hằng năm (sau năm đầu miễn phí nếu dùng ưu đãi) và cần chốt tên sản phẩm sớm.

### Phương án B: Dùng tạm domain `*.pages.dev` của Cloudflare rồi đổi sau
- **Ưu điểm:** không cần quyết định tên ngay.
- **Nhược điểm:** không xác minh được domain gửi email ở Resend; khi đổi sang domain riêng sau này, toàn bộ người dùng phải cài lại PWA, đăng nhập lại, cấp lại quyền push và có thể mất hàng đợi mutation chưa đồng bộ.

## Hệ quả

- **Tích cực:** người nhà chỉ cài đặt một lần, email OTP gửi từ địa chỉ chuyên nghiệp ít vào spam hơn.
- **Tiêu cực:** việc chốt tên sản phẩm và domain đang nằm trong danh sách câu hỏi mở (xem [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)) và là điều kiện chặn trước khi phát hành chính thức.
- **Rủi ro:** quên gia hạn domain năm thứ hai sẽ làm chết toàn bộ PWA, link mời và email OTP. Cách giảm thiểu: chọn domain có giá gia hạn hợp lý và bật nhắc gia hạn sớm.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 9, 11)
- PWA và giới hạn storage theo origin: [0002-xay-dung-dang-pwa.md](./0002-xay-dung-dang-pwa.md)
- Xác thực OTP qua Resend: [0012-xac-thuc-otp-va-google.md](./0012-xac-thuc-otp-va-google.md)
- Hosting Cloudflare Pages: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
- Câu hỏi mở: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
- Bổ sung bởi: [ADR 0030](./0030-ten-san-pham-va-domain.md)
