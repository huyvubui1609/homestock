# 0029. Ghim phiên bản Node.js LTS cho phát triển và CI

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30
- **Ngày chấp nhận:** 2026-12-30

## Bối cảnh

Vite, Vitest, Playwright, ESLint và quá trình build trên Cloudflare Pages đều chạy trên Node.js. `PRODUCT_SPEC.md` chưa chốt phiên bản Node.js tối thiểu hoặc thống nhất giữa máy dev, GitHub Actions và Cloudflare Pages.

## Quyết định

Ghim **bản Node.js Active LTS tại thời điểm làm M0** (dự kiến Node 26, xem [Node.js Previous Releases](https://nodejs.org/en/about/previous-releases)). Ở M0 kiểm tra Vite, Supabase CLI, Playwright và Cloudflare Pages build chạy được trên bản đó; nếu không tương thích thì dùng **Node 24 LTS**. Ghim thống nhất ở cả 3 nơi:
- File `.nvmrc` ở gốc repo (và/hoặc `.node-version` để Cloudflare Pages đọc trực tiếp).
- Trường `engines.node` trong `package.json`.
- Tham số `node-version-file` trong workflow GitHub Actions.

## Các phương án đã cân nhắc

### Phương án A: Ghim một bản Node.js LTS bằng `.nvmrc` + `engines` (đề xuất)
- **Ưu điểm:** đồng nhất hành vi giữa máy dev, CI và môi trường build Cloudflare Pages; tránh lỗi do lệch phiên bản lớn giữa các máy.
- **Nhược điểm:** cần cập nhật định kỳ khi nhánh LTS cũ hết vòng đời hỗ trợ.

### Phương án B: Luôn dùng bản Current mới nhất
- **Ưu điểm:** có tính năng JS/Node mới nhất sớm.
- **Nhược điểm:** dễ gặp lỗi tương thích với plugin Vite/ESLint/Playwright hoặc chưa được Cloudflare Pages hỗ trợ mặc định.

### Phương án C: Không ghim phiên bản (dùng mặc định của từng môi trường)
- **Ưu điểm:** không thêm file cấu hình.
- **Nhược điểm:** build pass trên máy dev nhưng có thể gãy trên CI hoặc Cloudflare Pages do khác phiên bản Node.

## Hệ quả

- **Tích cực:** môi trường build tái lập được và dễ nâng cấp có kiểm soát bằng một PR duy nhất.
- **Tiêu cực:** cần cập nhật số phiên bản khi chốt M0 và kiểm tra hỗ trợ thực tế trên Cloudflare Pages.
- **Rủi ro:** chưa ghi số phiên bản cố định vì chưa chạy bước khởi tạo M0; khi chốt cần cập nhật ADR này (hoặc thay thế nếu đổi nhánh LTS lớn).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8, 9, 10)
- Trình quản lý gói: [0026-trinh-quan-ly-goi.md](./0026-trinh-quan-ly-goi.md)
- Câu hỏi mở: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
