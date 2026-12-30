# 0026. Chọn trình quản lý gói JavaScript (`pnpm`)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30
- **Ngày chấp nhận:** 2026-12-30

## Bối cảnh

`PRODUCT_SPEC.md` chưa chốt trình quản lý gói (package manager) cho dự án frontend. Mốc M0 cần thống nhất một công cụ duy nhất cùng lockfile trong repo để máy dev, GitHub Actions CI và Cloudflare Pages cài đúng một cây dependency.

## Quyết định

Sử dụng **`pnpm`** kèm file `pnpm-lock.yaml`, khóa phiên bản bằng trường `packageManager` trong `package.json` (quản lý qua Corepack).

## Các phương án đã cân nhắc

### Phương án A: `pnpm` (đề xuất)
- **Ưu điểm:** cài nhanh, tiết kiệm dung lượng ổ đĩa nhờ store dùng chung, quản lý `node_modules` nghiêm ngặt (giảm lỗi dùng dependency ngầm chưa khai báo), hỗ trợ tốt trên GitHub Actions và Cloudflare Pages.
- **Nhược điểm:** cần cài sẵn `pnpm` (hoặc bật qua Corepack) trên máy phát triển và CI.

### Phương án B: `npm`
- **Ưu điểm:** đi kèm sẵn Node.js, không phải cài thêm công cụ.
- **Nhược điểm:** cài chậm hơn và `node_modules` phẳng dễ che giấu dependency thiếu trong `package.json`.

### Phương án C: `bun`
- **Ưu điểm:** tốc độ cài rất nhanh.
- **Nhược điểm:** không thay thế hoàn toàn Node/Vitest/Playwright trên mọi môi trường CI hoặc plugin Vite; thêm biến số tương thích không cần thiết cho M0.

## Hệ quả

- **Tích cực:** lockfile gọn, tái lập môi trường CI/CD nhất quán và phát hiện sớm dependency khai báo thiếu.
- **Tiêu cực:** mọi hướng dẫn chạy lệnh và workflow CI phải dùng thống nhất `pnpm` thay vì trộn `npm`.
- **Rủi ro:** Cloudflare Pages có thể cần đặt biến/phiên bản `pnpm` phù hợp để khớp `packageManager` (cần kiểm tra khi thiết lập M0).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8, 10)
- Cấu trúc repo: [0027-cau-truc-thu-muc-mot-app.md](./0027-cau-truc-thu-muc-mot-app.md)
- Phiên bản Node.js: [0029-phien-ban-node-js.md](./0029-phien-ban-node-js.md)
- Câu hỏi mở: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
