# 0017. Nén ảnh trên client thành WebP và lưu trong bucket private

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Người dùng chụp ảnh món đồ trực tiếp từ điện thoại; ảnh gốc thường nặng vài MB. Gói Supabase Storage free chỉ có 1 GB dung lượng. Đồng thời, ảnh đồ dùng gia đình là dữ liệu riêng của từng nhà, không được truy cập công khai bằng URL đoán được.

## Quyết định

Xử lý và lưu trữ ảnh theo các quy tắc sau:

- **Nén phía client:** trước khi tải lên, nén ảnh ngay trên thiết bị về định dạng **WebP**, mục tiêu khoảng **100 KB/ảnh**. Với hạn mức Storage free 1 GB, hệ thống chứa được khoảng 10.000 ảnh.
- **Bucket private:** không bật public access cho bucket ảnh.
- **Quy ước đường dẫn:** `{household_id}/{item_id}.webp`.
- **Phân quyền Storage:** viết policy trên `storage.objects` kiểm tra tư cách thành viên (và vai trò phù hợp khi ghi/xóa) dựa trên tiền tố `household_id` của đường dẫn.

## Các phương án đã cân nhắc

### Phương án A: Nén WebP trên client + bucket private + path prefix policy (được chọn)
- **Ưu điểm:** tiết kiệm băng thông di động khi tải lên/xuống ở mạng yếu, tận dụng tối đa 1 GB free, không cần server xử lý ảnh, bảo mật cô lập theo từng nhà.
- **Nhược điểm:** ảnh nén trên máy cũ có thể tốn thời gian ngắn; phải dùng signed URL hoặc tải qua SDK có token thay vì thẻ `<img src="https://...">` public.

### Phương án B: Upload ảnh gốc rồi nén bằng server/Edge Function hoặc Image Transformation
- **Ưu điểm:** client gửi ít logic xử lý ảnh hơn.
- **Nhược điểm:** tốn băng thông upload mạng di động, nhanh hết dung lượng/quota biến đổi ảnh và tăng chi phí vận hành.

### Phương án C: Bucket public với tên file UUID
- **Ưu điểm:** trình duyệt cache và hiển thị trực tiếp URL không cần ký.
- **Nhược điểm:** bất kỳ ai có đường dẫn đều xem được ảnh không cần đăng nhập; vi phạm mô hình riêng tư đa nhà.

## Hệ quả

- **Tích cực:** chi phí lưu trữ bằng 0 trong thời gian dài, ảnh tải nhanh khi lướt kho, dữ liệu ảnh được bảo vệ ngang mức dữ liệu database.
- **Tiêu cực:** cần xử lý tải ảnh ngoại tuyến hoặc chờ upload nếu người dùng chụp ảnh lúc mất sóng, và cần fallback khi trình duyệt cũ không mã hóa WebP.
- **Rủi ro:** ghi đè cùng đường dẫn `{household_id}/{item_id}.webp` có thể gặp cache cũ ở phía trình duyệt nếu không gắn tham số phiên bản/updated_at hoặc cache-control phù hợp.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7)
- Multi-tenancy và RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Bổ sung bởi: [ADR 0036](./0036-backup-scope.md), [ADR 0037](./0037-account-and-household-deletion.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Cấu hình giới hạn ở `storage.buckets`: `file_size_limit` (ví dụ `524288` byte = 512 KB) và `allowed_mime_types = ARRAY['image/webp']` để client không vượt rào nén ảnh ([SEC-04](../reviews/2026-12-30-supabase-security-review.md#sec-04)).
- Trong policy `storage.objects`, kiểm tra regex `name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'` trước khi ép `::uuid` (chặn lỗi `22P02` và path traversal). Ghi đè ảnh (`upsert: true`) bắt buộc có đủ 3 policy `SELECT`, `INSERT` và `UPDATE` (`USING` + `WITH CHECK`).
