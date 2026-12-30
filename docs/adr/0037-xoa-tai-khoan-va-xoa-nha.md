# 0037. Cơ chế xóa nhà và xóa tài khoản

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

`PRODUCT_SPEC.md` mục 3 và [ADR 0004](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md) quy định quyền xóa nhà của `owner` và quy tắc xóa tài khoản, nhưng chưa chốt thời gian giữ trước khi xóa cứng và hành vi khóa ngoại khi xóa `auth.users` ([DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)). Nếu đặt sai `ON DELETE`, việc xóa tài khoản sẽ bị lỗi FK hoặc làm mất lịch sử kho của cả nhà.

## Quyết định

1. **Xóa nhà (`households`):**
   - Đặt `households.deleted_at = now()`; nhà biến mất ngay với mọi thành viên (vì `private.has_role()` lọc `deleted_at IS NULL`).
   - `owner` có thể khôi phục nhà trong vòng **30 ngày**.
   - Job `pg_cron` chạy hằng ngày xóa cứng các nhà đã quá 30 ngày kể từ `deleted_at` (cascade toàn bộ dữ liệu thuộc nhà) và xóa thư mục ảnh `{household_id}/` trong Storage.
2. **Xóa tài khoản (`auth.users`):**
   - Thực hiện qua **Edge Function** dùng `service_role`, sau khi kiểm tra quy tắc `owner` ở `PRODUCT_SPEC.md` mục 3 (nếu đang là `owner` của nhà còn thành viên khác thì bắt buộc chuyển quyền trước; nếu nhà chỉ có một mình thì xóa luôn nhà).
   - Các bảng dữ liệu cá nhân (`profiles`, `household_members`, `push_subscriptions`, `notification_prefs`) dùng `ON DELETE CASCADE` theo `auth.users`.
   - Các cột lịch sử/kiểm toán (`created_by`, `added_by`, `resolved_by`) và `persons.linked_user_id` dùng `ON DELETE SET NULL`. Lịch sử kho được giữ nguyên và giao diện hiển thị `"Thành viên đã rời"` khi cột người thao tác là `NULL`.

## Các phương án đã cân nhắc

### Phương án A: Xóa mềm nhà 30 ngày + `SET NULL` cho lịch sử khi xóa tài khoản (được chọn)
- **Ưu điểm:** chống xóa nhầm nhà với cửa sổ khôi phục 30 ngày; dọn sạch dữ liệu nhà sau hạn; xóa tài khoản không gây lỗi FK và không làm mất lịch sử biến động, hóa đơn của thành viên khác.
- **Nhược điểm:** cần thêm một job `pg_cron` dọn nhà quá hạn kèm bước xóa thư mục ảnh Storage (không tự xóa theo SQL cascade).

### Phương án B: Xóa cứng nhà ngay lập tức
- **Ưu điểm:** không cần giữ trạng thái chờ 30 ngày hay job dọn.
- **Nhược điểm:** chủ nhà bấm nhầm sẽ mất toàn bộ dữ liệu ngay mà không hoàn tác được.

### Phương án C: `ON DELETE CASCADE` hoặc `RESTRICT` cho các cột kiểm toán
- **Ưu điểm:** dùng mặc định FK đơn giản.
- **Nhược điểm:** `RESTRICT` chặn xóa tài khoản; `CASCADE` làm bay mất lịch sử biến động kho và hóa đơn của cả gia đình.

## Hệ quả

- **Tích cực:** quy trình xóa rõ ràng, bảo toàn lịch sử kho chung và dọn được file ảnh khi xóa nhà vĩnh viễn.
- **Tiêu cực:** cần test kỹ cả 3 luồng (xóa/khôi phục nhà, job quá 30 ngày, xóa tài khoản còn/không còn làm owner).
- **Rủi ro:** xóa `auth.users` không tự vô hiệu hóa ngay các JWT access token đang còn hạn; Edge Function cần thu hồi session trước khi xóa user.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 3, 7)
- Báo cáo rà soát: [DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)
- Bổ sung cho: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [0005-quy-uoc-database.md](./0005-quy-uoc-database.md)
- Storage ảnh: [0017-xu-ly-va-luu-tru-anh-san-pham.md](./0017-xu-ly-va-luu-tru-anh-san-pham.md)
