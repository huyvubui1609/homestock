# 0031. Không hỗ trợ món riêng tư trong v1.0

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

`PRODUCT_SPEC.md` để mở câu hỏi liệu v1.0 có cần "món riêng tư chỉ một người thấy" (ví dụ tình huống ở ghép). Nếu đưa vào v1.0, thiết kế sẽ phải sửa mô hình RLS trên `items`, `stock_lots`, `stock_movements`, `item_persons`, `get_household_snapshot`, danh sách mua sắm và thống kê chi tiêu.

## Quyết định

- **Không hỗ trợ món riêng tư trong v1.0.**
- **Nhà (`households`) là đơn vị tin cậy duy nhất:** mọi thành viên trong cùng một nhà đều thấy mọi món trong nhà đó.
- **Tình huống ở ghép:** người dùng tạo nhà riêng cho đồ cá nhân; một tài khoản có thể thuộc nhiều nhà (theo [ADR 0004](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md)).
- **Không thêm cột chờ sẵn** (ví dụ `owner_user_id` hoặc `visibility`) trong schema v1.0 theo nguyên tắc YAGNI. Nếu sau v1.0 thực sự cần thì tạo ADR mới và migration riêng.

## Các phương án đã cân nhắc

### Phương án A: Giữ nhà là đơn vị tin cậy, không thêm cột chờ (được chọn)
- **Ưu điểm:** giữ RLS, snapshot, danh sách mua sắm, thống kê và ma trận test pgTAP đơn giản; tận dụng sẵn khả năng một tài khoản thuộc nhiều nhà.
- **Nhược điểm:** người ở ghép muốn tách đồ riêng phải chuyển qua lại giữa hai nhà.

### Phương án B: Thêm cột phạm vi/chủ sở hữu riêng ngay ở v1.0
- **Ưu điểm:** tách đồ riêng trong cùng một nhà.
- **Nhược điểm:** tăng độ phức tạp cho mọi policy RLS, hàm `stock_*`, cảnh báo hạn dùng, thống kê và test pgTAP trong khi nhu cầu chính v1.0 là hộ gia đình.

### Phương án C: Thêm cột `visibility` để sẵn nhưng chưa dùng
- **Ưu điểm:** đỡ một migration `ALTER TABLE` nếu sau này làm.
- **Nhược điểm:** vi phạm YAGNI, tạo cột chết dễ gây hiểu nhầm khi viết query và policy.

## Hệ quả

- **Tích cực:** phạm vi M2 và bộ test pgTAP gọn, không phát sinh nhánh logic phân quyền trong từng nhà.
- **Tiêu cực:** không đáp ứng trực tiếp kịch bản ở ghép trong một nhà duy nhất.
- **Rủi ro:** không đáng kể ở v1.0; nếu sau này bổ sung món riêng tư sẽ cần ADR mới và rà soát toàn bộ policy RLS, snapshot và thông báo.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 2, 3, 11)
- Mô hình đa nhà và RLS: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md)
