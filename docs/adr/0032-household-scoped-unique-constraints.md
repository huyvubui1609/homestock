# 0032. Phạm vi ràng buộc `UNIQUE` theo nhà

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

[ADR 0004](./0004-multi-household-tenancy-and-rls.md) giữ 3 ngoại lệ cho quy tắc index bắt đầu bằng `household_id`. Bản rà soát bảo mật phát hiện `stock_movements.client_op_id UNIQUE` toàn cục có nguy cơ rò rỉ chéo nhà nếu tra trước khi kiểm tra `has_role()` ([SEC-01](../reviews/2026-12-30-supabase-security-review.md#sec-01)), và `shopping_list_items` dùng `UNIQUE (item_id)` chưa đưa `household_id` lên đầu ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)). Ngoài ra, món đã lưu trữ (`archived_at IS NOT NULL`) có thể xung đột `barcode` nếu thêm lại cùng mã vạch.

## Quyết định

Chuẩn hóa lại các ràng buộc `UNIQUE` theo phạm vi nhà:

1. **`stock_movements`:** thay unique toàn cục bằng `UNIQUE (household_id, client_op_id)`. Mọi RPC `stock_*` gọi `private.has_role(p_household_id, 'member')` trước khi tra `(household_id, client_op_id)`; nếu trùng thì trả lại kết quả cũ.
2. **`shopping_list_items`:** dùng partial unique index `UNIQUE (household_id, item_id) WHERE status = 'open'`.
3. **`items`:** dùng partial unique index `UNIQUE (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL` để lưu trữ món cũ không chặn việc thêm lại cùng mã vạch.
4. **Thu hẹp ngoại lệ index không bắt đầu bằng `household_id`:** chỉ còn hai ngoại lệ là `household_invites.token_hash` và `push_subscriptions.endpoint`.

```sql
ALTER TABLE public.stock_movements
  ADD CONSTRAINT stock_movements_hh_client_op_key
  UNIQUE (household_id, client_op_id);

CREATE UNIQUE INDEX shopping_list_items_hh_item_open_key
  ON public.shopping_list_items (household_id, item_id)
  WHERE status = 'open';

CREATE UNIQUE INDEX items_hh_barcode_active_key
  ON public.items (household_id, barcode)
  WHERE barcode IS NOT NULL AND archived_at IS NULL;
```

## Các phương án đã cân nhắc

### Phương án A: Đưa `household_id` đứng đầu và lọc `archived_at IS NULL` cho barcode (được chọn)
- **Ưu điểm:** loại bỏ nguy cơ IDOR do trùng `client_op_id` giữa hai nhà, khớp quy ước multi-tenancy và hỗ trợ trực tiếp truy vấn theo `household_id`; tránh kẹt mã vạch khi lưu trữ món cũ.
- **Nhược điểm:** cần sửa định nghĩa ràng buộc và test pgTAP tương ứng khi viết migration M2/M3.

### Phương án B: Giữ `UNIQUE (client_op_id)` toàn cục và `UNIQUE (item_id)`
- **Ưu điểm:** không đổi so với bản nháp ban đầu.
- **Nhược điểm:** vẫn tiềm ẩn rủi ro rò rỉ chéo nhà nếu hàm kho quên lọc `household_id` và giữ ngoại lệ không cần thiết khỏi quy ước của ADR 0004.

## Hệ quả

- **Tích cực:** cô lập chặt chẽ idempotency giữa các nhà, thu gọn danh sách ngoại lệ index xuống còn đúng 2 trường hợp bắt buộc, cho phép tái sử dụng barcode sau khi lưu trữ món cũ.
- **Tiêu cực:** mọi RPC `stock_*` và truy vấn tra cứu `client_op_id` phải luôn truyền và lọc kèm `household_id`.
- **Rủi ro:** chưa khóa cứng trường hợp hai món đã khôi phục lại cùng `barcode`; nếu thêm chức năng khôi phục món cần kiểm tra xung đột unique trước khi bỏ `archived_at`.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7)
- Báo cáo rà soát: [SEC-01](../reviews/2026-12-30-supabase-security-review.md#sec-01), [SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)
- Bổ sung cho: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md), [0005-database-conventions.md](./0005-database-conventions.md), [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md), [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
