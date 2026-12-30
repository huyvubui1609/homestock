# 0039. Lưu trữ bền vững trên trình duyệt cho hàng đợi chờ gửi

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

[ADR 0011](./0011-chien-luoc-mang-yeu.md) lưu cache TanStack Query và hàng đợi mutation chờ gửi trong IndexedDB. Trên iOS, PWA cài vào Home Screen được miễn luật xóa 7 ngày của Safari ITP, nhưng WebKit vẫn có thể thu hồi dữ liệu khi thiết bị cạn bộ nhớ hoặc người dùng ít mở app ([SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)). Cần chốt cách giảm rủi ro và cách báo cho người dùng khi có thao tác tồn đọng.

## Quyết định

1. **Xin quyền lưu trữ bền vững:** gọi `navigator.storage?.persist?.()` sau khi người dùng đăng nhập trong app đã cài.
2. **Hiển thị số thao tác chờ gửi:** thanh trạng thái luôn hiện số thao tác đang chờ gửi.
3. **Cảnh báo quá hạn:** nếu có thao tác chờ gửi quá **24 giờ**, hiển thị cảnh báo rõ để người dùng kết nối mạng gửi đi.
4. **Giới hạn phạm vi v1.0:** chấp nhận rủi ro iOS vẫn có thể xóa dữ liệu khi lâu không mở app; kịch bản offline nhiều ngày nằm ngoài phạm vi v1.0.

## Các phương án đã cân nhắc

### Phương án A: Gọi `storage.persist()` + luôn hiện số chờ + cảnh báo quá 24 giờ (được chọn)
- **Ưu điểm:** dùng API chuẩn của trình duyệt, không thêm dependency, cho người dùng thấy rõ khi dữ liệu chưa đồng bộ và giữ đúng ranh giới v1.0 (mạng yếu, không offline nhiều ngày).
- **Nhược điểm:** `persist()` chỉ là đề nghị với trình duyệt, không đảm bảo tuyệt đối trên iOS nếu máy cạn dung lượng hoặc lâu không mở app.

### Phương án B: Dựng cảnh báo đẩy cục bộ hoặc sync engine nền nâng cao
- **Ưu điểm:** tăng khả năng nhắc người dùng mở app gửi dữ liệu.
- **Nhược điểm:** phức tạp và hạn chế hỗ trợ nền trên iOS WebKit; vượt xa phạm vi mạng yếu của v1.0.

### Phương án C: Không hiển thị số thao tác chờ gửi lâu ngày
- **Ưu điểm:** UI gọn hơn một chút.
- **Nhược điểm:** người dùng không biết thao tác cũ chưa lên server và có thể mất âm thầm nếu WebKit thu hồi IndexedDB.

## Hệ quả

- **Tích cực:** giảm xác suất trình duyệt tự dọn dữ liệu cache/hàng đợi và tăng khả năng nhận biết sớm khi có thao tác kẹt quá 24 giờ.
- **Tiêu cực:** cần lưu `created_at` (thời điểm tạo) cho mỗi phần tử trong hàng đợi mutation để tính mốc 24 giờ.
- **Rủi ro:** iOS vẫn có thể xóa IndexedDB khi cạn bộ nhớ hoặc người dùng gỡ icon PWA khỏi Home Screen. Cách giảm thiểu: nhắc người dùng mở và dùng PWA đã cài thay vì Safari, và cảnh báo rõ khi có thao tác chờ trên 24 giờ.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 1, 6)
- Báo cáo rà soát: [SEC-11](../reviews/2026-12-30-supabase-security-review.md#sec-11)
- Bổ sung cho: [0011-chien-luoc-mang-yeu.md](./0011-chien-luoc-mang-yeu.md)
- PWA và giới hạn iOS: [0002-xay-dung-dang-pwa.md](./0002-xay-dung-dang-pwa.md)
