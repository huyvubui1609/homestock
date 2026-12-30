# Tổng quan kiến trúc

Tài liệu này mô tả bức tranh tổng thể về các thành phần, luồng dữ liệu chính và ranh giới tin cậy của **Kho Nhà** ở v1.0. Lý do chi tiết của từng lựa chọn nằm trong [mục lục ADR](./adr/README.md).

## 1. Các thành phần chính

- **PWA Client** ([ADR 0002](./adr/0002-xay-dung-dang-pwa.md), [ADR 0014](./adr/0014-stack-frontend.md)): ứng dụng React + Vite + TypeScript strict, dùng TanStack Router/Query, React Hook Form + Zod, `shadcn/ui`, `i18next`. Lưu cache đọc và hàng đợi mutation trong IndexedDB. Quét mã vạch qua `barcode-detector` ([ADR 0016](./adr/0016-quet-ma-vach-barcode-detector.md)) và nén ảnh WebP ngay trên máy ([ADR 0017](./adr/0017-xu-ly-va-luu-tru-anh-san-pham.md)).
- **Service Worker** ([ADR 0015](./adr/0015-dong-goi-pwa-inject-manifest.md)): build bằng `vite-plugin-pwa` chế độ `injectManifest`, dùng Workbox precache app shell và xử lý sự kiện `push` / `notificationclick`.
- **Cloudflare Pages** ([ADR 0020](./adr/0020-hosting-cloudflare-pages.md)): phục vụ file tĩnh, native SPA fallback và HTTP headers bảo mật/cache qua `_headers`.
- **Supabase** ([ADR 0003](./adr/0003-dung-supabase-lam-backend.md)): backend duy nhất gồm PostgreSQL + RLS ([ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md)) + các hàm kho nguyên tử ([ADR 0010](./adr/0010-thay-doi-kho-qua-ham-postgres.md)), Auth (OTP + Google, [ADR 0012](./adr/0012-xac-thuc-otp-va-google.md)), Storage private cho ảnh, Realtime cho `shopping_list_items` ([ADR 0018](./adr/0018-realtime-cho-danh-sach-mua-sam.md)).
- **`pg_cron` và Edge Functions** ([ADR 0019](./adr/0019-thong-bao-web-push-hang-ngay.md)): `pg_cron` kích hoạt Edge Function định kỳ để gửi bản tin web push cho các nhà đang đến giờ `digest_hour` theo múi giờ địa phương.
- **Resend SMTP** ([ADR 0012](./adr/0012-xac-thuc-otp-va-google.md), [ADR 0025](./adr/0025-yeu-cau-domain-rieng.md)): gửi email mã OTP 6 số từ domain riêng đã xác minh.
- **Sentry** ([ADR 0024](./adr/0024-giam-sat-loi-voi-sentry.md)): thu thập lỗi runtime frontend (lọc bỏ URL chứa token mời).
- **GitHub Actions + Backup** ([ADR 0021](./adr/0021-moi-truong-va-quy-trinh-cicd.md), [ADR 0036](./adr/0036-pham-vi-sao-luu.md)): CI/CD, migration và backup hằng đêm (3 file roles, schema, data kèm `auth`, mã hóa `age`, chỉ lưu vào Cloudflare R2; không sao lưu file ảnh Storage ở v1.0).

## 2. Sơ đồ kiến trúc

```mermaid
flowchart LR
  subgraph Device["Thiết bị người dùng"]
    UI["PWA Client (React + TanStack Query)"]
    SW["Service Worker (Workbox + Push)"]
    IDB["IndexedDB (cache + hàng đợi)"]
    UI <--> IDB
    UI <--> SW
  end

  CF["Cloudflare Pages (static + _headers)"]
  Sentry["Sentry (báo lỗi runtime)"]
  PushSvc["Push Service (FCM / APNs)"]

  subgraph Supabase["Supabase (staging / production)"]
    Auth["Auth (OTP 6 số / Google)"]
    DB["Postgres + RLS + RPC stock_*"]
    Storage["Storage private (WebP ~100 KB)"]
    RT["Realtime (shopping_list_items)"]
    Cron["pg_cron"]
    EF["Edge Functions"]
    Cron --> EF
    EF --> DB
  end

  Resend["Resend SMTP"]
  R2["Cloudflare R2 (dump mã hóa age)"]
  GHA["GitHub Actions (CI/CD + Backup đêm)"]

  UI --> CF
  UI --> Sentry
  UI <--> Auth
  UI <--> DB
  UI <--> Storage
  UI <--> RT
  Auth --> Resend
  EF --> PushSvc
  PushSvc --> SW
  GHA --> DB
  GHA --> R2
  GHA --> CF
```

## 3. Các luồng dữ liệu chính

