# 0019. Thông báo web push tổng hợp hằng ngày qua `pg_cron` và Edge Function

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Người dùng muốn được nhắc các món sắp hết hạn, đã hết hạn và sắp hết hàng nhưng không muốn bị làm phiền bởi nhiều thông báo lẻ tẻ suốt ngày. Múi giờ và giờ nhận thông báo là cấu hình của từng nhà (`households.timezone` mặc định `Asia/Ho_Chi_Minh`, `digest_hour` mặc định `8`), còn bật/tắt từng loại thông báo là sở thích riêng của từng người cho từng nhà.

## Quyết định

Gửi thông báo dạng **bản tin tổng hợp (digest) mỗi ngày một lần** qua Web Push:

- **Lập lịch và gửi:** dùng `pg_cron` kích hoạt Supabase Edge Function để quét các nhà đang đến giờ `digest_hour` theo `timezone` của nhà, gom các mục cần nhắc và gửi web push tới các thiết bị đã đăng ký.
- **Lưu đăng ký thiết bị:** bảng `push_subscriptions` theo `user_id` (`endpoint UNIQUE`, `p256dh`, `auth`, `user_agent`, `last_used_at`).
- **Tùy chọn cá nhân:** bảng `notification_prefs(user_id, household_id, expiry_soon, expired, low_stock, expiry_days_before DEFAULT 7)` cho phép từng người bật/tắt riêng từng loại thông báo cho từng nhà.
- **Chống gửi trùng:** bảng `notification_log(id, household_id, user_id, kind, ref_id, sent_on)` có ràng buộc `UNIQUE` để không nhắc lặp lại.
- **Giới hạn iOS:** chỉ hỏi quyền thông báo sau khi người dùng đã cài PWA vào Home Screen (yêu cầu iOS 16.4 trở lên).

## Các phương án đã cân nhắc

### Phương án A: Web push digest hằng ngày bằng `pg_cron` + Edge Function (được chọn)
- **Ưu điểm:** ít gây phiền, chạy hoàn toàn bên trong hạ tầng Supabase, hỗ trợ nhiều múi giờ nhà và tùy chọn riêng theo người × nhà, không tốn chi phí email hàng ngày.
- **Nhược điểm:** trên iOS chỉ chạy khi đã cài PWA (iOS 16.4+); phải tự quản lý subscription hết hạn (HTTP 410/404 từ push service) và khóa VAPID.

### Phương án B: Bắn thông báo tức thời mỗi khi có sự kiện
- **Ưu điểm:** cảnh báo ngay lúc chạm ngưỡng.
- **Nhược điểm:** dễ spam khi người dùng vừa kiểm kê hoặc bấm trừ nhiều món liên tiếp.

### Phương án C: Gửi nhắc nhở hằng ngày bằng email (Resend)
- **Ưu điểm:** không bị giới hạn iOS 16.4+ hay bước cài Home Screen.
- **Nhược điểm:** nhanh chạm hạn mức miễn phí 100 email/ngày của Resend khi số người dùng tăng, và ít hợp để nhắc việc vặt hằng ngày hơn push.

## Hệ quả

- **Tích cực:** người nhà nhận một thông báo gọn mỗi sáng đúng giờ đã chọn và không bị nhắc trùng.
- **Tiêu cực:** cần xác định rõ khóa `UNIQUE` của `notification_log` trước mốc M4 (đặc tả nêu "mỗi lô chỉ nhắc một lần cho mỗi mốc" trong khi schema có cột `sent_on`: nếu đưa `sent_on` vào unique thì có thể nhắc lại mỗi ngày).
- **Rủi ro:** khóa VAPID cần được lưu trong secrets của Supabase Edge Functions, tuyệt đối không commit vào repo; thiết bị đổi trình duyệt/xóa dữ liệu sẽ làm endpoint hết hạn và cần dọn dẹp.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 4, 5, 7)
- PWA và giới hạn iOS: [0002-xay-dung-dang-pwa.md](./0002-xay-dung-dang-pwa.md)
- Đóng gói PWA (`injectManifest`): [0015-dong-goi-pwa-inject-manifest.md](./0015-dong-goi-pwa-inject-manifest.md)
- Bổ sung bởi: [ADR 0035](./0035-quy-tac-kho-mua-sam-va-thong-bao.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Gọi Edge Function từ `pg_cron` qua `pg_net` (`net.http_post`), đọc `project_url` và khóa bí mật từ **Supabase Vault** (`vault.decrypted_secrets`), không gắn cứng khóa trong SQL ([SEC-07](../reviews/2026-12-30-supabase-security-review.md#sec-07)).
- Chạy cron mỗi giờ (`0 * * * *`, UTC) và lọc nhà theo `EXTRACT(HOUR FROM (now() AT TIME ZONE h.timezone)) = h.digest_hour`; xác thực caller ở đầu Edge Function; dọn `cron.job_run_details` định kỳ; kiểm tra lại thành viên còn trong `household_members` trước khi gửi.
- Thêm index đảo chiều `notification_prefs(household_id, user_id)` cho truy vấn digest ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)).
