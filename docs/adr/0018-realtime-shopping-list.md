# 0018. Dùng Supabase Realtime cho danh sách mua sắm

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Khi hai người trong nhà cùng đi chợ hoặc một người ở nhà vừa đánh dấu thêm đồ cần mua, danh sách mua sắm trên máy người kia cần cập nhật ngay để không mua trùng hoặc bỏ sót.

## Quyết định

Bật Supabase Realtime (tôn trọng RLS) cho bảng `shopping_list_items` để đẩy thay đổi trực tiếp giữa các thiết bị đang mở chế độ danh sách mua / đi chợ.

Khi có sự kiện thay đổi, client cập nhật hoặc invalidate query của TanStack Query cho danh sách mua sắm (và snapshot liên quan nếu mục đã được mua qua `stock_purchase`). Không bật Realtime tràn lan cho mọi bảng lịch sử như `stock_movements` ở v1.0.

## Các phương án đã cân nhắc

### Phương án A: Supabase Realtime giới hạn ở `shopping_list_items` (được chọn)
- **Ưu điểm:** có sẵn trong Supabase, tuân thủ RLS, không cần tự dựng WebSocket server, độ trễ thấp khi hai người cùng đi chợ, tiết kiệm kết nối/sự kiện bằng cách giới hạn phạm vi bảng.
- **Nhược điểm:** kết nối WebSocket có thể đứt liên tục khi mạng yếu trong siêu thị, nên vẫn cần refetch lại khi kết nối hồi phục hoặc app quay lại foreground.

### Phương án B: Polling định kỳ (ví dụ mỗi 5–10 giây)
- **Ưu điểm:** đơn giản, không giữ kết nối WebSocket.
- **Nhược điểm:** vẫn có cửa sổ 5–10 giây mua trùng, tốn pin và gọi API dư thừa khi danh sách không đổi.

### Phương án C: Bật Realtime cho toàn bộ bảng kho (`items`, `stock_lots`, `stock_movements`)
- **Ưu điểm:** mọi màn hình luôn đồng bộ tức thì.
- **Nhược điểm:** không cần thiết cho nhu cầu v1.0, tăng tải event và phức tạp hóa quản lý cache optimistic.

## Hệ quả

- **Tích cực:** hai người đi chợ thấy món vừa tick gần như ngay lập tức mà không phải kéo làm mới.
- **Tiêu cực:** cần gắn cơ chế tự reconnect và refetch khi chuyển từ ngoại tuyến sang trực tuyến hoặc quay lại tab.
- **Rủi ro:** cần đảm bảo RLS trên `shopping_list_items` và cấu hình Supabase Realtime publication chính xác, có test tránh nhận sự kiện của nhà khác.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 8)
- Dùng Supabase làm backend: [0003-use-supabase-backend.md](./0003-use-supabase-backend.md)
- Chiến lược mạng yếu: [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
- Bổ sung bởi: [ADR 0032](./0032-household-scoped-unique-constraints.md), [ADR 0035](./0035-stock-shopping-notification-rules.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- `postgres_changes` không áp dụng RLS cho sự kiện `DELETE`. Thu hồi quyền `DELETE` trực tiếp từ `authenticated` trên `shopping_list_items` và chỉ chuyển trạng thái bằng `UPDATE` (`status = 'dismissed' | 'bought'`) ([SEC-08](../reviews/2026-12-30-supabase-security-review.md#sec-08)).
