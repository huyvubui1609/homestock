# 0008. Đếm số lượng theo bao bì bằng số nguyên

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Trong đời sống gia đình, người dùng thường chỉ cần biết "còn 2 chai dầu gội, 3 gói tã" chứ không cân đo chính xác từng ml hay gram mỗi lần dùng. Độ ma sát nhập liệu quyết định trực tiếp việc cả nhà có chịu dùng app lâu dài hay không.

## Quyết định

Đếm số lượng tồn kho (`items.quantity`, `stock_lots.quantity`, `shopping_list_items.quantity`, `stock_movements.delta`) theo **đơn vị bao bì** (`unit_label`: chai, gói, hộp, tuýp...) dưới dạng **số nguyên** (`INT`, ràng buộc `>= 0` cho tồn kho).

Dung tích/khối lượng của mỗi bao bì (ví dụ `650`, `'ml'`) được lưu riêng ở cặp cột tùy chọn `size_value NUMERIC NULL` và `size_unit NULL` trên `items` (và có thể ghi đè trên `stock_lots` khi mua khác quy cách). Cặp này dùng để hiển thị thông tin và tính giá trên mỗi đơn vị (ví dụ đồng/ml), không dùng để trừ tồn kho từng phần.

## Các phương án đã cân nhắc

### Phương án A: Số nguyên theo bao bì (được chọn)
- **Ưu điểm:** thao tác một chạm (**−** / **+**), không phải ước lượng phần còn lại, dễ đồng bộ và tránh sai số khi hai người cùng bấm trừ; đủ chính xác để tự thêm vào danh sách mua.
- **Nhược điểm:** không phản ánh chính xác mức hao hụt giữa chừng (ví dụ 1 chai dùng 80% vẫn hiện là 1 chai).

### Phương án B: Số thực / đo theo khối lượng, thể tích liên tục (ml, g, %)
- **Ưu điểm:** biết chính xác lượng còn lại và tính tiêu thụ chi tiết hơn.
- **Nhược điểm:** đòi hỏi người dùng tự ước lượng hoặc nhập số sau mỗi lần dùng; gây phiền phức khiến người nhà bỏ app; phát sinh sai số làm tròn và khó chuyển đổi đơn vị.

## Hệ quả

- **Tích cực:** UX nhanh gọn trên điện thoại, logic lô và hàm trừ kho đơn giản, nhất quán với chế độ "Mở 1 cái".
- **Tiêu cực:** với món dùng lâu (chai lớn), thời điểm cảnh báo hết hàng phụ thuộc vào ngưỡng tối thiểu (`min_quantity`) thay vì % còn lại trong chai đang mở.
- **Rủi ro:** người dùng muốn theo dõi độ vơi của chai đang mở sẽ không thấy %; trong v1.0 đã giải quyết một phần bằng trạng thái lô đang mở và hạn dùng sau khi mở (xem ADR 0009).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 1, 5, 7)
- Quản lý lô và hạn sử dụng: [0009-quan-ly-lo-va-han-su-dung.md](./0009-quan-ly-lo-va-han-su-dung.md)
