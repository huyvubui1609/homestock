# 0022. Sao lưu database hằng đêm bằng `supabase db dump` và mã hóa `age`

- **Trạng thái:** Superseded by [0036](./0036-pham-vi-sao-luu.md)
- **Ngày:** 2026-12-30

## Bối cảnh

Gói Supabase free **không bao gồm backup tự động**. Database của Kho Nhà chứa lịch sử tiêu dùng, hóa đơn, hạn sử dụng và cài đặt của cả gia đình; mất dữ liệu do lỗi migration hoặc thao tác nhầm là không chấp nhận được.

## Quyết định

Thiết lập một workflow **GitHub Actions chạy mỗi đêm**:
1. Chạy `supabase db dump` để xuất dữ liệu database production.
2. Mã hóa file dump bằng công cụ **`age`** (khóa công khai lưu trong secrets/config; khóa bí mật giữ ngoài repo).
3. Lưu bản mã hóa vào **Cloudflare R2** (gói free 10 GB) hoặc **GitHub Actions artifacts**.

Với ước tính 1–2 MB/năm/nhà, hạn mức R2 free 10 GB dư sức lưu trữ lịch sử backup trong thời gian rất dài.

## Các phương án đã cân nhắc

### Phương án A: `supabase db dump` + mã hóa `age` + Cloudflare R2/artifacts (được chọn)
- **Ưu điểm:** chi phí 0 USD, dữ liệu cá nhân được mã hóa trước khi lưu ra ngoài Supabase, không phụ thuộc vào nâng cấp gói Pro chỉ để có backup.
- **Nhược điểm:** phải tự bảo quản khóa bí mật `age` an toàn và tự định kỳ thử khôi phục (restore drill); không có point-in-time recovery (PITR) từng giây như gói trả phí.

### Phương án B: Nâng cấp Supabase Pro ngay từ đầu (~25 USD/tháng) để có backup sẵn
- **Ưu điểm:** quản lý tự động bởi Supabase.
- **Nhược điểm:** tốn chi phí định kỳ không cần thiết ở giai đoạn đầu khi chỉ có gia đình mình sử dụng và dung lượng chỉ vài MB.

### Phương án C: Lưu dump dạng rõ không mã hóa
- **Ưu điểm:** bớt một bước mã hóa/giải mã.
- **Nhược điểm:** file dump chứa email, thông tin nhà, lịch sử mua sắm và `notification_log`; nếu lộ bucket hoặc artifact sẽ lộ toàn bộ dữ liệu người dùng.

## Hệ quả

- **Tích cực:** có bản sao lưu độc lập hằng đêm đã mã hóa, giảm thiểu rủi ro mất dữ liệu trên gói free.
- **Tiêu cực:** cần theo dõi cảnh báo khi workflow backup ban đêm thất bại và giữ khóa giải mã `age` ngoài repo/CI.
- **Rủi ro:** backup có thể bị lỗi âm thầm hoặc không khôi phục được khi cần. Cách giảm thiểu: thử restore một bản dump lên local/staging ít nhất một lần trước mốc M5.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, 9, 10)
- Dùng Supabase làm backend: [0003-dung-supabase-lam-backend.md](./0003-dung-supabase-lam-backend.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- `supabase db dump` mặc định chỉ xuất schema (cần thêm `--data-only` và tùy chọn `--use-copy` để xuất dữ liệu), đồng thời bỏ qua `auth`/`storage`/`realtime` và không chứa file ảnh nhị phân trong Storage ([SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06)). Khai báo định nghĩa `pg_cron` (không chứa secret) trong SQL migration.
- Khi diễn tập khôi phục trước M5: xác minh giải mã `age` bằng khóa lưu ngoài máy dev, đối chiếu số dòng từng bảng chính và kiểm tra luồng đăng nhập sau khi restore.
