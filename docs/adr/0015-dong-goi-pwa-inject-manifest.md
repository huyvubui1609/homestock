# 0015. Đóng gói PWA bằng `vite-plugin-pwa` chế độ `injectManifest`

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

App cần hai khả năng trong service worker: (1) precache toàn bộ app shell bằng Workbox để mở được khi mạng yếu hoặc mất mạng, và (2) lắng nghe sự kiện `push` và `notificationclick` để hiển thị thông báo web push hằng ngày (và mở đúng màn hình khi người dùng chạm thông báo).

## Quyết định

Dùng `vite-plugin-pwa` với chiến lược `injectManifest`.

Viết file service worker tùy chỉnh (TypeScript) dùng các module Workbox để precache manifest được plugin chèn vào lúc build, đồng thời tự xử lý các listener `push` và `notificationclick`.

## Các phương án đã cân nhắc

### Phương án A: `vite-plugin-pwa` chế độ `injectManifest` (được chọn)
- **Ưu điểm:** vẫn tận dụng được cơ chế tự sinh precache manifest của Workbox và tích hợp Vite, đồng thời toàn quyền viết handler `push`, `notificationclick` và logic cập nhật SW.
- **Nhược điểm:** phải tự bảo trì file SW tùy chỉnh và test vòng đời cập nhật phiên bản mới.

### Phương án B: `vite-plugin-pwa` chế độ `generateSW`
- **Ưu điểm:** cấu hình ít nhất, không cần tự viết file SW.
- **Nhược điểm:** Workbox tự sinh toàn bộ SW nên không viết trực tiếp được custom handler cho web push và điều hướng khi bấm thông báo.

### Phương án C: Viết service worker thủ công không qua Workbox
- **Ưu điểm:** không phụ thuộc plugin build.
- **Nhược điểm:** phải tự quản lý danh sách asset hash để precache và dọn cache cũ, rất dễ gây lỗi cache kẹt bản cũ.

## Hệ quả

- **Tích cực:** gộp gọn precache app shell và xử lý web push trong một service worker duy nhất.
- **Tiêu cực:** cần test cẩn thận trên cả Chromium và WebKit/iOS khi triển khai bản build mới để tránh người dùng kẹt ở bản JS cũ.
- **Rủi ro:** cấu hình cache sai cho file `index.html` hoặc SW file có thể làm chậm cập nhật; cần thiết lập header cache phù hợp trong `_headers` (xem ADR 0020).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 6, 8)
- Chiến lược mạng yếu: [0011-chien-luoc-mang-yeu.md](./0011-chien-luoc-mang-yeu.md)
- Thông báo web push: [0019-thong-bao-web-push-hang-ngay.md](./0019-thong-bao-web-push-hang-ngay.md)
- Hosting Cloudflare Pages: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
