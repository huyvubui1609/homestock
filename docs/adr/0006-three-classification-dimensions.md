# 0006. Phân loại món theo 3 chiều độc lập

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Trong thực tế gia đình, cùng một loại đồ dùng có thể nằm ở nhiều chỗ và phục vụ nhiều người khác nhau. Ví dụ: dầu gội ở phòng tắm chính dành riêng cho Ba, sữa tắm ở phòng tắm phụ cho cả nhà, băng cá nhân ở tủ thuốc cho Bé. Nếu gộp tất cả thành một cây thư mục duy nhất thì sẽ phải lặp danh mục hoặc không lọc được theo từng người.

## Quyết định

Mỗi món trong `items` được phân loại theo 3 chiều hoàn toàn độc lập:

1. **Danh mục (`categories`):** trả lời "loại gì". Thiết kế cây 2 cấp nhờ cột `parent_id NULL`, có `sort_order` để sắp xếp.
2. **Vị trí (`locations`):** trả lời "để ở đâu". Quan hệ một-nhiều (`items.location_id NULL`), có `sort_order`.
3. **Người dùng đồ (`persons` qua bảng nối `item_persons`):** trả lời "dành cho ai". Một món gắn được với nhiều người (khóa ngoại qua `item_persons(item_id, person_id, household_id)`). Không có dòng nào trong `item_persons` nghĩa là món dành cho **cả nhà**.

`persons` là thực thể tách rời với `household_members`: cột `linked_user_id NULL` cho phép gắn với một tài khoản đăng nhập khi cần, nhưng vẫn theo dõi được người không dùng app (em bé, ông bà, thú cưng).

## Các phương án đã cân nhắc

### Phương án A: 3 chiều độc lập (được chọn)
- **Ưu điểm:** lọc và nhóm linh hoạt theo danh mục, vị trí hoặc người mà không nhân đôi danh mục; hỗ trợ em bé/thú cưng qua `persons`.
- **Nhược điểm:** thêm một bảng nối `item_persons` và cần đồng bộ lọc trên cả 3 chiều trong UI.

### Phương án B: Một cây phân loại duy nhất (vừa chứa phòng vừa chứa loại đồ)
- **Ưu điểm:** schema ít bảng hơn.
- **Nhược điểm:** người dùng bị buộc chọn hoặc gom theo phòng hoặc gom theo loại; không thể hỏi "tất cả đồ của Bé" hay "mọi dầu gội trong nhà" một cách chính xác.

### Phương án C: Dùng hệ thống tag tự do
- **Ưu điểm:** mềm dẻo nhất.
- **Nhược điểm:** dễ gõ sai chính tả/tạo tag trùng, khó tạo bộ mẫu khi onboarding và khó gom nhóm chi tiêu theo danh mục trong thống kê.

## Hệ quả

- **Tích cực:** trang Kho nhóm/lọc được theo cả 3 chiều; thống kê chi tiêu theo danh mục rõ ràng; mô hình phù hợp thực tế gia đình có trẻ nhỏ và thú cưng.
- **Tiêu cực:** cần đảm bảo `item_persons` mang đúng `household_id` của cả `item` và `person` để không nối chéo hai nhà (cần constraint hoặc RLS kiểm tra).
- **Rủi ro:** giao diện thêm món có thể rối nếu bắt nhập cả 3 chiều. Cách giảm thiểu: chỉ yêu cầu danh mục; vị trí và người dùng được phép để trống (mặc định cả nhà).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 2, 4, 5, 7)
- Sao chép mẫu vào từng nhà: [0007-copy-templates-per-household.md](./0007-copy-templates-per-household.md)
