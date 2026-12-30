# 0040. Phân vai 5 skill UI và nguyên tắc thiết kế v1.0

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Dự án sử dụng 5 skill UI (`impeccable`, `ui-ux-pro-max`, `hallmark`, `design-system`, `ui-styling`) và có thể phát sinh chồng lấn vai trò (ví dụ nhiều skill cùng sửa `DESIGN.md` hoặc đưa ra chuẩn khác nhau). Cần chốt ranh giới sở hữu từng file, thứ tự áp dụng cho màn hình mới và các nguyên tắc thiết kế cốt lõi cho v1.0.

## Quyết định

### 1. Phân vai cả 5 skill UI (dùng chung tất cả, lấy điểm mạnh từng skill)

| Skill | Vai trò chính |
|---|---|
| `impeccable` | Giữ `PRODUCT.md` (`init`), làm rõ phạm vi màn hình (`shape`), các vòng đánh giá/chỉnh UI đã có (`critique`, `audit`, `harden`, `clarify`, `adapt`, `polish`...). Được tạo `.impeccable/design.json` sinh từ `DESIGN.md`. |
| `ui-ux-pro-max` | Kho quy tắc UX (accessibility, touch, form, điều hướng, responsive) và hướng dẫn theo stack (`react`, `shadcn`, `html-tailwind`). Ở M0 chạy `--design-system` một lần làm **nguồn tham khảo** (bảng màu, font, phong cách), lưu vào `docs/design/research/` làm đầu vào cho `hallmark`, không phải token chính thức. |
| `hallmark` | Chốt hướng thiết kế ban đầu ở M0 dựa trên `PRODUCT.md` và `docs/design/research/`; áp các cổng chất lượng (Floor) và chạy `sloplint --render` cho mỗi màn hình mới. Không dùng trên thiết kế đã có trừ khi được gọi đích danh. |
| `design-system` | Kiến trúc token 3 lớp (primitive -> semantic -> component) trong `src/styles/tokens.css` map vào Tailwind `@theme`, ma trận trạng thái component và script `validate-tokens` chạy trong CI. Bỏ qua phần tạo slide. |
| `ui-styling` | Code component bằng `shadcn/ui` (Radix) + Tailwind, layout mobile-first và ARIA. |

### 2. Quyền sở hữu `DESIGN.md` và thứ tự làm việc

- **Một file `DESIGN.md` duy nhất, chia 2 phần rõ chủ:** phần "Hướng thiết kế" (định hướng, nguyên tắc, Floor) do `hallmark` viết; phần "Token và component" do `design-system` cấu trúc và `impeccable document` cập nhật. Skill nào chỉ sửa phần của mình; không skill nào ghi đè toàn bộ file.
- **Chuẩn chặt hơn thắng:** khi hai skill có chuẩn khác nhau thì lấy chuẩn chặt hơn. Chuẩn trong `AGENTS.md` là mức sàn; skill được nâng lên, không được hạ xuống.
- **Thứ tự cho màn hình mới:** `impeccable shape` -> `ui-ux-pro-max` (quy tắc UX, stack) -> `hallmark` (hướng thiết kế; nếu đã có `DESIGN.md` thì theo nó) -> `design-system` (token, ma trận trạng thái) -> `ui-styling` (code) -> `hallmark sloplint --render` + `impeccable critique/audit/harden/polish` -> `impeccable document` cập nhật phần token của `DESIGN.md`.
- **Dòng comment đóng dấu đầu CSS của `hallmark`:** giữ trong mã nguồn; minifier bỏ comment khi build nên không lọt ra bản phát hành và không trái lời khuyên của `impeccable`.

### 3. Nguyên tắc thiết kế Kho Nhà v1.0

- **Chế độ giao diện:** app vận hành (Operate), ưu tiên thao tác nhanh bằng một tay.
- **Chủ đề:** v1.0 chỉ có giao diện sáng; token đặt theo nghĩa (semantic) để thêm dark mode sau không phải sửa component.
- **Trạng thái món:** luôn thể hiện bằng **màu + icon + chữ** cho cả 6 trạng thái: đã hết hạn, sắp hết hạn, đang mở, sắp hết hàng, đã hết, đang chờ gửi. Màu cụ thể do `hallmark` chọn và phải đạt chuẩn tương phản trong `AGENTS.md`.
- **Font:** một font sans duy nhất, đủ dấu tiếng Việt, hỗ trợ chữ số đều (`tabular figures`), tự host (không gọi Google Fonts CDN để chạy được khi mạng yếu và tránh lộ dữ liệu cho bên thứ ba). Ứng viên: Be Vietnam Pro hoặc Inter (`hallmark` chọn ở M0).
- **Bố cục:** danh sách kho dạng dòng gọn (chiều cao tối thiểu 44 px, nút **−**/**+** lớn); chi tiết món dạng thẻ.
- **Điều hướng:** thanh dưới 5 tab: Cần chú ý, Kho, Mua sắm, Thống kê, Nhà (cài đặt). Nút nổi "Thêm / Quét" ở tab Cần chú ý và Kho. Từ 1024 px chuyển thành sidebar.
- **Icon:** dùng `lucide-react` (đi kèm `shadcn/ui`), không dùng emoji làm icon.
- **Chuyển động:** 150–250 ms, chỉ dùng cho chuyển trạng thái, tắt khi bật `prefers-reduced-motion`.
- **Tương tác và phản hồi:** dữ liệu cache hiện ngay; skeleton chỉ hiện khi chưa có cache; spinner chỉ nằm trong nút đang gửi. Kiểm tra form khi rời ô và khi gửi. Hộp xác nhận cho thao tác không hoàn tác được (xóa nhà, xóa tài khoản, xóa thành viên); thao tác kho dùng snackbar Hoàn tác 5 giây. Thanh "đang chờ gửi" nằm trên cùng, ngay dưới thanh tiêu đề.

## Các phương án đã cân nhắc

### Phương án A: Dùng chung cả 5 skill, chia rõ ranh giới và chọn chuẩn chặt hơn (được chọn)
- **Ưu điểm:** tận dụng điểm mạnh của từng skill, tránh xung đột khi ghi `DESIGN.md`, giữ một hệ token và một nguồn sự thật thiết kế thống nhất.
- **Nhược điểm:** quy trình cho màn hình mới có nhiều bước, cần kỷ luật không để skill sửa lấn phần file của nhau.

### Phương án B: Bỏ bớt skill để chỉ giữ 1–2 công cụ
- **Ưu điểm:** ít quy tắc phải nhớ hơn.
- **Nhược điểm:** không đáp ứng yêu cầu người dùng muốn dùng chung cả 5 skill và làm mất lợi thế riêng (cổng `sloplint` của `hallmark`, token 3 lớp + `validate-tokens` của `design-system`, tra cứu UX/stack của `ui-ux-pro-max`).

## Hệ quả

- **Tích cực:** giao diện v1.0 nhất quán, đủ khả năng truy cập, không phụ thuộc CDN ngoài cho font và có ranh giới rõ giữa các skill UI.
- **Tiêu cực:** cần duy trì song song `DESIGN.md` (2 phần), `src/styles/tokens.css` và script `validate-tokens` trong CI ngay từ M0.
- **Rủi ro:** kết quả `--design-system` của `ui-ux-pro-max` có thể bị dùng nhầm làm token chính thức nếu không tách riêng trong `docs/design/research/`.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 8)
- Stack frontend: [0014-frontend-stack.md](./0014-frontend-stack.md)
- Chiến lược mạng yếu (hàng đợi chờ gửi): [0011-weak-network-strategy.md](./0011-weak-network-strategy.md)
