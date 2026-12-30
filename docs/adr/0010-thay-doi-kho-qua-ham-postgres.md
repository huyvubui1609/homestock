# 0010. Thay đổi tồn kho chỉ qua hàm Postgres nguyên tử

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Một thao tác kho (nhập, dùng, mở, bỏ, kiểm kê, hoàn tác) phải cập nhật đồng thời nhiều bảng: `stock_lots`, `stock_movements`, `items.quantity` và danh sách mua tự động `shopping_list_items`. Nếu client tự thực hiện nhiều lệnh HTTP rời rạc qua PostgREST, mạng chập chờn hoặc hai người bấm cùng lúc sẽ làm lệch tổng lô với `items.quantity`, bỏ sót lịch sử hoặc trùng biến động.

## Quyết định

Cấm client sửa trực tiếp tồn kho. Mọi thay đổi kho phải đi qua 6 hàm PostgreSQL:
- `stock_purchase` (nhập hàng, tạo lô và tùy chọn gắn `purchase_id`)
- `stock_consume` (trừ theo thứ tự ưu tiên lô của ADR 0009)
- `stock_open` (tách lô và gán `opened_at`)
- `stock_discard` (bỏ bao bì hỏng/hết hạn)
- `stock_adjust` (kiểm kê theo số thực tế)
- `stock_undo` (hoàn tác)

Quy tắc thực thi trong mỗi hàm:
1. Kiểm tra vai trò người gọi ở đầu hàm qua `has_role()`.
2. Khóa dòng món bằng `SELECT ... FOR UPDATE` để tuần tự hóa các thao tác đồng thời trên cùng món.
3. Kiểm tra trùng lặp qua `client_op_id` (`UUID UNIQUE` trên `stock_movements`); nếu đã tồn tại thì trả kết quả cũ.
4. Sửa `stock_lots`, ghi dòng vào sổ cái `stock_movements`, cập nhật cache `items.quantity` (= tổng lô), và thêm/gỡ dòng tự động trong `shopping_list_items` trong **cùng một transaction**.

Các quy tắc dữ liệu liên quan:
- **`items.quantity` chỉ là cache đọc nhanh:** client không được `UPDATE` cột này (khóa bằng quyền cột/RLS và chỉ hàm kho được ghi).
- **Hoàn tác không xóa lịch sử:** `stock_undo` ghi một biến động ngược (`type = 'undo'`, `reverts_id` trỏ về biến động cũ) thay vì `DELETE` dòng cũ.
- **Giá nằm ở lô (`stock_lots.unit_price`):** giá thuộc từng lần mua, nên lịch sử giá và thống kê chi tiêu đọc từ `stock_lots` (kèm `purchases.total_paid` cho tổng hóa đơn thực trả).

## Các phương án đã cân nhắc

### Phương án A: Hàm Postgres nguyên tử + sổ cái `stock_movements` (được chọn)
- **Ưu điểm:** đảm bảo ACID tuyệt đối, chống race condition bằng `FOR UPDATE`, lịch sử luôn đầy đủ nhờ undo đảo chiều, giảm số round-trip khi mạng yếu.
- **Nhược điểm:** logic nghiệp vụ kho viết bằng PL/pgSQL, cần test kỹ bằng pgTAP và khó debug hơn TypeScript nếu không tách hàm rõ.

### Phương án B: Client ghi thẳng qua PostgREST / Supabase JS
- **Ưu điểm:** toàn bộ logic nằm ở TypeScript.
- **Nhược điểm:** không gom được nhiều bảng vào một transaction, không khóa dòng `FOR UPDATE`, dễ lệch `items.quantity` và không chống được client sửa bậy tồn kho.

### Phương án C: Chỉ ghi `stock_movements` và `SUM` mỗi lần đọc (không cache `items.quantity`)
- **Ưu điểm:** không bao giờ lệch cache.
- **Nhược điểm:** phải tính tổng ở mọi truy vấn danh sách kho và cảnh báo sắp hết hàng; không cần thiết khi đã có hàm Postgres cập nhật cache trong cùng transaction.

## Hệ quả

- **Tích cực:** `items.quantity` luôn khớp tổng `stock_lots.quantity`; mọi thay đổi đều truy vết được người thao tác và thời điểm; dữ liệu đủ cho tính năng dự đoán ngày hết hàng sau v1.0.
- **Tiêu cực:** cần bổ sung quy tắc cụ thể cho các biên ở M2/M3 (thu hồi quyền `UPDATE` trực tiếp trên `items.quantity`, cách gom `purchase_id` trong chế độ đi chợ, hành vi khi `restock_to` trống hoặc nhỏ hơn `min_quantity`).
- **Rủi ro:** khóa `FOR UPDATE` chỉ khóa theo từng món nên ít tranh chấp trong quy mô hộ gia đình, nhưng cần giữ thứ tự khóa cố định nếu có hàm thao tác nhiều món cùng lúc để tránh deadlock.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 6, 7)
- Multi-tenancy và RLS: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md)
- Quản lý lô và hạn sử dụng: [0009-quan-ly-lo-va-han-su-dung.md](./0009-quan-ly-lo-va-han-su-dung.md)
- Chiến lược mạng yếu: [0011-chien-luoc-mang-yeu.md](./0011-chien-luoc-mang-yeu.md)
- Bổ sung bởi: [ADR 0032](./0032-rang-buoc-unique-theo-nha.md), [ADR 0034](./0034-bao-ve-cot-items-bang-column-grant.md), [ADR 0035](./0035-quy-tac-kho-mua-sam-va-thong-bao.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Thu hồi `EXECUTE` trên mọi hàm `stock_*` khỏi `PUBLIC, anon`; chỉ cấp cho `authenticated` và luôn gọi `private.has_role()` trước khi tra `client_op_id` ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Thêm partial unique index `UNIQUE (household_id, reverts_id) WHERE reverts_id IS NOT NULL` và chặn hoàn tác dòng `undo` hoặc lô không đủ số lượng ([DB-01](../reviews/2026-12-30-supabase-security-review.md#db-01)).
- Với RPC thao tác nhiều món (ví dụ lưu hóa đơn đi chợ), luôn khóa `items` theo `ORDER BY id FOR UPDATE` và giữ transaction ngắn ([DB-04](../reviews/2026-12-30-supabase-security-review.md#db-04)).
- Thêm `CHECK` dấu cho `stock_movements.delta` theo `type` và `>= 0` cho giá/ngưỡng ([DB-06](../reviews/2026-12-30-supabase-security-review.md#db-06)).
