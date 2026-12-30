# Kho Nhà

Ứng dụng web tiến bộ (PWA) quản lý đồ dùng gia đình: theo dõi số lượng theo bao bì, hạn sử dụng và hạn sau mở nắp, lịch sử biến động kho, danh sách mua sắm realtime, nhắc nhở web push và thống kê chi tiêu. Hỗ trợ mở app khi mạng yếu, xem dữ liệu đã cache và xếp hàng thao tác tự gửi lại.

Tên sản phẩm chính thức là **Kho Nhà** (slug `khonha`, domain dự kiến `khonha.app`; xem [DECISIONS.md](docs/DECISIONS.md)).

## Trạng thái

Đang ở giai đoạn tài liệu. Chưa có mã nguồn ứng dụng hay cấu hình Supabase.
Mốc triển khai tiếp theo: **M0 Nền móng** theo mục 10 của [PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Tài liệu

- [Đặc tả sản phẩm](docs/PRODUCT_SPEC.md) — phạm vi v1.0, vai trò, thiết kế database, bảo mật, lộ trình M0–M5.
- [Nhật ký quyết định](docs/DECISIONS.md) — tổng hợp toàn bộ quyết định đã chốt.
- [Mục lục tài liệu](docs/README.md)
- [Kiến trúc hệ thống](docs/ARCHITECTURE.md)
- [Thuật ngữ](docs/GLOSSARY.md)
- [Câu hỏi còn mở](docs/OPEN_QUESTIONS.md)
- [Nhật ký quyết định kiến trúc (ADR)](docs/adr/README.md)
- [Hướng dẫn cho AI agent](AGENTS.md) (tiếng Anh)

## Công nghệ dự kiến

| Lớp | Lựa chọn |
|---|---|
| Ngôn ngữ | TypeScript strict |
| UI | React, Vite, Tailwind CSS, shadcn/ui (Radix) |
| Routing và dữ liệu | TanStack Router, TanStack Query (persist IndexedDB) |
| Form và kiểm tra dữ liệu | React Hook Form, Zod (dùng chung schema) |
| PWA | `vite-plugin-pwa` chế độ `injectManifest` |
| Quét mã vạch | Polyfill `barcode-detector` (Chrome API / ZXing WebAssembly) |
| i18n | i18next (tiếng Việt mặc định) |
| Backend | Supabase (Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron`) |
| Email | Resend qua SMTP |
| Theo dõi lỗi | Sentry |
| Hosting và CI/CD | Cloudflare Pages, GitHub Actions |
| Kiểm thử | Vitest + Testing Library, Playwright (Chromium + WebKit), pgTAP |
| Migration | Supabase CLI |
