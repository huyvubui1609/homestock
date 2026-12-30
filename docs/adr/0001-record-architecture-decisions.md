# 0001. Ghi lại quyết định kiến trúc bằng ADR

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Dự án Kho Nhà chưa có mã nguồn nhưng đã chốt nhiều quyết định về kiến trúc, cơ sở dữ liệu, bảo mật và hạ tầng trong `PRODUCT_SPEC.md`. Khi bắt đầu triển khai qua nhiều mốc (M0 đến M5), các thành viên hoặc agent cần biết rõ *tại sao* một thiết kế được chọn để không vô tình phá vỡ ràng buộc cũ.

## Quyết định

Dự án sử dụng Architecture Decision Records (ADR) đặt trong `docs/adr/`, theo mẫu [0000-template.md](./0000-template.md).

- **Quy ước đặt tên:** `NNNN-kebab-case-vietnamese-without-diacritics.md`, đánh số liên tiếp 4 chữ số bắt đầu từ `0001`.
- **Ngôn ngữ:** nội dung và tiêu đề bằng tiếng Việt; tên bảng, cột, hàm, biến, SQL và tên file bằng tiếng Anh.
- **Trạng thái hợp lệ:** `Proposed`, `Accepted`, `Superseded by NNNN`, `Deprecated`.
- **Khi nào bắt buộc viết ADR:**
  - Quy ước schema database hoặc cách ghi dữ liệu cốt lõi.
  - Mô hình bảo mật, xác thực, phân quyền, lưu trữ dữ liệu nhạy cảm.
  - Thêm dependency nền tảng hoặc dịch vụ bên thứ ba mới.
  - Bất kỳ quyết định nào khó đảo ngược sau khi người nhà đã dùng thật.
- **Tính bất biến:** ADR đã ở trạng thái `Accepted` không được viết lại để đổi quyết định. Khi cần thay đổi, tạo một ADR mới thay thế và cập nhật trạng thái của ADR cũ thành `Superseded by NNNN` kèm link. Chỉ được sửa lỗi chính tả hoặc link hỏng.

## Các phương án đã cân nhắc

### Phương án A: Thư mục ADR riêng trong repo (được chọn)
- **Ưu điểm:** nằm sát mã nguồn, có lịch sử git, review chung qua PR, tách biệt lý do kỹ thuật khỏi đặc tả sản phẩm.
- **Nhược điểm:** thêm thao tác tạo file và cập nhật mục lục khi có quyết định lớn.

### Phương án B: Gom toàn bộ lý do vào `PRODUCT_SPEC.md`
- **Ưu điểm:** chỉ một file để đọc ban đầu.
- **Nhược điểm:** file ngày càng dài, khó theo dõi quyết định nào đã bị thay thế và trộn lẫn yêu cầu sản phẩm với chi tiết kỹ thuật.

### Phương án C: Lưu trên wiki hoặc ghi chú ngoài repo
- **Ưu điểm:** dễ chỉnh sửa bằng giao diện web.
- **Nhược điểm:** dễ lệch phiên bản so với code và agent lập trình không đọc được trực tiếp.

## Hệ quả

- **Tích cực:** quyết định kỹ thuật có thể truy vết, dễ review ở M0–M5 và tránh tranh luận lặp lại.
- **Tiêu cực:** cần duy trì bảng mục lục tại [README.md](./README.md) mỗi khi thêm hoặc thay thế ADR.
- **Rủi ro:** ADR bị lỗi thời nếu dev đổi kiến trúc trong PR mà quên viết ADR mới. Cách giảm thiểu: đưa bước kiểm tra ADR vào quy trình review PR.

## Liên quan

- Mẫu ADR: [0000-template.md](./0000-template.md)
- Mục lục ADR: [README.md](./README.md)
- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md)
