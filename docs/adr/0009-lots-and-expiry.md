# 0009. Quản lý lô và hạn sử dụng (bao gồm hạn sau khi mở nắp)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Nhiều đồ dùng gia đình (sữa công thức, mỹ phẩm, thuốc) có cả hạn sử dụng in trên bao bì lẫn thời hạn dùng sau khi mở nắp (PAO: ví dụ sữa công thức 21 ngày, mascara 90 ngày). Trong khi đó, các món khác (giấy vệ sinh, nước rửa chén) không cần theo dõi hạn. Nếu thiết kế hai luồng xử lý tách biệt (có lô và không lô), mọi hàm nhập/trừ/kiểm kê đều phải rẽ nhánh.

## Quyết định

Áp dụng một mô hình lô duy nhất trong bảng `stock_lots`:

- **Luôn có lô:** mọi số lượng tồn kho đều nằm trong `stock_lots`, kể cả với món không theo dõi hạn (khi đó `expiry_date` và `effective_expiry` là `NULL`). Giao diện ẩn chi tiết lô khi `items.track_expiry = false` để không làm rối người dùng.
- **Hạn hiệu lực (`effective_expiry`):** luôn bằng giá trị sớm hơn giữa hạn in trên bao bì và hạn sau khi mở nắp:
  `effective_expiry = min(expiry_date, opened_at + pao_days)` (chỉ tính thành phần nào khác `NULL`).
- **Tách lô khi "Mở 1 cái":** nếu đang mở 1 bao bì từ lô gồm 3 bao bì chưa mở, hàm `stock_open` tách thành lô 2 bao bì chưa mở (`opened_at = NULL`) và lô 1 bao bì đã mở (`opened_at` = thời điểm mở, tính lại `effective_expiry`).
- **Thứ tự trừ kho khi bấm nút −:**
  1. Lô đang mở trước (`opened_at IS NOT NULL`).
  2. Tiếp theo là lô có `effective_expiry` sớm nhất (`NULL` xếp cuối).
  3. Cuối cùng là lô có `purchased_at` sớm nhất (FIFO).
- **Index tối ưu nhắc hạn:** tạo partial index `(household_id, effective_expiry) WHERE quantity > 0`.

## Các phương án đã cân nhắc

### Phương án A: Luôn dùng bảng `stock_lots` cho mọi món (được chọn)
- **Ưu điểm:** logic kho chỉ có một đường duy nhất; thống nhất lưu giá, hãng, dung tích, cửa hàng theo từng lần mua; bật `track_expiry` sau này không phải migrate dữ liệu.
- **Nhược điểm:** tạo thêm một dòng lô ngay cả cho món đơn giản không có hạn.

### Phương án B: Chỉ tạo lô khi `track_expiry = true`
- **Ưu điểm:** ít dòng hơn trong `stock_lots`.
- **Nhược điểm:** mọi hàm `stock_purchase`, `stock_consume`, `stock_adjust`, `stock_undo` và báo cáo giá đều phải viết 2 nhánh riêng, dễ phát sinh bug.

### Phương án C: Lưu trực tiếp `expiry_date` trên bảng `items`
- **Ưu điểm:** không cần bảng lô.
- **Nhược điểm:** không theo dõi được nhiều chai mua ở các thời điểm khác nhau có hạn khác nhau hoặc trạng thái "đã mở 1 chai, còn 2 chai nguyên".

## Hệ quả

- **Tích cực:** tính chính xác cảnh báo "đã mở quá hạn dùng", "sắp hết hạn" và thứ tự tiêu thụ hợp lý (FEFO/FIFO).
- **Tiêu cực:** cần đảm bảo giao diện chi tiết món và kho ẩn thao tác lô khi món không bật `track_expiry`.
- **Rủi ro:** đặc tả chưa nêu rõ khi sửa lại `items.pao_days` có tính lại `effective_expiry` cho các lô đang mở hay chỉ áp dụng cho lần mở mới. Cần chốt ở mốc M2 (xem [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 1, 2, 5, 7)
- Đột biến kho qua hàm Postgres: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Thông báo web push: [0019-daily-web-push-digest.md](./0019-daily-web-push-digest.md)
- Bổ sung bởi: [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Khi tính `effective_expiry`, chuyển `opened_at` (`timestamptz`) sang múi giờ của nhà (`(opened_at AT TIME ZONE h.timezone)::date + pao_days`) trước khi lấy `LEAST` với `expiry_date`, tránh lệch 1 ngày do server UTC ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)).
- Partial index nhắc hạn có thể thu gọn thành `(household_id, effective_expiry) WHERE quantity > 0 AND effective_expiry IS NOT NULL` ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)).
