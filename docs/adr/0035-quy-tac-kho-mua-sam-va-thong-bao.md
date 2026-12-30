# 0035. Quy tắc chi tiết cho kho, mua sắm, snapshot và thông báo

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

`OPEN_QUESTIONS.md` liệt kê một nhóm quy tắc biên cho M2–M4: thay đổi `pao_days`, tính mức mua bù, gỡ mục mua sắm, gom `purchase_id`, nội dung `get_household_snapshot`, khóa chống trùng của `notification_log`, và múi giờ khi tính `effective_expiry` ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)). Cần chốt đồng bộ để triển khai migration và test pgTAP nhất quán.

## Quyết định

1. **Đổi `items.pao_days`:** chỉ áp dụng cho các lần mở nắp sau đó. Các lô đang mở giữ nguyên `effective_expiry` đã tính lúc mở.
2. **Múi giờ của `effective_expiry` ([DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)):** cột `effective_expiry` có kiểu `date`, tính theo ngày ở múi giờ của nhà (`households.timezone`), không theo ngày UTC:
   `(p_opened_at AT TIME ZONE v_timezone)::date + v_pao_days`.
3. **Ngưỡng và mức mua bù:** thêm `CHECK (restock_to IS NULL OR restock_to > min_quantity)`. Mức cần đạt = `coalesce(restock_to, min_quantity + 1)`. Số cần mua = mức cần đạt − số hiện có.
4. **Tự gỡ khỏi danh sách mua:** khi kho đủ lại chỉ tự chuyển dòng `source = 'auto'` sang `status = 'dismissed'`. Dòng `source = 'manual'` giữ nguyên đến khi người dùng tick hoặc gỡ.
5. **Chế độ đi chợ và `purchases`:** client sinh `purchase_id` (`UUID`) khi bắt đầu một lần đi chợ và gửi kèm mọi lần gọi `stock_purchase`. Lần gọi đầu tạo dòng `purchases` (upsert theo `id`). `total_paid` nhập lúc kết thúc, không bắt buộc. Thống kê chi tiêu dùng `total_paid` nếu có; nếu không có thì cộng `unit_price * quantity`. Nếu hai số lệch nhau thì giữ cả hai, không ép khớp.
6. **Nội dung `get_household_snapshot`:** trả về món chưa lưu trữ (`archived_at IS NULL`); lô có `quantity > 0`; toàn bộ `categories`, `locations`, `persons`, `stores` kể cả đã lưu trữ (để tham chiếu cũ vẫn hiển thị được tên); `shopping_list_items` có `status = 'open'`; thông tin nhà và vai trò của người gọi. Không trả `stock_movements`.
7. **Khóa chống trùng `notification_log`:** `UNIQUE (user_id, kind, ref_id)`. Cột `sent_on` chỉ dùng để ghi nhận. Với hạn dùng, `ref_id` là id lô. Với sắp hết hàng, `ref_id` là id dòng `auto` trong `shopping_list_items`, nhờ đó mỗi đợt sắp hết mới nhắc một lần.

## Các phương án đã cân nhắc

### Phương án A: Chốt các quy tắc biên đơn giản và bất biến dữ liệu lịch sử (được chọn)
- **Ưu điểm:** không ghi đè `effective_expiry` cũ hay dòng mua thủ công của người dùng; giữ snapshot gọn (~100–200 KB) mà không mất tên danh mục/vị trí đã lưu trữ; không nhắc lặp vô tận mỗi ngày.
- **Nhược điểm:** thống kê chi tiêu chấp nhận độ lệch nếu người dùng nhập cả đơn giá và tổng thực trả khác nhau.

### Phương án B: Tính lại lô đang mở, xóa cả dòng `manual`, hoặc thêm `sent_on` vào unique `notification_log`
- **Ưu điểm:** không cần lưu `ref_id` gắn theo từng đợt sắp hết.
- **Nhược điểm:** đổi `pao_days` làm sai lịch sử hạn cũ; tự xóa dòng `manual` gây bất ngờ cho người đang cần mua thêm; đưa `sent_on` vào unique biến digest thành nhắc lặp mỗi ngày cho cùng một món.

## Hệ quả

- **Tích cực:** đầy đủ đặc tả biên để viết schema, RPC `stock_*`, `get_household_snapshot` và Edge Function digest mà không còn điểm mơ hồ.
- **Tiêu cực:** cần bổ sung test pgTAP cho chuyển múi giờ ở ranh giới nửa đêm, `CHECK` của `restock_to`, upsert `purchases` và khóa `notification_log`.
- **Rủi ro:** khi một dòng `auto` bị `dismissed` rồi món lại xuống ngưỡng, cần tạo dòng `auto` mới (hoặc cấp id mới) để thông báo sắp hết hàng nhắc lại được cho đợt mới.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7)
- Báo cáo rà soát: [DB-03](../reviews/2026-12-30-supabase-security-review.md#db-03)
- Bổ sung cho: [0009-quan-ly-lo-va-han-su-dung.md](./0009-quan-ly-lo-va-han-su-dung.md), [0010-thay-doi-kho-qua-ham-postgres.md](./0010-thay-doi-kho-qua-ham-postgres.md), [0018-realtime-cho-danh-sach-mua-sam.md](./0018-realtime-cho-danh-sach-mua-sam.md), [0019-thong-bao-web-push-hang-ngay.md](./0019-thong-bao-web-push-hang-ngay.md)
