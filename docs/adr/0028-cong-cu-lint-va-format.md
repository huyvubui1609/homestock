# 0028. Chọn công cụ lint và format (ESLint + Prettier)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30
- **Ngày chấp nhận:** 2026-12-30

## Bối cảnh

Quy trình CI cho mỗi PR yêu cầu bước kiểm tra lint và định dạng mã nguồn. `PRODUCT_SPEC.md` chưa chốt công cụ cụ thể. Hệ sinh thái React, TypeScript strict, Tailwind CSS, `shadcn/ui` và TanStack Router/Query có nhiều plugin lint đặc thù (hooks, accessibility, query keys).

## Quyết định

Sử dụng **ESLint** (flat config) kết hợp **Prettier** để kiểm tra tĩnh và định dạng mã nguồn JavaScript/TypeScript/CSS. Cấu hình chạy trong script `lint` và `format:check` của CI. Lý do giữ ESLint thay vì Biome: dự án cần bộ plugin `react-hooks`, `jsx-a11y` và `@tanstack/eslint-plugin-query`.

## Các phương án đã cân nhắc

### Phương án A: ESLint + Prettier (đề xuất)
- **Ưu điểm:** tương thích đầy đủ với hệ sinh thái React (`react-hooks`, `jsx-a11y`), TanStack Query và `shadcn/ui`; tài liệu phổ biến và dễ tích hợp editor.
- **Nhược điểm:** tốc độ chậm hơn công cụ viết bằng Rust; cần cấu hình tránh xung đột quy tắc format giữa ESLint và Prettier.

### Phương án B: Biome
- **Ưu điểm:** một công cụ duy nhất thay cả ESLint và Prettier, tốc độ rất nhanh, cấu hình gọn.
- **Nhược điểm:** một số plugin chuyên biệt (như quy tắc ESLint của TanStack Query/Router hoặc kiểm tra JSX a11y chi tiết) có thể chưa tương đương ESLint tại thời điểm khởi tạo M0.

### Phương án C: Oxlint + Prettier
- **Ưu điểm:** tốc độ lint rất nhanh.
- **Nhược điểm:** độ phủ plugin hệ sinh thái React/TanStack chưa rộng bằng ESLint.

## Hệ quả

- **Tích cực:** bắt sớm lỗi React hooks, TypeScript strict và accessibility cơ bản trước khi merge PR.
- **Tiêu cực:** thêm vài devDependencies và file cấu hình (`eslint.config.*`, `.prettierrc`).
- **Rủi ro:** cấu hình quá chặt từ đầu có thể làm chậm tốc độ code ở M0; nên bắt đầu với bộ quy tắc recommended cho TypeScript, React Hooks và a11y cơ bản.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8, 9, 10)
- Stack frontend: [0014-stack-frontend.md](./0014-stack-frontend.md)
- Quy trình CI/CD: [0021-moi-truong-va-quy-trinh-cicd.md](./0021-moi-truong-va-quy-trinh-cicd.md)
- Câu hỏi mở: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
