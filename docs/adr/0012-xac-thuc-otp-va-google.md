# 0012. Xác thực bằng email OTP 6 số và Google qua Resend SMTP

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

App chạy dưới dạng PWA trên cả Android và iOS. Trên iOS, PWA đã cài vào Home Screen có vùng lưu trữ tách riêng hoàn toàn với Safari. Ngoài ra, dự án không có tài khoản Apple Developer nên không dùng được Sign in with Apple. SMTP mặc định của Supabase chỉ gửi được 2 email/giờ và chỉ tới thành viên team dự án ([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)).

## Quyết định

Thiết kế cơ chế đăng nhập như sau:

- **Phương thức chính:** Email + mã **OTP 6 số**. Người dùng đọc mã từ ứng dụng mail và gõ trực tiếp vào PWA đã cài, không phụ thuộc trình duyệt mở link.
- **Phương thức phụ:** Đăng nhập bằng **Google**. Cần kiểm thử kỹ luồng redirect/OAuth trên PWA iOS đã cài ở mốc M1.
- **Không hỗ trợ Sign in with Apple** do không có tài khoản Apple Developer.
- **Không dùng magic link.**
- **Email SMTP riêng qua Resend:** cấu hình Resend làm SMTP cho Supabase Auth (gói free 100 email/ngày, 3.000 email/tháng theo [Resend docs](https://resend.com/docs/knowledge-base/account-quotas-and-limits)). Điều này bắt buộc phải có domain riêng đã xác minh trước khi mở cho người nhà (xem ADR 0025).

## Các phương án đã cân nhắc

### Phương án A: Email + OTP 6 số (chính) và Google (phụ), gửi qua Resend (được chọn)
- **Ưu điểm:** hoạt động tin cậy trong PWA iOS đã cài (không rời khỏi vùng lưu trữ của app), không cần nhớ mật khẩu, hạn mức Resend đủ lớn cho nhiều gia đình.
- **Nhược điểm:** cần xác minh domain trên Resend; luồng Google OAuth trên standalone iOS vẫn cần kiểm tra kỹ.

### Phương án B: Magic link qua email
- **Ưu điểm:** chỉ cần bấm link thay vì gõ 6 chữ số.
- **Nhược điểm:** trên iOS, bấm link trong email mở Safari thay vì PWA đã cài. Phiên đăng nhập bị lưu ở Safari nên người dùng quay lại app vẫn chưa đăng nhập.

### Phương án C: Mật khẩu truyền thống
- **Ưu điểm:** không tốn email đăng nhập mỗi lần vào.
- **Nhược điểm:** tăng ma sát onboarding với người lớn tuổi trong gia đình, vẫn phải xây luồng quên mật khẩu gửi email qua SMTP.

### Phương án D: Sign in with Apple / SMTP mặc định của Supabase
- **Ưu điểm:** quen thuộc với người dùng iPhone / không cần cấu hình thêm.
- **Nhược điểm:** Sign in with Apple đòi hỏi tài khoản Apple Developer; SMTP mặc định của Supabase giới hạn 2 email/giờ và chỉ gửi nội bộ team, không dùng được cho người nhà.

## Hệ quả

- **Tích cực:** đăng nhập ổn định trên iOS PWA, không phải lưu hay băm mật khẩu người dùng, chi phí email bằng 0 ở giai đoạn đầu.
- **Tiêu cực:** cần cấu hình DNS (SPF/DKIM) cho Resend trước khi test gửi cho người nhà.
- **Rủi ro:** email OTP có thể vào thư mục Spam nếu domain chưa cấu hình DNS đúng hoặc gửi dồn. Cách giảm thiểu: xác minh đầy đủ bản ghi DNS Resend trên domain riêng và giữ nội dung email ngắn gọn.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 4, 8, 9)
- PWA và giới hạn iOS: [0002-xay-dung-dang-pwa.md](./0002-xay-dung-dang-pwa.md)
- Yêu cầu domain riêng: [0025-yeu-cau-domain-rieng.md](./0025-yeu-cau-domain-rieng.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Khai báo `Site URL` chính xác (không wildcard) và `Redirect URLs` allow-list hẹp cho Google OAuth; tránh wildcard rộng kiểu `https://*.pages.dev/**` ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09)).
- UI gửi lại OTP cần đếm ngược 60 giây (mặc định Supabase Auth giới hạn 1 yêu cầu/60s mỗi user và 30 yêu cầu/5 phút mỗi IP). Khi xóa user, cần thu hồi session/JWT trước vì xóa user không tự vô hiệu hóa access token còn hạn ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09), [DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)).
