# Nhật ký quyết định dự án Kho Nhà

Tài liệu này gom toàn bộ quyết định sản phẩm, kiến trúc, kỹ thuật và cách làm việc đã chốt cho **Kho Nhà** tính đến ngày `2026-12-30`.

Lý do chi tiết, phương án đã cân nhắc và hệ quả của từng quyết định nằm trong [mục lục ADR](./adr/README.md). Tài liệu này chỉ tóm tắt để tra cứu nhanh một chỗ và **bắt buộc cập nhật cùng lúc** mỗi khi thêm hoặc thay thế một quyết định.

## 1. Phạm vi sản phẩm

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-001 | Tên sản phẩm chính thức là **Kho Nhà**; slug dùng trong code, repo, package và bucket là `khonha`. | Chốt định danh trước khi mua domain và khởi tạo repo | [ADR 0030](./adr/0030-ten-san-pham-va-domain.md), [PRODUCT_SPEC.md mục 11](./PRODUCT_SPEC.md#11-các-điểm-đã-chốt) | Accepted |
| D-002 | Phát triển đầy đủ bản v1.0 qua các mốc M0–M5 rồi mới đưa người nhà dùng, không ra MVP. | Đưa người nhà dùng ngay bản hoàn chỉnh | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [mục 10](./PRODUCT_SPEC.md#10-kế-hoạch-xây-dựng) | Accepted |
| D-003 | Xây dựng kiến trúc đa nhà ngay từ đầu (nhà mình dùng trước, sẵn sàng cho nhiều gia đình đăng ký). | Tránh phải làm lại phân quyền khi mở rộng | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md) | Accepted |
| D-004 | Không hỗ trợ món riêng tư trong v1.0; nhà là đơn vị tin cậy, mọi thành viên thấy mọi món và người ở ghép tạo nhà riêng. | Giữ gọn RLS/UI, không thêm cột chờ sẵn | [ADR 0031](./adr/0031-khong-co-mon-rieng-tu-v1.md) | Accepted |
| D-005 | Đếm số lượng tồn kho theo đơn vị bao bì (`unit_label`) bằng số nguyên; dung tích/khối lượng lưu riêng để hiển thị và tính giá theo đơn vị. | Giảm ma sát nhập liệu, tránh sai số lẻ | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [ADR 0008](./adr/0008-dem-so-luong-theo-bao-bi-so-nguyen.md) | Accepted |
| D-006 | Hỗ trợ theo dõi hạn sử dụng và hạn sau khi mở nắp (PAO) ngay trong v1.0. | Đáp ứng thực tế với sữa, thuốc, mỹ phẩm | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [ADR 0009](./adr/0009-quan-ly-lo-va-han-su-dung.md) | Accepted |
| D-007 | Không làm offline hoàn toàn nhiều ngày trong v1.0; bắt buộc mở app khi mạng yếu, xem cache và xếp hàng thao tác tự gửi lại. | Đủ cho siêu thị/hầm gửi xe, tránh độ phức tạp CRDT | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [ADR 0011](./adr/0011-chien-luoc-mang-yeu.md) | Accepted |
| D-008 | Hoãn catalog sản phẩm dùng chung, dự đoán ngày hết hàng, offline nhiều ngày và gói trả phí sang sau v1.0. | Giới hạn phạm vi bản phát hành đầu | [PRODUCT_SPEC.md mục 5](./PRODUCT_SPEC.md#để-sau-v10) | Accepted |
| D-009 | Bỏ cột `profiles.avatar_path` trong v1.0; hiển thị chữ cái đầu và màu nền cho thành viên. | Chưa có UI tải avatar, tránh tạo bucket thừa | [ADR 0038](./adr/0038-cat-giam-pham-vi-v1.md), [SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01) | Accepted |
| D-010 | Chỉ dùng tiền tệ VND trong v1.0 (giữ cột `households.currency` mặc định `'VND'`, bỏ tùy chọn đổi tiền tệ khỏi cài đặt và wizard, format bằng `Intl.NumberFormat('vi-VN', { style: 'currency', currency })`). | Tránh làm formatter đa tiền tệ chưa cần dùng | [ADR 0038](./adr/0038-cat-giam-pham-vi-v1.md), [SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01) | Accepted |

## 2. Kiến trúc và nền tảng

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-011 | Xây dựng ứng dụng dạng PWA chạy trên Android, iOS và máy tính thay vì app native hay wrapper. | Một codebase, không cần Apple Developer | [PRODUCT_SPEC.md mục 1](./PRODUCT_SPEC.md#1-phạm-vi-đã-chốt), [ADR 0002](./adr/0002-xay-dung-dang-pwa.md) | Accepted |
| D-012 | Dùng Supabase (Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron`) làm backend duy nhất, không tự xây API server. | Đủ thành phần, có transaction quan hệ và gói free | [ADR 0003](./adr/0003-dung-supabase-lam-backend.md) | Accepted |
| D-013 | Tổ chức repo theo bố cục một ứng dụng đơn (`src/`, `supabase/`, `tests/`, `docs/`), không dùng monorepo. | Cấu hình build và CI đơn giản nhất cho v1.0 | [ADR 0027](./adr/0027-cau-truc-thu-muc-mot-app.md) | Accepted |
| D-014 | Dùng `pnpm` kèm `pnpm-lock.yaml`, ghim phiên bản qua `packageManager` trong `package.json` (Corepack). | Cài nhanh, quản lý dependency chặt hơn npm | [ADR 0026](./adr/0026-trinh-quan-ly-goi.md) | Accepted |
| D-015 | Ghim Node.js bản Active LTS tại thời điểm làm M0 (dự kiến Node 26; fallback Node 24 LTS nếu Vite, Supabase CLI, Playwright hoặc Cloudflare Pages chưa chạy được) ở `.nvmrc`, `engines.node` và GitHub Actions. | Đồng bộ máy dev, CI và môi trường build | [ADR 0029](./adr/0029-phien-ban-node-js.md) | Accepted |
| D-016 | Dùng ESLint (flat config) kết hợp Prettier thay vì Biome. | Cần plugin `react-hooks`, `jsx-a11y`, `@tanstack/eslint-plugin-query` | [ADR 0028](./adr/0028-cong-cu-lint-va-format.md) | Accepted |
| D-017 | Đóng gói PWA bằng `vite-plugin-pwa` chế độ `injectManifest`. | Cần service worker riêng cho `push` và `notificationclick` | [ADR 0015](./adr/0015-dong-goi-pwa-inject-manifest.md) | Accepted |
| D-018 | Quét mã vạch bằng polyfill `barcode-detector` (API gốc trên Android Chrome, fallback ZXing WebAssembly trên iOS). | Một API dùng chung cho Android và iOS | [ADR 0016](./adr/0016-quet-ma-vach-barcode-detector.md) | Accepted |
| D-019 | Nén ảnh trên client thành WebP (~100 KB) và lưu trong bucket private theo đường dẫn `{household_id}/{item_id}.webp`. | Tiết kiệm 1 GB free và cô lập ảnh theo nhà | [ADR 0017](./adr/0017-xu-ly-va-luu-tru-anh-san-pham.md) | Accepted |
| D-020 | Bật Supabase Realtime (`postgres_changes`) chỉ cho bảng `shopping_list_items`. | Tránh hai người đi chợ mua trùng, giữ nhẹ tải kết nối | [ADR 0018](./adr/0018-realtime-cho-danh-sach-mua-sam.md) | Accepted |
| D-021 | Gửi thông báo web push dạng bản tin tổng hợp (digest) mỗi ngày một lần qua `pg_cron` và Edge Function. | Ít làm phiền, theo múi giờ nhà và tùy chọn từng người | [ADR 0019](./adr/0019-thong-bao-web-push-hang-ngay.md) | Accepted |

## 3. Database

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-022 | Áp dụng quy ước schema: khóa chính `UUID`, cột kiểm toán (`created_at`, `updated_at`, `created_by`), lưu trữ mềm (`archived_at` / `deleted_at`) và tiền lưu `BIGINT` theo đơn vị nhỏ nhất. | Tạo dữ liệu ngoại tuyến, giữ lịch sử, tránh sai số float | [ADR 0005](./adr/0005-quy-uoc-database.md) | Accepted |
| D-023 | Dùng UUIDv4 (`gen_random_uuid()`, `crypto.randomUUID()`) ở v1.0; chỉ xem lại UUIDv7 khi `stock_movements` vượt vài chục triệu dòng. | Đủ nhanh ở quy mô hộ gia đình, không thêm dependency | [DB-05](./reviews/2026-12-30-supabase-security-review.md#db-05) | Accepted |
| D-024 | Phân loại món theo 3 chiều độc lập: danh mục (cây 2 cấp), vị trí và người dùng đồ (`persons` qua `item_persons`; không có dòng nghĩa là cả nhà). | Lọc/nhóm linh hoạt, hỗ trợ người không dùng app | [ADR 0006](./adr/0006-ba-chieu-phan-loai-doc-lap.md) | Accepted |
| D-025 | Sao chép bảng mẫu (`category_templates`, `location_templates`, `item_templates`) vào từng nhà khi tạo nhà thay vì dùng chung. | Nhà tự sửa không ảnh hưởng nhau, RLS đơn giản | [ADR 0007](./adr/0007-sao-chep-mau-vao-tung-nha.md) | Accepted |
| D-026 | Luôn lưu tồn kho trong `stock_lots` (kể cả món không theo dõi hạn), tách lô khi mở 1 cái và trừ theo thứ tự: đang mở → hạn hiệu lực sớm → mua sớm. | Một luồng kho duy nhất, theo dõi chính xác hạn và giá | [ADR 0009](./adr/0009-quan-ly-lo-va-han-su-dung.md) | Accepted |
| D-027 | `effective_expiry` kiểu `date`, tính theo ngày ở múi giờ của nhà (`(opened_at AT TIME ZONE h.timezone)::date + pao_days`); đổi `items.pao_days` chỉ áp dụng cho lần mở sau. | Tránh lệch 1 ngày do UTC và giữ nguyên lô đang mở | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md), [DB-03](./reviews/2026-12-30-supabase-security-review.md#db-03) | Accepted |
| D-028 | Mọi thay đổi tồn kho đi qua 6 hàm Postgres nguyên tử (`stock_purchase`, `stock_consume`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`); hoàn tác ghi biến động ngược (`type = 'undo'`, `reverts_id`). | Đảm bảo ACID, cache khớp lô và giữ đủ lịch sử | [ADR 0010](./adr/0010-thay-doi-kho-qua-ham-postgres.md) | Accepted |
| D-029 | Phạm vi unique theo nhà: `stock_movements (household_id, client_op_id)`, `shopping_list_items (household_id, item_id) WHERE status = 'open'` và `items (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL`. | Chặn dò/rò rỉ chéo nhà và cho phép dùng lại barcode đã lưu trữ | [ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md), [SEC-01](./reviews/2026-12-30-supabase-security-review.md#sec-01), [SEC-11](./reviews/2026-12-30-supabase-security-review.md#sec-11) | Accepted |
| D-030 | Ngoại lệ index không bắt đầu bằng `household_id` chỉ còn `household_invites.token_hash` và `push_subscriptions.endpoint`. | Khớp quy ước cô lập đa nhà sau D-029 | [ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md) | Accepted |
| D-031 | Thêm partial unique index `stock_movements (household_id, reverts_id) WHERE reverts_id IS NOT NULL`, chặn hoàn tác dòng `undo` và từ chối hoàn tác nếu lô không đủ số lượng. | Chống hoàn tác một biến động hai lần | [DB-01](./reviews/2026-12-30-supabase-security-review.md#db-01) | Accepted |
| D-032 | Ràng buộc `CHECK (restock_to IS NULL OR restock_to > min_quantity)`; mức cần đạt là `coalesce(restock_to, min_quantity + 1)`; khi kho đủ chỉ tự gỡ dòng `source = 'auto'` (chuyển `dismissed`), giữ dòng `manual`. | Số cần mua luôn dương và không xóa mục tự thêm | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md) | Accepted |
| D-033 | Chế độ đi chợ: client sinh `purchase_id` (UUID) gửi kèm mọi `stock_purchase` (lần đầu upsert tạo `purchases`); thống kê dùng `total_paid` nếu có, không thì cộng `unit_price * quantity`, lệch nhau giữ cả hai. | Gom hóa đơn gọn, không ép khớp số thực trả | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md) | Accepted |
| D-034 | `get_household_snapshot` trả món chưa lưu trữ, lô có `quantity > 0`, toàn bộ danh mục/vị trí/người/cửa hàng (kể cả đã lưu trữ), danh sách mua `status = 'open'`, thông tin nhà và vai trò; không trả `stock_movements`. | Giữ payload gọn và vẫn hiện tên tham chiếu cũ | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md) | Accepted |
| D-035 | `notification_log` đặt `UNIQUE (user_id, kind, ref_id)` (`sent_on` chỉ ghi nhận); hạn dùng đặt `ref_id` là id lô, sắp hết hàng đặt `ref_id` là id dòng auto trong `shopping_list_items`. | Mỗi đợt cảnh báo chỉ nhắc đúng một lần | [ADR 0035](./adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md) | Accepted |
| D-036 | Dùng composite FK `(household_id, id)` cho mọi quan hệ cùng nhà (`item_persons`, `items`, `stock_lots`, `stock_movements`, `categories.parent_id`, `persons.linked_user_id`, `notification_prefs`). | Chặn liên kết chéo nhà ngay tại DB | [SEC-02](./reviews/2026-12-30-supabase-security-review.md#sec-02) | Accepted |
| D-037 | Khóa `items` theo `ORDER BY id FOR UPDATE` khi RPC chạm nhiều món, giữ transaction ngắn và ghi rõ `PK (user_id, household_id)` trên `notification_prefs`. | Chống deadlock và chốt khóa chính rõ ràng | [DB-04](./reviews/2026-12-30-supabase-security-review.md#db-04) | Accepted |
| D-038 | Thêm `CHECK` dấu cho `stock_movements.delta` theo `type`, giá/ngưỡng `>= 0` và bật `FORCE ROW LEVEL SECURITY`. | Chặn dữ liệu sai dấu và tăng lớp phòng vệ RLS | [DB-06](./reviews/2026-12-30-supabase-security-review.md#db-06) | Accepted |
| D-039 | Tạo index cho mọi cột FK, index đảo chiều `household_members(user_id, household_id)` và `notification_prefs(household_id, user_id)`, và thu gọn partial index `stock_lots` với `effective_expiry IS NOT NULL`. | Tăng tốc JOIN, RLS, digest và thao tác xóa user | [PERF-01](./reviews/2026-12-30-supabase-security-review.md#perf-01) | Accepted |
| D-040 | Xóa nhà đặt `households.deleted_at` (owner khôi phục được trong 30 ngày, sau đó `pg_cron` hằng ngày xóa cứng kèm thư mục ảnh `{household_id}/`); xóa tài khoản xóa `auth.users` qua Edge Function (cascade bảng cá nhân, `ON DELETE SET NULL` cho cột kiểm toán và `persons.linked_user_id`). | Cho phép hoàn tác xóa nhà và giữ lịch sử kho | [ADR 0037](./adr/0037-xoa-tai-khoan-va-xoa-nha.md), [DB-02](./reviews/2026-12-30-supabase-security-review.md#db-02) | Accepted |

## 4. Bảo mật và phân quyền

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-041 | Cô lập đa nhà trên một database chung: bật RLS trên mọi bảng, 4 vai trò (`owner`, `admin`, `member`, `viewer`), mỗi nhà đúng một `owner`, kiểm tra quyền qua `has_role()`. | Cưỡng chế phân quyền ngay ở tầng Postgres | [ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md) | Accepted |
| D-042 | Đặt `has_role()` trong schema `private` (`SECURITY DEFINER`, `SET search_path = ''`, lọc `deleted_at IS NULL`, bọc `(SELECT auth.uid())`), `REVOKE EXECUTE` khỏi `PUBLIC, anon`, policy dùng `TO authenticated` + `WITH CHECK` và view (nếu có) dùng `security_invoker = true`. | Ẩn hàm nội bộ khỏi PostgREST và cứng hóa RLS | [SEC-03](./reviews/2026-12-30-supabase-security-review.md#sec-03) | Accepted |
| D-043 | Bảo vệ cột của `items` bằng `REVOKE UPDATE ON items FROM authenticated` rồi `GRANT UPDATE` chỉ 15 cột cho phép (loại trừ `quantity`, `version`, `household_id`, `id`, `created_*`); trigger tự tăng `version` và cập nhật `updated_at`; client kiểm tra `eq('version', v)`. | Chặn sửa tồn kho trực tiếp và báo xung đột sửa đồng thời | [ADR 0034](./adr/0034-bao-ve-cot-items-bang-column-grant.md) | Accepted |
| D-044 | Xác thực bằng email + OTP 6 số (chính) và Google OAuth (phụ) qua Resend SMTP; không dùng magic link và không hỗ trợ Sign in with Apple. | Khớp vùng lưu trữ tách rời trên iOS PWA | [ADR 0012](./adr/0012-xac-thuc-otp-va-google.md) | Accepted |
| D-045 | Khai báo `Site URL` chính xác và `Redirect URLs` allow-list hẹp, đếm ngược 60 giây khi gửi lại OTP, dùng scoped PAT cho `SUPABASE_ACCESS_TOKEN` và tách GitHub Environments `staging`/`production`. | Chống open redirect, tránh 429 OTP và giới hạn quyền token CI | [SEC-09](./reviews/2026-12-30-supabase-security-review.md#sec-09) | Accepted |
| D-046 | Lời mời dùng token ngẫu nhiên 32 byte (`https://<domain>/join/<token>`), DB chỉ lưu `token_hash` SHA-256 kèm `expires_at`, `max_uses`, `revoked_at`. | Lộ DB/backup không làm lộ link mời đang hoạt động | [ADR 0013](./adr/0013-co-che-loi-moi-bang-hash-token.md) | Accepted |
| D-047 | `admin` chỉ tạo lời mời, đổi vai trò và xóa `member`/`viewer` (chỉ `owner` thao tác với `admin`, không có lời mời `owner`); `invite_accept` khóa dòng `FOR UPDATE` và rate limit > 10 lần sai/giờ theo `user_id` qua bảng `invite_attempts`. | Chống leo thang quyền, vượt `max_uses` và dò token | [ADR 0033](./adr/0033-quyen-admin-va-gioi-han-loi-moi.md), [SEC-05](./reviews/2026-12-30-supabase-security-review.md#sec-05) | Accepted |
| D-048 | Giới hạn bucket `item-images` (`file_size_limit` 512 KB, `allowed_mime_types = ['image/webp']`), kiểm tra regex đường dẫn trước khi ép `::uuid`, tạo đủ policy `SELECT`/`INSERT`/`UPDATE`/`DELETE`. | Chặn file sai loại/quá cỡ và hỗ trợ ghi đè `upsert` | [SEC-04](./reviews/2026-12-30-supabase-security-review.md#sec-04) | Accepted |
| D-049 | `pg_cron` gọi Edge Function digest qua `pg_net` với `project_url` và `cron_secret` đọc từ Supabase Vault; Edge Function xác thực caller và kiểm tra lại tư cách thành viên trước khi gửi. | Không lưu khóa rõ trong `cron.job`, chống gọi trái phép | [SEC-07](./reviews/2026-12-30-supabase-security-review.md#sec-07) | Accepted |
| D-050 | Thu hồi quyền `DELETE` trực tiếp từ `authenticated` trên `shopping_list_items`, chỉ đổi trạng thái qua `UPDATE` (`dismissed`/`bought`). | Tránh lộ sự kiện `DELETE` do Realtime không lọc RLS cho `DELETE` | [SEC-08](./reviews/2026-12-30-supabase-security-review.md#sec-08) | Accepted |
| D-051 | Policy `profiles` chỉ cho xem dòng của chính mình hoặc người chung nhà (không lưu email/SĐT), và `UPDATE` kiểm tra `last_household_id` thuộc nhà người dùng có quyền xem. | Hiện được tên thành viên mà không lộ user toàn hệ thống | [SEC-10](./reviews/2026-12-30-supabase-security-review.md#sec-10) | Accepted |

## 5. Mạng yếu

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-052 | Precache app shell bằng Workbox, lưu cache TanStack Query vào IndexedDB, prefetch một lượt qua `get_household_snapshot`, cập nhật optimistic và xếp hàng mutation tuần tự trong IndexedDB. | Mở app ngay khi mất sóng và không mất thao tác | [ADR 0011](./adr/0011-chien-luoc-mang-yeu.md) | Accepted |
| D-053 | Thao tác kho gửi dạng độ lệch (delta) kèm `client_op_id` chống thực thi lặp; trừ vượt tồn kho kẹp về 0 có ghi chú; tạo món dùng UUID sinh trên client. | Hai người cùng bấm và gửi lại mạng đều an toàn | [ADR 0011](./adr/0011-chien-luoc-mang-yeu.md), [ADR 0005](./adr/0005-quy-uoc-database.md) | Accepted |
| D-054 | Gọi `navigator.storage.persist()` sau khi đăng nhập trong app đã cài, luôn hiện số thao tác chờ gửi và cảnh báo rõ nếu chờ quá 24 giờ; chấp nhận rủi ro iOS xóa dữ liệu khi lâu không mở. | Giảm rủi ro mất hàng đợi trên iOS WebKit | [ADR 0039](./adr/0039-luu-tru-ben-vung-tren-trinh-duyet.md), [SEC-11](./reviews/2026-12-30-supabase-security-review.md#sec-11) | Accepted |

## 6. Frontend và UI

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-055 | Dùng TypeScript strict, React, Vite, Tailwind CSS, `shadcn/ui` (Radix), TanStack Router, TanStack Query, React Hook Form + Zod (dùng chung schema) và `i18next` (tiếng Việt mặc định). | Build tĩnh gọn, type-safe, sẵn sàng i18n và a11y | [ADR 0014](./adr/0014-stack-frontend.md) | Accepted |
| D-056 | Tìm kiếm không dấu tiếng Việt chuẩn hóa ở client (`normalize('NFD')` và đổi `đ`/`Đ` → `d`/`D`), không cài extension `unaccent`. | Snapshot đã tải sẵn, tránh mở hàm extension qua PostgREST | [PERF-02](./reviews/2026-12-30-supabase-security-review.md#perf-02) | Accepted |
| D-057 | Dùng chung cả 5 skill UI (`impeccable`, `ui-ux-pro-max`, `hallmark`, `design-system`, `ui-styling`) theo đúng thế mạnh; một file `DESIGN.md` chia hai phần có chủ rõ ràng, chuẩn chặt hơn thắng. | Giữ nhất quán hướng thiết kế, token và chất lượng UI | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-058 | Chế độ giao diện vận hành (Operate), chỉ giao diện sáng ở v1.0 nhưng đặt token theo nghĩa (semantic) để thêm dark mode sau; giữ dòng comment đóng dấu của `hallmark` ở mã nguồn (minifier bỏ khi build). | Tối ưu thao tác một tay và dễ mở rộng dark mode | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-059 | Trạng thái món luôn gồm màu + icon + chữ (đã hết hạn, sắp hết hạn, đang mở, sắp hết hàng, đã hết, đang chờ gửi); dùng icon `lucide-react`, không dùng emoji làm icon. | Đảm bảo accessibility và không báo trạng thái chỉ bằng màu | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-060 | Dùng một font sans duy nhất đủ dấu tiếng Việt và có chữ số đều (`tabular-nums`), tự host (không gọi Google Fonts CDN); ứng viên Be Vietnam Pro hoặc Inter do `hallmark` chọn ở M0. | Chạy được khi mạng yếu và không lộ dữ liệu cho bên thứ ba | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-061 | Danh sách kho dạng dòng gọn (cao ≥ 44px, nút −/+ to), chi tiết món dạng thẻ; điều hướng dưới 5 tab (Cần chú ý, Kho, Mua sắm, Thống kê, Nhà), nút nổi Thêm/Quét ở Cần chú ý và Kho, chuyển sidebar từ 1024px. | Thao tác nhanh một tay trên điện thoại, gọn trên desktop | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-062 | Chuyển động 150–250 ms chỉ cho chuyển trạng thái (tắt khi `prefers-reduced-motion`); hiện cache ngay, skeleton chỉ khi chưa có cache, spinner chỉ trong nút đang gửi; validate khi rời ô và khi gửi; xác nhận cho thao tác không hoàn tác được, snackbar Hoàn tác 5 giây cho thao tác kho; thanh "đang chờ gửi" nằm ngay dưới thanh tiêu đề. | Phản hồi rõ ràng, không gây rối khi thao tác | [ADR 0040](./adr/0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md) | Accepted |
| D-063 | Chuẩn UI tối thiểu: WCAG 2.2 AA, nút ≥ 44×44 px cách nhau ≥ 8 px, chữ/ô nhập mobile ≥ 16 px, tương phản ≥ 4.5:1 (chữ thường) và ≥ 3:1 (chữ lớn/icon/viền). | Dễ bấm trên điện thoại, tránh iOS tự zoom ô nhập | [AGENTS.md](../AGENTS.md) | Accepted |

## 7. Hạ tầng, deploy, sao lưu

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-064 | Lưu mã nguồn ở GitHub repo private, CI trên GitHub Actions và host frontend trên Cloudflare Pages (kèm file `_headers`) thay vì GitHub Pages. | Hỗ trợ SPA routing, `_headers`, PR preview, không giới hạn SaaS | [PRODUCT_SPEC.md mục 9](./PRODUCT_SPEC.md#9-hạ-tầng-và-deploy), [ADR 0020](./adr/0020-hosting-cloudflare-pages.md) | Accepted |
| D-065 | Tách 2 project Supabase free (`staging` và `production`); quản lý schema bằng Supabase CLI migrations trong repo, sinh TypeScript types; PR chạy check + preview, merge `main` lên staging, tag release duyệt tay lên production. | Tránh đẩy thay đổi chưa kiểm thử lên dữ liệu gia đình | [ADR 0021](./adr/0021-moi-truong-va-quy-trinh-cicd.md) | Accepted |
| D-066 | Bắt buộc chốt domain riêng trước khi đưa người nhà cài PWA. | PWA gắn chặt origin và Resend cần domain đã xác minh | [ADR 0025](./adr/0025-yeu-cau-domain-rieng.md) | Accepted |
| D-067 | Mua `khonha.app` qua Cloudflare Registrar (production `khonha.app`, staging `staging.khonha.app`); dự phòng `khonha.me` qua GitHub Student Pack nếu giá gia hạn năm 2 chấp nhận được, rồi tên khác; M0–M1 dùng Supabase local + Mailpit/Inbucket. | Bán theo giá gốc, DNS chung Cloudflare, HSTS preload | [ADR 0030](./adr/0030-ten-san-pham-va-domain.md) | Accepted |
| D-068 | Chạy GitHub Actions mỗi đêm `supabase db dump`, mã hóa `age`, lưu vào Cloudflare R2 hoặc GitHub Actions artifacts. | Tạo bản sao lưu độc lập trên gói Supabase free | [ADR 0022](./adr/0022-sao-luu-database-hang-dem.md) | Superseded by D-069 |
| D-069 | Sao lưu hằng đêm chỉ lưu vào **Cloudflare R2** (bỏ artifact), dump 3 file (roles, schema, data với `--data-only --use-copy` kèm dữ liệu `auth`), mã hóa `age`, giữ 30 bản ngày và 12 bản tháng; không sao lưu file ảnh Storage ở v1.0 (`shortcut`); diễn tập khôi phục vào Supabase local ở M5 rồi mỗi quý một lần. | Đích lưu dài hạn rõ ràng, khôi phục đủ tài khoản | [ADR 0036](./adr/0036-pham-vi-sao-luu.md), [SEC-06](./reviews/2026-12-30-supabase-security-review.md#sec-06), [SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01) | Accepted |

## 8. Kiểm thử và giám sát

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-070 | Kiểm thử 3 lớp tự động trên CI cho mọi PR: Vitest + Testing Library, Playwright (Chromium và WebKit cỡ điện thoại) và pgTAP trên Supabase local cho từng cặp `(vai trò × bảng × thao tác)`; M5 test tay trên iPhone và Android thật. | Khóa bảo mật RLS và bắt sớm lỗi WebKit/iOS | [ADR 0023](./adr/0023-chien-luoc-kiem-thu.md) | Accepted |
| D-071 | Giám sát lỗi runtime frontend bằng Sentry gói free, bắt buộc che đường dẫn `/join/<token>` và không gửi dữ liệu nhạy cảm. | Nắm lỗi thiết bị thật của người nhà mà không tốn phí | [ADR 0024](./adr/0024-giam-sat-loi-voi-sentry.md) | Accepted |

## 9. Cách làm việc (skills, subagents, ngôn ngữ, git)

| ID | Quyết định | Lý do chính | Nguồn | Trạng thái |
|---|---|---|---|---|
| D-072 | Ghi mọi quyết định kiến trúc quan trọng bằng ADR (MADR, tiếng Việt) dưới `docs/adr/`; ADR `Accepted` không viết lại quyết định mà thay bằng ADR mới. | Truy vết lý do kỹ thuật và tránh tranh luận lặp lại | [ADR 0001](./adr/0001-ghi-lai-quyet-dinh-kien-truc.md) | Accepted |
| D-073 | Dùng git local nhánh `main`, chưa có remote; repo tạm ở thư mục scratch của T3 và chuyển sang `C:\Users\Vu Bui\StudioProjects\khonha` khi tạo remote GitHub private. | Phù hợp giai đoạn tài liệu trước khi nối GitHub | Brief nội bộ (D17) | Accepted |
| D-074 | Giao việc triển khai cho subagent `gemini-helium` (effort high, tài khoản `vu.buihuy01`; hết quota thì chuyển tài khoản khác cùng model và effort); agent điều phối chỉ giao việc, kiểm tra và commit. | Tách vai rõ giữa điều phối và thực thi | Brief nội bộ (D18) | Accepted |
| D-075 | Ngôn ngữ: tài liệu trong `docs/` và `README.md` bằng tiếng Việt; code, định danh, comment, commit và `AGENTS.md` bằng tiếng Anh. | Thống nhất giữa tài liệu sản phẩm và mã nguồn | [AGENTS.md](../AGENTS.md) | Accepted |
| D-076 | Áp dụng bộ skill bắt buộc trong `AGENTS.md`: Supabase (`supabase`, `supabase-postgres-best-practices`, `supabase-security-audit`), chất lượng và bảo mật (`ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `security-audit`), UI (`hallmark`, `impeccable`, `ui-ux-pro-max`, `design-system`, `ui-styling`). | Bảo đảm chất lượng DB, bảo mật, độ gọn và UI | [AGENTS.md](../AGENTS.md) | Accepted |

## Việc người dùng cần tự làm

Không còn quyết định nào đang mở. Chỉ còn hai việc cần tài khoản/thanh toán của người dùng:

1. Kiểm tra còn trống và mua domain `khonha.app` qua Cloudflare Registrar (dự phòng theo D-067 / [ADR 0030](./adr/0030-ten-san-pham-va-domain.md): `khonha.me` qua GitHub Student Pack nếu giá gia hạn năm 2 chấp nhận được, rồi tên khác). Cần xong trước khi cấu hình Resend thật, Google OAuth trên staging/production và trước M5.
2. Tạo repo GitHub private và chuyển repo từ thư mục scratch của T3 sang `C:\Users\Vu Bui\StudioProjects\khonha` (theo D-073).
