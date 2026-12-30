# 0027. Bố cục repository một ứng dụng (single app) thay vì monorepo

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30
- **Ngày chấp nhận:** 2026-12-30

## Bối cảnh

Dự án chỉ có một frontend PWA duy nhất (React + Vite) và một thư mục backend cấu hình/migration/Edge Functions cho Supabase. Chưa có app mobile native, dashboard admin riêng hay gói dùng chung nhiều repo. `PRODUCT_SPEC.md` chưa quy định bố cục thư mục.

## Quyết định

Dùng bố cục **một ứng dụng đơn (single app)** ở gốc repo (`src/` + `supabase/` + `tests/`):
- `src/`: mã nguồn React + TypeScript, service worker, i18n, schema Zod và type Supabase sinh tự động.
- `supabase/`: migrations SQL, seed mẫu, Edge Functions (Deno) và test pgTAP.
- `tests/`: kiểm thử Playwright.
- `docs/`: tài liệu và ADR.

Không dùng monorepo (Turborepo, Nx hoặc pnpm workspaces) ở v1.0.

## Các phương án đã cân nhắc

### Phương án A: Single app (`src/` + `supabase/`) (đề xuất)
- **Ưu điểm:** cấu hình build, lint, test, CI và Cloudflare Pages đơn giản nhất; không có tầng trừu tượng thừa.
- **Nhược điểm:** nếu sau v1.0 phát sinh nhiều app (ví dụ trang quản trị riêng hoặc app mobile native), sẽ cần tách gói chia sẻ lúc đó.

### Phương án B: Monorepo (workspaces + Turborepo)
- **Ưu điểm:** sẵn sàng tách `apps/web`, `packages/shared-schemas`, `apps/admin`.
- **Nhược điểm:** tốn thời gian cấu hình resolver cho Vite/TypeScript/Playwright/Cloudflare Pages ngay ở M0 trong khi chỉ có một app frontend.

## Hệ quả

- **Tích cực:** khởi động M0 nhanh, mọi đường dẫn ngắn gọn, không cần quản lý phụ thuộc nội bộ giữa các package.
- **Tiêu cực:** cần giữ ranh giới module sạch bên trong `src/` (ví dụ tách `src/schemas/` cho Zod và `src/lib/` cho logic thuần) để dễ tách sau nếu cần.
- **Rủi ro:** Supabase Edge Functions chạy trên runtime Deno nên import schema từ `src/` cần cẩn thận không kéo module chỉ có ở trình duyệt.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8, 10)
- Stack frontend: [0014-stack-frontend.md](./0014-stack-frontend.md)
- Trình quản lý gói: [0026-trinh-quan-ly-goi.md](./0026-trinh-quan-ly-goi.md)
- Câu hỏi mở: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)
