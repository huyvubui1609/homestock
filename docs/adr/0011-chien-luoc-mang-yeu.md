# 0011. Chiến lược xử lý mạng yếu (hàng đợi mutation, không offline hoàn toàn)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Người dùng thường mở app ở siêu thị, hầm gửi xe, tầng hầm hoặc phòng tắm nơi sóng yếu. Tuy nhiên, hỗ trợ offline hoàn toàn nhiều ngày kèm giải quyết xung đột phức tạp (CRDT/sync engine) tốn rất nhiều công sức và không cần thiết cho v1.0.

## Quyết định

Không làm offline hoàn toàn trong v1.0 (đưa vào danh sách "Để sau v1.0"). Bắt buộc đáp ứng kịch bản mạng yếu bằng các cơ chế sau:

- **Vỏ app ngoại tuyến:** Service worker (Workbox) cache sẵn toàn bộ app shell để mở được ngay khi mất mạng.
- **Đọc dữ liệu tức thì:** cache của TanStack Query lưu xuống IndexedDB; mở app hiển thị ngay dữ liệu đã lưu rồi làm mới ngầm.
- **Prefetch một lượt:** khi mở app, gọi một RPC duy nhất `get_household_snapshot` lấy toàn bộ dữ liệu hoạt động của nhà (món, lô, danh mục, vị trí, người, danh sách mua). Với nhà vài trăm món, payload chỉ khoảng 100–200 KB.
- **Hàng đợi mutation bền vững:** thao tác khi mất mạng cập nhật UI ngay (optimistic), lưu mutation vào IndexedDB và gửi tuần tự khi có mạng lại. Hiển thị thanh trạng thái nhỏ (ví dụ: "Đang ngoại tuyến · 3 thay đổi chờ gửi").
- **Chống trừ hai lần (idempotency):** mỗi thao tác sinh `client_op_id` (UUID trên máy). Cột `stock_movements.client_op_id` có ràng buộc `UNIQUE`; server nhận lại thao tác trùng sẽ trả kết quả cũ.
- **Thao tác theo độ lệch (delta):** gửi "dùng 1", "nhập 2" thay vì "đặt số lượng = 3", để hai người cùng bấm đều được cộng/trừ đúng.
- **Tạo món khi mất mạng:** dùng UUID sinh trên client làm PK, nên thao tác nhập hàng nối tiếp cho món vừa tạo vẫn xếp hàng được.
- **Kiểm soát xung đột khi sửa thông tin món:** gửi kèm `version`; nếu lệch với server thì báo "Có người vừa sửa món này" và tải bản mới (optimistic concurrency).
- **Trừ vượt số lượng còn lại (clamp-to-zero):** khi thao tác đến muộn làm tổng trừ vượt tồn kho hiện tại, server trừ xuống `0`, ghi chú vào biến động và app thông báo cho người dùng.

## Các phương án đã cân nhắc

### Phương án A: Cache IndexedDB + snapshot RPC + hàng đợi delta có `client_op_id` (được chọn)
- **Ưu điểm:** đơn giản, đủ dùng cho tình huống mất sóng ngắn khi đi chợ hoặc dùng đồ; tận dụng trực tiếp TanStack Query và Postgres `UNIQUE` + `FOR UPDATE`.
- **Nhược điểm:** không giải quyết được xung đột phức tạp khi nhiều người sửa sâu offline nhiều ngày.

### Phương án B: Sync engine / CRDT offline hoàn toàn (ví dụ PowerSync, ElectricSQL, Automerge)
- **Ưu điểm:** làm việc offline dài ngày mượt mà trên nhiều thiết bị.
- **Nhược điểm:** thêm dịch vụ/hạ tầng hoặc thư viện phức tạp, khó kết hợp với các hàm kho kiểm tra `FOR UPDATE` và ràng buộc nghiệp vụ trong Postgres; vượt xa phạm vi v1.0.

### Phương án C: Bắt buộc có mạng cho mọi thao tác
- **Ưu điểm:** không cần quản lý hàng đợi cục bộ hay trạng thái optimistic.
- **Nhược điểm:** hỏng trải nghiệm cốt lõi ở siêu thị/hầm gửi xe và dễ mất thao tác khi bấm **−** lúc sóng chập chờn.

## Hệ quả

- **Tích cực:** app mở nhanh, thao tác **−**/**+** phản hồi tức thì, không bị nhân đôi giao dịch khi gửi lại.
- **Tiêu cực:** cần xử lý cẩn thận thứ tự replay hàng đợi (tạo món phải xong trước khi gửi nhập hàng cho món đó) và trạng thái lỗi không thể tự thử lại.
- **Rủi ro:** người dùng iOS đổi domain hoặc dùng nhầm Safari thay vì PWA đã cài sẽ làm tách biệt IndexedDB và mất hàng đợi chờ gửi (xem ADR 0002 và 0025).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 1, 5, 6)
- Quy ước database (UUID): [0005-quy-uoc-database.md](./0005-quy-uoc-database.md)
- Đột biến kho qua hàm Postgres: [0010-thay-doi-kho-qua-ham-postgres.md](./0010-thay-doi-kho-qua-ham-postgres.md)
- Đóng gói PWA: [0015-dong-goi-pwa-inject-manifest.md](./0015-dong-goi-pwa-inject-manifest.md)
- Yêu cầu domain riêng: [0025-yeu-cau-domain-rieng.md](./0025-yeu-cau-domain-rieng.md)
- Bổ sung bởi: [ADR 0032](./0032-rang-buoc-unique-theo-nha.md), [ADR 0034](./0034-bao-ve-cot-items-bang-column-grant.md), [ADR 0039](./0039-luu-tru-ben-vung-tren-trinh-duyet.md), [ADR 0040](./0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Trên iOS, PWA đã cài vào Home Screen được miễn luật xóa 7 ngày của Safari ITP, nhưng WebKit vẫn có thể thu hồi `IndexedDB` khi máy cạn bộ nhớ hoặc người dùng gỡ icon. Gọi `navigator.storage?.persist?.()` và không coi hàng đợi cục bộ là nguồn chân lý duy nhất ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)).
