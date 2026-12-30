# 0005. Quy ước thiết kế database

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Database phải phục vụ hai yêu cầu chính: cho phép tạo dữ liệu khi mạng yếu (tham chiếu chéo giữa món vừa tạo và lô nhập ngay sau đó trong hàng đợi) và giữ toàn vẹn lịch sử biến động, giá cả theo thời gian.

## Quyết định

Áp dụng 4 quy ước thống nhất cho schema PostgreSQL:

1. **Khóa chính UUID:** dùng `UUID` làm PK cho các bảng nghiệp vụ. Cho phép client sinh UUID trước khi gửi lên server (hỗ trợ xếp hàng tạo món rồi nhập hàng khi mất mạng).
2. **Cột kiểm toán:** các bảng chính có `created_at`, `updated_at` và `created_by`.
3. **Lưu trữ mềm (soft delete):** dữ liệu do người dùng tạo ra (`items`, `categories`, `locations`, `stores`, `persons`) không bị xóa cứng bằng `DELETE` mà đánh dấu `archived_at` (riêng `households` dùng `deleted_at`). Nhờ vậy `stock_movements`, lịch sử giá và hóa đơn cũ không bị gãy khóa ngoại.
4. **Tiền tệ là `BIGINT`:** mọi cột tiền (`stock_lots.unit_price`, `purchases.total_paid`) lưu kiểu `BIGINT` theo đơn vị nhỏ nhất của tiền tệ (VND không có phần lẻ). Tuyệt đối không dùng `FLOAT`/`DOUBLE`/`REAL` cho tiền. Đơn vị tiền tệ được lưu trên `households.currency` (`CHAR(3)`, mặc định `'VND'`).

## Các phương án đã cân nhắc

### Phương án A: UUID + cột kiểm toán + `archived_at` + `BIGINT` (được chọn)
- **Ưu điểm:** sinh ID ngay trên máy khi mất mạng, không lộ tổng số bản ghi, giữ nguyên lịch sử khi ngừng dùng món/danh mục, không bao giờ sai số làm tròn tiền tệ.
- **Nhược điểm:** UUID chiếm nhiều byte hơn số nguyên tăng dần và không tự sắp xếp theo thời gian; soft delete đòi hỏi mọi truy vấn mặc định lọc `archived_at is null`.

### Phương án B: `BIGSERIAL` / `INTEGER` tự tăng cho PK
- **Ưu điểm:** index gọn hơn, dễ đọc khi debug.
- **Nhược điểm:** client không thể biết trước ID khi tạo món ngoại tuyến, nên không thể xếp hàng thao tác nhập hàng nối tiếp ngay sau khi tạo món.

### Phương án C: Xóa cứng (`DELETE ... CASCADE`)
- **Ưu điểm:** bảng gọn, không cần lọc `archived_at is null`.
- **Nhược điểm:** làm mất lịch sử biến động và sai lệch thống kê chi tiêu các tháng trước.

### Phương án D: `FLOAT` / `DOUBLE PRECISION` cho tiền
- **Ưu điểm:** hỗ trợ sẵn số thập phân trong JS.
- **Nhược điểm:** sai số dấu phẩy động khi cộng dồn hóa đơn và thống kê theo tháng/danh mục.

## Hệ quả

- **Tích cực:** các bảng đồng nhất, tránh lỗi tham chiếu ngoại tuyến và sai số tài chính ngay từ thiết kế ban đầu.
- **Tiêu cực:** cần cẩn thận với partial unique index (ví dụ `barcode` trên món đã lưu trữ) và nhớ lọc `archived_at is null` trong snapshot và truy vấn danh sách.
- **Rủi ro:** khi hỗ trợ tiền tệ khác VND (có phần lẻ, ví dụ USD), cần bảng/hàm ánh xạ số chữ số thập phân để format hiển thị đúng từ `BIGINT` minor unit.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7)
- Chiến lược mạng yếu: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Đột biến kho và giá trên lô: [0010-stock-changes-via-postgres-functions.md](./0010-stock-changes-via-postgres-functions.md)
- Bổ sung bởi: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0037](./0037-account-and-household-deletion.md), [ADR 0038](./0038-v1-scope-cuts.md)
