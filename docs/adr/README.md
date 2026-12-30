# Mục lục quyết định kiến trúc (ADR)

Các quyết định kỹ thuật của Kho Nhà được ghi lại theo quy định tại [0001-record-architecture-decisions.md](./0001-record-architecture-decisions.md). Mẫu tạo ADR mới nằm ở [0000-template.md](./0000-template.md).

## Danh sách ADR

| Số | Quyết định | Trạng thái | Ngày |
|---|---|---|---|
| 0001 | [Ghi lại quyết định kiến trúc bằng ADR](./0001-record-architecture-decisions.md) | Accepted | 2026-12-30 |
| 0002 | [Xây dựng ứng dụng dưới dạng PWA thay vì app native](./0002-build-as-pwa.md) | Accepted | 2026-12-30 |
| 0003 | [Dùng Supabase làm backend thay vì tự xây API server](./0003-use-supabase-backend.md) | Accepted | 2026-12-30 |
| 0004 | [Mô hình đa nhà (multi-tenancy) và phân quyền bằng RLS](./0004-multi-household-tenancy-and-rls.md) | Accepted | 2026-12-30 |
| 0005 | [Quy ước thiết kế database](./0005-database-conventions.md) | Accepted | 2026-12-30 |
| 0006 | [Phân loại món theo 3 chiều độc lập](./0006-three-classification-dimensions.md) | Accepted | 2026-12-30 |
| 0007 | [Sao chép bộ mẫu vào từng nhà thay vì dùng chung](./0007-copy-templates-per-household.md) | Accepted | 2026-12-30 |
| 0008 | [Đếm số lượng theo bao bì bằng số nguyên](./0008-integer-package-counting.md) | Accepted | 2026-12-30 |
| 0009 | [Quản lý lô và hạn sử dụng (bao gồm hạn sau khi mở nắp)](./0009-lots-and-expiry.md) | Accepted | 2026-12-30 |
| 0010 | [Thay đổi tồn kho chỉ qua hàm Postgres nguyên tử](./0010-stock-changes-via-postgres-functions.md) | Accepted | 2026-12-30 |
| 0011 | [Chiến lược xử lý mạng yếu (hàng đợi mutation, không offline hoàn toàn)](./0011-weak-network-strategy.md) | Accepted | 2026-12-30 |
| 0012 | [Xác thực bằng email OTP 6 số và Google qua Resend SMTP](./0012-otp-and-google-auth.md) | Accepted | 2026-12-30 |
| 0013 | [Cơ chế lời mời bằng token ngẫu nhiên chỉ lưu hash SHA-256](./0013-hashed-invite-tokens.md) | Accepted | 2026-12-30 |
| 0014 | [Stack công nghệ frontend](./0014-frontend-stack.md) | Accepted | 2026-12-30 |
| 0015 | [Đóng gói PWA bằng `vite-plugin-pwa` chế độ `injectManifest`](./0015-pwa-inject-manifest.md) | Accepted | 2026-12-30 |
| 0016 | [Quét mã vạch bằng polyfill `barcode-detector`](./0016-barcode-scanning.md) | Accepted | 2026-12-30 |
| 0017 | [Nén ảnh trên client thành WebP và lưu trong bucket private](./0017-product-images.md) | Accepted | 2026-12-30 |
| 0018 | [Dùng Supabase Realtime cho danh sách mua sắm](./0018-realtime-shopping-list.md) | Accepted | 2026-12-30 |
| 0019 | [Thông báo web push tổng hợp hằng ngày qua `pg_cron` và Edge Function](./0019-daily-web-push-digest.md) | Accepted | 2026-12-30 |
| 0020 | [Host frontend trên Cloudflare Pages thay vì GitHub Pages](./0020-cloudflare-pages-hosting.md) | Accepted | 2026-12-30 |
| 0021 | [Tách môi trường staging/production và quy trình CI/CD](./0021-environments-and-cicd.md) | Accepted | 2026-12-30 |
| 0022 | [Sao lưu database hằng đêm bằng `supabase db dump` và mã hóa `age`](./0022-nightly-database-backup.md) | Superseded by [0036](./0036-backup-scope.md) | 2026-12-30 |
| 0023 | [Chiến lược kiểm thử đa tầng (Vitest, Playwright, pgTAP)](./0023-testing-strategy.md) | Accepted | 2026-12-30 |
| 0024 | [Giám sát lỗi runtime bằng Sentry gói free](./0024-sentry-error-monitoring.md) | Accepted | 2026-12-30 |
| 0025 | [Bắt buộc chốt domain riêng trước khi đưa người nhà dùng](./0025-own-domain-required.md) | Accepted | 2026-12-30 |
| 0026 | [Chọn trình quản lý gói JavaScript (`pnpm`)](./0026-package-manager.md) | Accepted | 2026-12-30 |
| 0027 | [Bố cục repository một ứng dụng (single app) thay vì monorepo](./0027-single-app-layout.md) | Accepted | 2026-12-30 |
| 0028 | [Chọn công cụ lint và format (ESLint + Prettier)](./0028-lint-and-format-tooling.md) | Accepted | 2026-12-30 |
| 0029 | [Ghim phiên bản Node.js LTS cho phát triển và CI](./0029-nodejs-version.md) | Accepted | 2026-12-30 |
| 0030 | [Chốt tên sản phẩm Kho Nhà và domain `khonha.app`](./0030-product-name-and-domain.md) | Accepted | 2026-12-30 |
| 0031 | [Không hỗ trợ món riêng tư trong v1.0](./0031-no-private-items-in-v1.md) | Accepted | 2026-12-30 |
| 0032 | [Phạm vi ràng buộc `UNIQUE` theo nhà](./0032-household-scoped-unique-constraints.md) | Accepted | 2026-12-30 |
| 0033 | [Quyền `admin`, khóa đồng thời và rate limit lời mời trong Postgres](./0033-admin-permissions-and-invite-limits.md) | Accepted | 2026-12-30 |
| 0034 | [Bảo vệ cột nhạy cảm của `items` bằng column-level GRANT](./0034-items-column-grants.md) | Accepted | 2026-12-30 |
| 0035 | [Quy tắc chi tiết cho kho, mua sắm, snapshot và thông báo](./0035-stock-shopping-notification-rules.md) | Accepted | 2026-12-30 |
| 0036 | [Phạm vi sao lưu database hằng đêm lên Cloudflare R2](./0036-backup-scope.md) | Accepted | 2026-12-30 |
| 0037 | [Cơ chế xóa nhà và xóa tài khoản](./0037-account-and-household-deletion.md) | Accepted | 2026-12-30 |
| 0038 | [Cắt giảm phạm vi v1.0 (`avatar_path` và đa tiền tệ)](./0038-v1-scope-cuts.md) | Accepted | 2026-12-30 |
| 0039 | [Lưu trữ bền vững trên trình duyệt cho hàng đợi chờ gửi](./0039-persistent-browser-storage.md) | Accepted | 2026-12-30 |
| 0040 | [Phân vai 5 skill UI và nguyên tắc thiết kế v1.0](./0040-ui-skill-roles-and-design-principles.md) | Accepted | 2026-12-30 |

## Cách thêm ADR mới

1. Sao chép [0000-template.md](./0000-template.md) thành `NNNN-kebab-case-vietnamese-without-diacritics.md` với số tiếp theo trong bảng trên.
2. Điền đầy đủ các mục bắt buộc; đặt trạng thái ban đầu là `Proposed` (hoặc `Accepted` nếu quyết định đã chốt xong).
3. Nếu thay thế một ADR cũ, **không** viết lại nội dung ADR cũ. Tạo ADR mới và đổi dòng `Trạng thái` của ADR cũ thành `Superseded by NNNN` kèm link.
4. Cập nhật bảng danh sách trong file này và cập nhật [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) nếu ADR còn ở trạng thái `Proposed`.
