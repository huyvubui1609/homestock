# Câu hỏi mở và quyết định chờ chốt

Toàn bộ câu hỏi sản phẩm, ADR `Proposed` và chi tiết kỹ thuật trước đây đã được chốt ngày `2026-12-30`. Danh sách đầy đủ nằm trong [DECISIONS.md](./DECISIONS.md).

## 1. Đã chốt

| Chủ đề cũ | Quyết định đã chốt | Tham chiếu |
|---|---|---|
| Tên sản phẩm và domain | Tên chính thức **Kho Nhà** (slug `khonha`); mua `khonha.app` qua Cloudflare Registrar (staging `staging.khonha.app`), dự phòng `khonha.me` qua Student Pack nếu giá gia hạn năm 2 ổn. | [ADR 0030](./adr/0030-ten-san-pham-va-domain.md), D-001, D-067 |
| Món riêng tư (v1.0) | Không làm trong v1.0; nhà là đơn vị tin cậy, người ở ghép tạo nhà riêng, không thêm cột chờ sẵn. | [ADR 0031](./adr/0031-khong-co-mon-rieng-tu-v1.md), D-004 |
| Trình quản lý gói (0026) | `pnpm` + `pnpm-lock.yaml`, ghim qua `packageManager` (Corepack). | [ADR 0026](./adr/0026-trinh-quan-ly-goi.md), D-014 |
| Bố cục repo (0027) | Single app (`src/`, `supabase/`, `tests/`, `docs/`), không monorepo. | [ADR 0027](./adr/0027-cau-truc-thu-muc-mot-app.md), D-013 |
| Lint và format (0028) | ESLint flat config + Prettier. | [ADR 0028](./adr/0028-cong-cu-lint-va-format.md), D-016 |
| Phiên bản Node.js (0029) | Ghim bản Active LTS tại thời điểm làm M0 (dự kiến Node 26; fallback Node 24 LTS) ở `.nvmrc`, `engines.node`, GitHub Actions. | [ADR 0029](./adr/0029-phien-ban-node-js.md), D-015 |
| Khóa chống trùng `notification_log` | `UNIQUE (user_id, kind, ref_id)`; `sent_on` chỉ ghi nhận. Hạn dùng: id lô; sắp hết hàng: id dòng auto trong `shopping_list_items`. | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), D-035 |
| Quyền `admin` với lời mời và thành viên | `admin` chỉ tạo lời mời, đổi vai trò và xóa `member`/`viewer`. Chỉ `owner` thao tác với `admin`; không có lời mời `owner`. | [ADR 0033](./adr/0033-quyen-admin-va-gioi-han-loi-moi.md), D-047 |
| Nơi cưỡng chế rate limit lời mời | Trong Postgres ngay ở RPC `invite_accept` (bảng `invite_attempts`, > 10 lần sai/giờ theo `user_id`), khóa dòng lời mời `FOR UPDATE`. | [ADR 0033](./adr/0033-quyen-admin-va-gioi-han-loi-moi.md), D-047 |
| Bảo vệ `items.quantity` và `version` | `REVOKE UPDATE` rồi chỉ `GRANT UPDATE` 15 cột cho phép; trigger tăng `version` và `updated_at`; client kiểm tra `eq('version', v)`. | [ADR 0034](./adr/0034-bao-ve-cot-items-bang-column-grant.md), D-043 |
| Ràng buộc `barcode` trên món đã lưu trữ | `UNIQUE (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL`. | [ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md), D-029 |
| Đổi `items.pao_days` | Chỉ áp dụng cho lần mở sau; lô đang mở giữ `effective_expiry` cũ (kiểu `date` theo múi giờ nhà). | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), D-027 |
| Quy tắc danh sách mua tự động | `CHECK (restock_to IS NULL OR restock_to > min_quantity)`; mức cần đạt = `coalesce(restock_to, min_quantity + 1)`; chỉ tự gỡ `source = 'auto'`. | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), D-032 |
| Liên kết `purchases` khi đi chợ | Client sinh `purchase_id` (UUID) gửi kèm mọi `stock_purchase`; lần đầu upsert; thống kê dùng `total_paid` nếu có, không thì cộng `unit_price * quantity`. | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), D-033 |
| Nội dung `get_household_snapshot` | Món chưa lưu trữ, lô `quantity > 0`, toàn bộ danh mục/vị trí/người/cửa hàng (gồm đã lưu trữ), danh sách mua `open`, thông tin nhà và vai trò; không trả `stock_movements`. | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), D-034 |
| Tiền tệ ngoài VND | Giữ cột `households.currency` mặc định `'VND'`, chỉ dùng VND trong v1.0, không cho đổi trong cài đặt. | [ADR 0038](./adr/0038-cat-giam-pham-vi-v1.md), D-010 |
| Xóa tài khoản và xóa nhà ([DB-02](./reviews/2026-12-30-supabase-security-review.md#db-02)) | Xóa nhà đặt `deleted_at` (khôi phục 30 ngày, `pg_cron` xóa cứng sau đó kèm ảnh). Xóa tài khoản xóa `auth.users` qua Edge Function; cascade bảng cá nhân, `ON DELETE SET NULL` cho cột lịch sử. | [ADR 0037](./adr/0037-xoa-tai-khoan-va-xoa-nha.md), D-040 |
| Phạm vi unique của `client_op_id` ([SEC-01](./reviews/2026-12-30-supabase-security-review.md#sec-01)) | `UNIQUE (household_id, client_op_id)`. | [ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md), D-029 |
| Phạm vi sao lưu ([SEC-06](./reviews/2026-12-30-supabase-security-review.md#sec-06)) | Chỉ Cloudflare R2 (bỏ artifact), dump 3 file (roles, schema, data với `--data-only --use-copy` kèm `auth`), mã hóa `age`, giữ 30 ngày + 12 tháng; không sao lưu file ảnh Storage ở v1.0. | [ADR 0036](./adr/0036-pham-vi-sao-luu.md), D-069 |
| Partial unique `shopping_list_items` ([SEC-11](./reviews/2026-12-30-supabase-security-review.md#sec-11)) | `UNIQUE (household_id, item_id) WHERE status = 'open'`; gọi `navigator.storage.persist()` và cảnh báo thao tác chờ > 24 giờ. | [ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md), [ADR 0039](./adr/0039-luu-tru-ben-vung-tren-trinh-duyet.md), D-029, D-054 |
| Cắt giảm chi tiết v1.0 ([SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01)) | Bỏ `profiles.avatar_path`; chỉ backup lên Cloudflare R2; chỉ hỗ trợ VND. | [ADR 0038](./adr/0038-cat-giam-pham-vi-v1.md), [ADR 0036](./adr/0036-pham-vi-sao-luu.md), D-009, D-010, D-069 |

## 2. Còn mở

Không còn quyết định nào chờ chốt. Chỉ còn việc người dùng cần tự làm và các bước kiểm chứng gắn với từng mốc:

### Việc người dùng cần tự làm
- Kiểm tra còn trống và mua domain `khonha.app` qua Cloudflare Registrar (dự phòng `khonha.me` qua GitHub Student Pack nếu giá gia hạn năm 2 ổn, rồi tên khác) — cần trước khi cấu hình Resend/Google OAuth thật và trước M5 ([ADR 0030](./adr/0030-ten-san-pham-va-domain.md)).
- Tạo repo GitHub private và chuyển repo từ thư mục scratch của T3 sang `C:\Users\Vu Bui\StudioProjects\khonha` ([DECISIONS.md](./DECISIONS.md#9-cách-làm-việc-skills-subagents-ngôn-ngữ-git)).

### Việc kiểm chứng theo mốc
- **M0:** Xác nhận phiên bản Node.js Active LTS hiện hành (dự kiến Node 26; fallback Node 24 LTS) chạy tốt với Vite, Supabase CLI, Playwright và Cloudflare Pages ([ADR 0029](./adr/0029-phien-ban-node-js.md)).
- **M0:** Kiểm chứng quyền `EXECUTE` trên `private.has_role()` cho `authenticated` kết hợp `db_schemas` bằng pgTAP và gọi HTTP thật ([SEC-03](./reviews/2026-12-30-supabase-security-review.md#sec-03)).
- **M0:** Chạy `ui-ux-pro-max --design-system` lưu vào `docs/design/research/` và để `hallmark` chọn font (Be Vietnam Pro hoặc Inter) cùng hướng thiết kế trong `DESIGN.md` ([ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md)).
- **M1/M2/M5:** Kiểm tra thực tế `JWT expiry`, `rate_limit_otp`, `Redirect URLs`, Google OAuth trên iOS PWA standalone, Web Push và ZXing WASM/CSP.
- **M5:** Xác nhận lại chính xác các cờ lệnh `supabase db dump` (`roles`, `schema`, `data` kèm `auth`) theo tài liệu Supabase CLI hiện hành và diễn tập khôi phục vào Supabase local (lặp lại mỗi quý) ([ADR 0036](./adr/0036-pham-vi-sao-luu.md)).
