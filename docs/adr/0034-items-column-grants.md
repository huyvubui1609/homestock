# 0034. Bảo vệ cột nhạy cảm của `items` bằng column-level GRANT

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

[ADR 0010](./0010-stock-changes-via-postgres-functions.md) cấm client sửa trực tiếp `items.quantity`, và [ADR 0011](./0011-weak-network-strategy.md) yêu cầu optimistic concurrency theo cột `version`. Tuy nhiên, chưa chốt cơ chế kỹ thuật để chặn `authenticated` sửa `quantity`, `version`, `household_id`, `id`, hoặc `created_*` qua PostgREST ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).

## Quyết định

Áp dụng **column-level `GRANT UPDATE`** kết hợp trigger và kiểm tra `version` ở client:

1. Thu hồi quyền `UPDATE` toàn bảng trên `public.items` từ `authenticated`, rồi chỉ cấp `UPDATE` trên danh sách cột thông tin món được phép sửa.
2. Không cấp quyền sửa cho `quantity`, `version`, `household_id`, `id` và các cột `created_*`.
3. Tạo trigger `BEFORE UPDATE` trên `public.items` để tự động tăng `version = OLD.version + 1` và đặt `updated_at = now()`.
4. Client sửa thông tin món gửi kèm điều kiện `.eq('id', id).eq('version', v)`. Nếu không có dòng nào được cập nhật thì báo "Có người vừa sửa món này" và tải bản mới.

```sql
REVOKE UPDATE ON public.items FROM authenticated;

GRANT UPDATE (
  name, brand, size_value, size_unit, unit_label,
  category_id, location_id, min_quantity, restock_to,
  track_expiry, pao_days, barcode, image_path, note, archived_at
) ON public.items TO authenticated;
```

## Các phương án đã cân nhắc

### Phương án A: Column-level `GRANT UPDATE` + trigger `version` (được chọn)
- **Ưu điểm:** tận dụng trực tiếp cơ chế phân quyền chuẩn của PostgreSQL; chặn cả `quantity`, `version`, `household_id`, `id`, `created_*` ở tầng DB; giữ được luồng sửa thông tin món gọn qua Supabase JS mà không cần viết thêm RPC CRUD lớn.
- **Nhược điểm:** mỗi khi thêm cột mới vào `items` mà client được phép sửa, phải nhớ bổ sung cột đó vào `GRANT UPDATE`.

### Phương án B: Chặn mọi `UPDATE` trực tiếp trên `items`, buộc đi qua RPC
- **Ưu điểm:** kiểm soát tập trung toàn bộ logic cập nhật trong PL/pgSQL.
- **Nhược điểm:** phát sinh thêm RPC chỉ để sửa các trường metadata đơn giản và lặp lại validation đã có ở Zod/constraint.

## Hệ quả

- **Tích cực:** không client nào sửa lậu được tồn kho `quantity`, số phiên bản `version` hoặc chuyển món sang nhà khác bằng đổi `household_id`; phát hiện được xung đột sửa đồng thời nhờ kiểm tra `version`.
- **Tiêu cực:** cần test pgTAP khẳng định `UPDATE` các cột bị cấm trả lỗi permission denied và cần cập nhật `GRANT` khi mở rộng cột sửa được trên `items`.
- **Rủi ro:** câu lệnh `UPDATE ... WHERE id = ... AND version = ...` không tìm thấy dòng sẽ không ném lỗi SQL mà trả 0 dòng; client bắt buộc kiểm tra số dòng trả về (`.select()` và kiểm tra kết quả rỗng).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 6, 7)
- Báo cáo rà soát: [SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)
- Làm rõ cho: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md), [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