### 3.1. Thay đổi tồn kho qua RPC
1. Người dùng bấm **−**, **+**, Mở, Bỏ, Kiểm kê hoặc Hoàn tác trên giao diện.
2. Client sinh `client_op_id` (UUID), cập nhật lạc quan UI và gọi hàm Postgres tương ứng (`stock_consume`, `stock_purchase`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`).
3. Trong một transaction, hàm kiểm tra `has_role()`, khóa dòng món (`FOR UPDATE`), chống trùng bằng `client_op_id` theo từng nhà ([ADR 0032](./adr/0032-rang-buoc-unique-theo-nha.md)), sửa `stock_lots`, ghi `stock_movements`, cập nhật cache `items.quantity` và đồng bộ `shopping_list_items` tự động ([ADR 0009](./adr/0009-quan-ly-lo-va-han-su-dung.md), [ADR 0010](./adr/0010-thay-doi-kho-qua-ham-postgres.md)).
4. Client nhận kết quả và cập nhật cache TanStack Query; thiết bị khác đang mở danh sách mua sắm nhận thay đổi qua Realtime ([ADR 0018](./adr/0018-realtime-cho-danh-sach-mua-sam.md)).

### 3.2. Mở app và phát lại hàng đợi khi mạng yếu
1. Mở app offline: Service Worker phục vụ app shell; TanStack Query hiển thị dữ liệu từ IndexedDB.
2. Khi mất mạng: thao tác mới (gồm cả tạo món với UUID sinh sẵn trên máy và thao tác kho dạng delta) được ghi vào hàng đợi trong IndexedDB.
3. Khi có mạng lại: app gửi tuần tự từng thao tác kèm `client_op_id` gốc. Thao tác trùng nhận kết quả cũ; trừ vượt tồn kho bị kẹp về `0` và báo cho người dùng; sửa thông tin món lệch `version` báo xung đột để tải bản mới.
4. Sau đó gọi `get_household_snapshot` để làm mới dữ liệu nền ([ADR 0011](./adr/0011-chien-luoc-mang-yeu.md)).

### 3.3. Bản tin web push hằng ngày
1. `pg_cron` kích hoạt Edge Function định kỳ.
2. Edge Function tìm các nhà đang ở giờ `digest_hour` theo `households.timezone`.
3. Với mỗi thành viên trong nhà, đọc `notification_prefs`, lọc lô sắp hết hạn/đã hết hạn và món sắp hết hàng chưa có trong `notification_log`.
4. Gửi push payload tới các thiết bị trong `push_subscriptions` và ghi `notification_log` để chống gửi trùng ([ADR 0019](./adr/0019-thong-bao-web-push-hang-ngay.md)).

### 3.4. Tham gia nhà qua lời mời
1. Admin/owner tạo lời mời: hệ thống sinh token ngẫu nhiên 32 byte, chỉ lưu `token_hash` (SHA-256) cùng `role`, `expires_at`, `max_uses` vào `household_invites` và trả link `https://<domain>/join/<token>`.
2. Người được mời mở link; nếu chưa đăng nhập thì hoàn tất xác thực OTP/Google trước (giữ token cục bộ).
3. Client gửi token lên server; server kiểm tra giới hạn số lần thử sai, băm SHA-256 để khớp `token_hash`, xác minh hạn dùng/lượt dùng/chưa thu hồi, rồi thêm dòng vào `household_members` ([ADR 0013](./adr/0013-co-che-loi-moi-bang-hash-token.md)).

## 4. Ranh giới tin cậy (Trust boundaries)

| Ranh giới | Nội dung kiểm soát |
|---|---|
| **Trình duyệt / Client ↔ Supabase** | Coi client là không đáng tin cậy. Mọi bảng bật RLS, kiểm tra vai trò qua `has_role()` (`SECURITY DEFINER`, `search_path` rỗng). Client không được `UPDATE` trực tiếp `items.quantity` ([ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0010](./adr/0010-thay-doi-kho-qua-ham-postgres.md)). |
| **Client ↔ Storage** | Bucket private; policy kiểm tra thành viên qua tiền tố `{household_id}/` của đường dẫn ([ADR 0017](./adr/0017-xu-ly-va-luu-tru-anh-san-pham.md)). |
| **URL mời / Browser ↔ Bên thứ ba** | `Referrer-Policy` và `CSP` trong `_headers` ([ADR 0020](./adr/0020-hosting-cloudflare-pages.md)). Che đường dẫn `/join/<token>` trước khi gửi lỗi sang Sentry ([ADR 0024](./adr/0024-giam-sat-loi-voi-sentry.md)). |
| **CI/CD / Secrets ↔ Repo** | Không commit khóa `age` bí mật, VAPID private key, Resend API key hay Supabase service role key vào repo; giữ trong GitHub/Supabase Secrets ([ADR 0021](./adr/0021-moi-truong-va-quy-trinh-cicd.md), [ADR 0036](./adr/0036-pham-vi-sao-luu.md)). |
| **Cổng kiểm soát giữa hai nhà** | Mọi truy vấn và Realtime phải cô lập theo `household_id`; ma trận `(vai trò × bảng × thao tác)` được khóa bằng test pgTAP ([ADR 0023](./adr/0023-chien-luoc-kiem-thu.md)). |
