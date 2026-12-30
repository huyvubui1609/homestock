# 0007. Sao chép bộ mẫu vào từng nhà thay vì dùng chung

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Wizard tạo nhà mới có mục tiêu giúp người dùng có khoảng 30 món trong 3 phút thông qua bộ danh mục, vị trí và món phổ biến chọn theo nhóm (có em bé, thú cưng, trang điểm...). Tuy nhiên, mỗi gia đình đều có nhu cầu đổi tên, sắp xếp lại hoặc ẩn bớt danh mục và vị trí của riêng mình.

## Quyết định

Tách riêng các bảng mẫu chỉ đọc (seed bằng migration) và các bảng dữ liệu của từng nhà:

- **Bảng mẫu dùng chung (read-only với client):** `category_templates`, `location_templates`, `item_templates`.
- **Bảng dữ liệu của nhà:** `categories`, `locations`, `items`.

Khi tạo nhà mới qua wizard (hoặc khi thêm món nhanh từ mẫu), hệ thống **sao chép** các dòng mẫu phù hợp vào bảng của nhà đó. Các bảng `categories` và `locations` giữ cột `template_id NULL` để truy vết nguồn gốc, phục vụ thống kê chéo hoặc tính năng catalog sau v1.0.

Sau khi sao chép, nhà đó toàn quyền sửa tên, thứ tự, icon hoặc lưu trữ dòng của mình.

## Các phương án đã cân nhắc

### Phương án A: Sao chép mẫu vào từng nhà (được chọn)
- **Ưu điểm:** nhà này đổi tên hoặc ẩn danh mục không ảnh hưởng nhà khác; RLS đơn giản vì mọi dòng `categories`/`locations` đều có `household_id`; giữ được `template_id` để gom nhóm nếu cần sau này.
- **Nhược điểm:** tốn thêm vài chục dòng database cho mỗi nhà mới; khi cập nhật bộ mẫu toàn hệ thống thì nhà cũ không tự nhận thay đổi.

### Phương án B: Dùng chung một bộ `categories` / `locations` toàn hệ thống
- **Ưu điểm:** không nhân bản dữ liệu, đổi tên mẫu một lần ăn toàn hệ thống.
- **Nhược điểm:** gia đình không thể tự sửa/xóa theo thói quen riêng; nếu cho phép "ghi đè theo nhà" thì phải thêm bảng override làm phức tạp truy vấn và RLS hơn nhiều.

## Hệ quả

- **Tích cực:** mỗi nhà độc lập hoàn toàn, truy vấn Kho và RLS chỉ cần lọc theo `household_id`.
- **Tiêu cực:** cần hàm/transaction onboarding sao chép đúng cây 2 cấp (`parent_id` cũ ánh xạ sang ID mới).
- **Rủi ro:** dung lượng database tăng nhẹ theo số nhà (không đáng kể so với 1–2 MB/năm/nhà ước tính trong đặc tả).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 4, 7)
- Ba chiều phân loại: [0006-three-classification-dimensions.md](./0006-three-classification-dimensions.md)
