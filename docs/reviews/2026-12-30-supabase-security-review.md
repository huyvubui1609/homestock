# Review thiết kế Database và Bảo mật (Supabase)

- **Ngày:** 2026-12-30
- **Phạm vi:** Tài liệu thiết kế Kho Nhà tại commit `912e741` (chưa có mã nguồn, migration hay Supabase project).
- **Tài liệu đã đọc:** `AGENTS.md`, `docs/PRODUCT_SPEC.md` (mục 3, 4, 6, 7, 8, 9), `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md`, `docs/OPEN_QUESTIONS.md`, và các ADR `0001`, `0003`, `0004`, `0005`, `0007`, `0009`, `0010`, `0011`, `0012`, `0013`, `0017`, `0018`, `0019`, `0020`, `0021`, `0022`, `0023`, `0024`.
- **Tải giả định:** Vài trăm nhà, mỗi nhà ~300 món và vài nghìn biến động/năm (~1–2 MB/năm/nhà), 2–6 thành viên/nhà thao tác đồng thời lúc đi chợ trên mạng yếu.
- **Skill áp dụng:** `supabase`, `supabase-postgres-best-practices`, `supabase-security-audit`, `security-audit` (guidance mode), `ponytail-review`.

> **Cập nhật xử lý (2026-12-30):** Toàn bộ phát hiện đã được chốt trong [DECISIONS.md](../DECISIONS.md): SEC-01 và phần unique của SEC-11 theo D-029 ([ADR 0032](../adr/0032-rang-buoc-unique-theo-nha.md)); SEC-06 theo D-069 ([ADR 0036](../adr/0036-pham-vi-sao-luu.md)); DB-02 theo D-040 ([ADR 0037](../adr/0037-xoa-tai-khoan-va-xoa-nha.md)); DB-03 theo D-027 ([ADR 0035](../adr/0035-quy-tac-kho-mua-sam-va-thong-bao.md)); phần iOS của SEC-11 theo D-054 ([ADR 0039](../adr/0039-luu-tru-ben-vung-tren-trinh-duyet.md)); SIMP-01 theo D-009, D-010, D-069 ([ADR 0038](../adr/0038-cat-giam-pham-vi-v1.md), [ADR 0036](../adr/0036-pham-vi-sao-luu.md)); các phát hiện còn lại (SEC-02 đến SEC-05, SEC-07 đến SEC-10, DB-01, DB-04 đến DB-06, PERF-01, PERF-02) được chấp nhận làm hướng dẫn triển khai (D-023, D-031, D-036 đến D-039, D-042, D-045, D-047 đến D-051, D-056).

## Phân loại xử lý

- **(a)** Lỗi thực tế hoặc thiếu nhất quán giữa các tài liệu → sửa trực tiếp ngay.
- **(b)** Chi tiết triển khai nằm trọn trong quyết định của ADR `Accepted` → thêm `Ghi chú triển khai` ngắn ở ADR tương ứng (không đổi quyết định).
- **(c)** Thay đổi quyết định `Accepted` hoặc quyết định sản phẩm → **không** sửa ADR cũ (theo [ADR 0001](../adr/0001-ghi-lai-quyet-dinh-kien-truc.md)); ghi vào [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) và dẫn link về đây.

## Bảng tóm tắt phát hiện

| ID | Mức độ | Tóm tắt một dòng | Phân loại |
|---|---|---|---|
| [SEC-01](#sec-01) | Must fix | `client_op_id UNIQUE` toàn cục gây nguy cơ rò rỉ chéo nhà và va chạm UUID | (c) |
| [SEC-02](#sec-02) | Must fix | Thiếu composite FK `(household_id, id)` cho `item_persons` và các bảng tham chiếu | (b) |
| [SEC-03](#sec-03) | Must fix | Cần cứng hóa `has_role()`, RPC `SECURITY DEFINER`, `GRANT`/`REVOKE` và mẫu policy RLS | (b) |
| [SEC-04](#sec-04) | Must fix | Storage bucket thiếu giới hạn loại/cỡ file, regex kiểm tra đường dẫn và policy `UPDATE` cho upsert | (b) |
| [SEC-05](#sec-05) | Must fix | Race condition ở `use_count`/`max_uses`, nguy cơ bỏ qua rate limit và thiếu `CHECK` vai trò lời mời | (b) |
| [SEC-06](#sec-06) | Must fix | `supabase db dump` mặc định chỉ xuất schema, bỏ sót `auth`/`storage` và file ảnh vật lý | (a), (c) |
| [SEC-07](#sec-07) | Must fix | Thiếu mô tả `pg_net` + Supabase Vault và xác thực caller cho Edge Function digest | (b) |
| [DB-01](#db-01) | Must fix | `stock_movements.reverts_id` thiếu `UNIQUE` chống hoàn tác hai lần và quy tắc biên `stock_undo` | (b) |
| [DB-02](#db-02) | Must fix | Xóa tài khoản (`auth.users`) có thể lỗi FK hoặc xóa mất lịch sử kho nếu đặt sai `ON DELETE` | (b) |
| [SEC-08](#sec-08) | Should fix | Realtime `postgres_changes` không áp dụng RLS cho sự kiện `DELETE` | (b) |
| [SEC-09](#sec-09) | Should fix | Thiếu quy tắc OAuth redirect allow-list, scoped PAT trong CI và giới hạn OTP | (b) |
| [SEC-10](#sec-10) | Should fix | Policy `profiles` và `last_household_id` cần cân bằng giữa hiển thị tên thành viên và cô lập nhà | (b) |
| [DB-03](#db-03) | Should fix | Tính `effective_expiry = opened_at + pao_days` dễ lệch 1 ngày nếu dùng ngày UTC | (b) |
| [DB-04](#db-04) | Should fix | Thứ tự khóa chống deadlock cho thao tác nhiều món, `PK` của `notification_prefs` và ngoại lệ index | (a), (b) |
| [PERF-01](#perf-01) | Should fix | Thiếu index trên các cột FK và index đảo chiều cho `has_role` / digest | (b) |
| [SEC-11](#sec-11) | Should fix | Partial unique index trên `shopping_list_items` và khả năng mất dữ liệu IndexedDB trên iOS | (b), (c) |
| [SIMP-01](#simp-01) | Should fix | Một vài chi tiết v1.0 chưa cần dùng (`avatar_path`, hai đích backup, đa tiền tệ) | (c) |
| [PERF-02](#perf-02) | Nice to have | Tìm kiếm không dấu tiếng Việt nên chuẩn hóa ở client thay vì cài `unaccent` | (b) |
| [DB-05](#db-05) | Nice to have | Ghi nhận lựa chọn UUIDv4 vs UUIDv7 khi bảng `stock_movements` phình lớn | (b) |
| [DB-06](#db-06) | Nice to have | Thêm `CHECK` dấu của `delta`, giá `>= 0` và `FORCE ROW LEVEL SECURITY` | (b) |

---

## Must fix

<a id="sec-01"></a>
### SEC-01. `client_op_id UNIQUE` toàn cục gây nguy cơ rò rỉ chéo nhà

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, `stock_movements`), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0010](../adr/0010-thay-doi-kho-qua-ham-postgres.md), [ADR 0011](../adr/0011-chien-luoc-mang-yeu.md).
- **Vấn đề:** `stock_movements.client_op_id` đang đặt `UNIQUE` toàn cục. Nếu hàm `stock_*` tra `client_op_id` trước khi gọi `has_role()` hoặc không lọc theo `household_id`, thành viên nhà B gửi trùng UUID của nhà A sẽ đọc được kết quả biến động của nhà A (IDOR). Ngoài ra, chưa chốt cách tái tạo đúng kết quả cũ (nhất là trường hợp `clamp-to-zero`).
- **Đề xuất:** Đổi ràng buộc thành `UNIQUE (household_id, client_op_id)` và luôn gọi `has_role(p_household_id, 'member')` trước khi tra `client_op_id`. Xác định rõ payload trả về khi phát lại (ví dụ đọc dòng `stock_movements` cũ kèm cột `result_snapshot JSONB` nếu cần trả đúng thông báo clamp-to-zero).

```sql
ALTER TABLE public.stock_movements
  ADD CONSTRAINT stock_movements_hh_client_op_key
  UNIQUE (household_id, client_op_id);
```

- **Phân loại:** **(c)** Thay đổi ngoại lệ đã ghi trong ADR 0004 (`Accepted`). Đã thêm vào [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md).
- **Nguồn:** `supabase-security-audit` (Tenant Isolation & IDOR); `supabase-postgres-best-practices/references/query-composite-indexes.md`.

<a id="sec-02"></a>
### SEC-02. Thiếu toàn vẹn chéo nhà (composite FK) cho `item_persons` và các bảng tham chiếu

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7: `item_persons`, `items`, `stock_lots`, `stock_movements`, `purchases`, `shopping_list_items`, `categories`, `persons`, `notification_prefs`).
- **Vấn đề:** Khóa ngoại đơn (`item_id REFERENCES items(id)`, `person_id REFERENCES persons(id)`) không chặn việc gắn bản ghi của nhà A với bản ghi của nhà B nếu client hoặc bug RPC truyền sai UUID. Các quan hệ cùng rủi ro gồm: `items.category_id`, `items.location_id`, `categories.parent_id`, `stock_lots.item_id`/`store_id`/`purchase_id`, `stock_movements.item_id`/`lot_id`/`reverts_id`, `purchases.store_id`, `shopping_list_items.item_id`, `persons.linked_user_id` và `notification_prefs`.
- **Đề xuất:** Thêm `UNIQUE (household_id, id)` trên các bảng cha và dùng composite FK cho mọi quan hệ trong cùng một nhà. Với `persons.linked_user_id` và `notification_prefs`, tham chiếu `(household_id, user_id)` tới `household_members(household_id, user_id)` (Postgres 15+ hỗ trợ `ON DELETE SET NULL (linked_user_id)`).

```sql
ALTER TABLE public.items ADD CONSTRAINT items_hh_id_key UNIQUE (household_id, id);
ALTER TABLE public.persons ADD CONSTRAINT persons_hh_id_key UNIQUE (household_id, id);

ALTER TABLE public.item_persons
  ADD CONSTRAINT item_persons_item_fk
    FOREIGN KEY (household_id, item_id) REFERENCES public.items (household_id, id),
  ADD CONSTRAINT item_persons_person_fk
    FOREIGN KEY (household_id, person_id) REFERENCES public.persons (household_id, id);
```

- **Phân loại:** **(b)** Chi tiết triển khai toàn vẹn dữ liệu trong ADR 0004 và ADR 0005.
- **Nguồn:** `supabase-security-audit` (Multi-Tenant Isolation); PostgreSQL docs về composite foreign keys và column-list `ON DELETE SET NULL`.

<a id="sec-03"></a>
### SEC-03. Cứng hóa `has_role()`, các RPC `SECURITY DEFINER`, quyền `GRANT`/`REVOKE` và mẫu policy RLS

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7 "Bảo mật"), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0010](../adr/0010-thay-doi-kho-qua-ham-postgres.md).
- **Vấn đề:**
  1. Postgres mặc định cấp `EXECUTE` cho `PUBLIC` (gồm cả `anon` và `authenticated`) với mọi hàm mới trong schema `public`. Đặt `has_role()` ở `public` hoặc quên `REVOKE` biến hàm nội bộ thành endpoint PostgREST công khai.
  2. Gọi trực tiếp `auth.uid()` hoặc `has_role()` trong policy khiến Postgres tính lại cho từng dòng.
  3. Dùng `auth.role()` đã bị Supabase đánh dấu lỗi thời (và không chặn được anonymous sign-ins); thiếu `WITH CHECK` trên `UPDATE` cho phép đổi `household_id`/`user_id` sang nhà hoặc người khác; thiếu `SELECT` policy làm `UPDATE` âm thầm trả về 0 dòng.
  4. Chưa chốt khóa cứng cột `items.quantity`, `items.version`, `items.household_id` và chặn ghi trực tiếp lên `stock_lots`, `stock_movements`, `notification_log`, `household_invites`.
  5. Chưa nêu kiểm tra `households.deleted_at IS NULL` trong `has_role()` sau khi nhà bị xóa mềm.
- **Đề xuất:**
  - Đặt `has_role()` trong schema `private` (không đưa `private` vào `db_schemas` của PostgREST). Dùng `SECURITY DEFINER`, `SET search_path = ''`, viết đầy đủ tên schema và bọc `(select auth.uid())`.
  - **Lưu ý quyền gọi:** `REVOKE EXECUTE ... FROM PUBLIC, anon`. Riêng `authenticated` vẫn cần `GRANT USAGE ON SCHEMA private` và `GRANT EXECUTE ON FUNCTION private.has_role(...)` để Postgres đánh giá được policy RLS (nhưng không gọi được trực tiếp qua PostgREST `/rpc/...`). Xác nhận lại bằng test pgTAP ở M0.
  - Mọi policy dùng `TO authenticated`, bọc `(select private.has_role(household_id, '...'))`, và `UPDATE` luôn có cả `USING` lẫn `WITH CHECK`.
  - Mọi RPC `stock_*`: `REVOKE EXECUTE FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`, kiểm tra `private.has_role()` ngay dòng đầu. Ưu tiên `SECURITY INVOKER` cho `get_household_snapshot` để RLS tự cô lập dữ liệu.
  - Thu hồi quyền ghi trực tiếp trên `stock_lots`, `stock_movements`, `notification_log`, `household_invites`; chỉ cấp `UPDATE` theo danh sách cột được phép trên `items` (loại trừ `quantity`, `version`, `household_id`) hoặc chặn toàn bộ ghi trực tiếp và đi qua RPC.
  - Chặn `anon` truy cập toàn bộ bảng dữ liệu nhà và bảng mẫu (trừ luồng public thật sự cần nếu có).
  - Nếu tạo view thống kê sau này, luôn dùng `CREATE VIEW ... WITH (security_invoker = true)`.

```sql
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(p_household_id uuid, p_min_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    JOIN public.households h ON h.id = hm.household_id
    WHERE hm.household_id = p_household_id
      AND hm.user_id = (SELECT auth.uid())
      AND h.deleted_at IS NULL
      AND CASE hm.role
            WHEN 'owner' THEN 4
            WHEN 'admin' THEN 3
            WHEN 'member' THEN 2
            WHEN 'viewer' THEN 1
            ELSE 0
          END >= CASE p_min_role
                   WHEN 'owner' THEN 4
                   WHEN 'admin' THEN 3
                   WHEN 'member' THEN 2
                   WHEN 'viewer' THEN 1
                   ELSE 99
                 END
  );
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, text) TO authenticated;
```

- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0004 và ADR 0010.
- **Nguồn:** `supabase` skill (Security checklist: `auth.role()`, `TO authenticated`, `WITH CHECK`, `UPDATE` requires `SELECT`, `SECURITY DEFINER`, `security_invoker`); `supabase-postgres-best-practices/references/security-rls-performance.md`, `security-privileges.md`; `supabase-security-audit`.

<a id="sec-04"></a>
### SEC-04. Storage bucket thiếu giới hạn loại/kích thước file, kiểm tra đường dẫn và policy cho upsert

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7), [ADR 0017](../adr/0017-xu-ly-va-luu-tru-anh-san-pham.md), [ARCHITECTURE.md](../ARCHITECTURE.md) (mục 4).
- **Vấn đề:**
  1. Không cấu hình `file_size_limit` và `allowed_mime_types` trên `storage.buckets` cho phép client xấu bỏ qua bước nén WebP để tải file lớn (làm đầy nhanh 1 GB free) hoặc file `image/svg+xml` / HTML.
  2. Ghi đè ảnh `{household_id}/{item_id}.webp` (`upsert: true`) trong Supabase Storage đòi hỏi đủ 3 policy `SELECT`, `INSERT` và `UPDATE` (`USING` + `WITH CHECK`). Thiếu `UPDATE` sẽ lỗi `42501`.
  3. Gọi `(storage.foldername(name))[1]::uuid` trực tiếp mà không kiểm tra định dạng trước sẽ ném lỗi `22P02` khi đường dẫn sai, hoặc cho phép chèn thư mục lồng / `..`.
- **Đề xuất:** Cấu hình bucket private kèm giới hạn phía server (ví dụ `524288` byte = 512 KB, dư biên an toàn trên mục tiêu ~100 KB và `allowed_mime_types = ARRAY['image/webp']`). Xác thực regex đường dẫn trước khi ép `::uuid`.

```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('item-images', 'item-images', false, 524288, ARRAY['image/webp']);

CREATE POLICY item_images_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'viewer'))
  );

-- Tương tự tạo INSERT (WITH CHECK), UPDATE (USING + WITH CHECK) và DELETE cho vai trò 'member'.
```

- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0017.
- **Nguồn:** `supabase` skill (Storage upsert requires `INSERT + SELECT + UPDATE`); `supabase-security-audit` (Storage Buckets); Supabase Storage docs.

<a id="sec-05"></a>
### SEC-05. Race condition ở `use_count`/`max_uses`, nguy cơ bypass rate limit và thiếu ràng buộc vai trò lời mời

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 4, 7 `household_invites`), [ADR 0013](../adr/0013-co-che-loi-moi-bang-hash-token.md).
- **Vấn đề:**
  1. Đọc kiểm tra `use_count < max_uses` rồi mới `UPDATE` riêng lẻ cho phép vượt quá `max_uses` khi hai người mở cùng một link đồng thời.
  2. Nếu chỉ đặt rate limit ở Edge Function nhưng lại mở trực tiếp RPC tham gia nhà cho `authenticated`, kẻ tấn công có thể gọi thẳng PostgREST `/rpc/...` để bỏ qua rate limit.
  3. Chưa có ràng buộc DB chặn lời mời mang vai trò `owner` (`CHECK (role IN ('admin', 'member', 'viewer'))`). Ngoài ra, nếu người dùng đã là thành viên thì không nên tăng `use_count`.
- **Đề xuất:**
  - Dùng token 32 byte CSPRNG mã hóa base64url (không padding) để an toàn trên URL.
  - Không cấp quyền `SELECT` cột `token_hash` cho client; chỉ `admin`/`owner` xem danh sách lời mời (metadata).
  - Trong hàm join, chạy một lệnh atomic `UPDATE` kiểm tra đồng thời `revoked_at`, `expires_at` và `use_count < max_uses` (và bỏ qua tăng lượt nếu caller đã thuộc nhà).
  - Rate limit phải nằm đúng tại điểm vào công khai duy nhất (hoặc trong bảng Postgres trước khi dò hash nếu expose RPC trực tiếp, hoặc `REVOKE` RPC khỏi `authenticated` và chỉ gọi từ Edge Function bằng `service_role`).

```sql
ALTER TABLE public.household_invites
  ADD CONSTRAINT household_invites_role_check
  CHECK (role IN ('admin', 'member', 'viewer'));

-- Bên trong RPC join (sau kiểm tra rate limit và chưa phải thành viên):
UPDATE public.household_invites
SET use_count = use_count + 1
WHERE token_hash = p_token_hash
  AND revoked_at IS NULL
  AND expires_at > now()
  AND (max_uses IS NULL OR use_count < max_uses)
RETURNING household_id, role INTO v_household_id, v_role;
```

- **Phân loại:** **(b)** Chi tiết triển khai trong ADR 0013. Việc chốt nơi đặt rate limit và quyền `admin` phát hành lời mời `admin` vẫn theo dõi tại [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md).
- **Nguồn:** `supabase-postgres-best-practices/references/lock-deadlock-prevention.md`, `security-privileges.md`; `supabase-security-audit`.

<a id="sec-06"></a>
### SEC-06. `supabase db dump` mặc định chỉ xuất schema, bỏ sót `auth`/`storage` và file ảnh vật lý

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 9 "Supabase"), [ADR 0022](../adr/0022-sao-luu-database-hang-dem.md).
- **Vấn đề:** Theo tài liệu Supabase CLI và backup:
  1. `supabase db dump` mặc định chỉ xuất **schema** của các bảng ứng dụng; phải truyền thêm `--data-only` (và `--use-copy` nếu cần) mới xuất được dữ liệu dòng.
  2. Mặc định CLI bỏ qua các schema do Supabase quản lý (`auth`, `storage`, `realtime`). Nếu mất database production mà chỉ có dump `public`, toàn bộ `auth.users` (UUID và email người dùng) bị mất, gây gãy khóa ngoại sang `profiles` và `household_members`.
  3. Dump Postgres **không bao giờ** chứa file nhị phân trong Storage (các ảnh WebP nằm ở object storage S3).
  4. Job `pg_cron` và secret Vault không nằm trong dump `public`.
- **Đề xuất:**
  - Nêu rõ hành vi thật của `supabase db dump` trong tài liệu (đã sửa ở [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) mục 9).
  - Khai báo định nghĩa `pg_cron` (không chứa secret) trong SQL migration.
  - Chốt quyết định sản phẩm: có sao lưu dữ liệu `auth` (cần cân nhắc bảo vệ thông tin đăng nhập) và đồng bộ ảnh Storage sang R2 hay chấp nhận rủi ro mất ảnh ở v1.0. Buổi restore drill trước M5 phải thử khôi phục cả đăng nhập và số lượng bản ghi.
- **Phân loại:** **(a)** cho việc sửa mô tả thực tế ở `PRODUCT_SPEC.md`; **(c)** cho việc quyết định phạm vi sao lưu `auth` và file Storage (đã thêm vào [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Nguồn:** Supabase CLI docs (`supabase db dump`) và Backup docs.

<a id="sec-07"></a>
### SEC-07. Thiếu mô tả `pg_net` + Supabase Vault và xác thực caller cho Edge Function digest

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8), [ADR 0019](../adr/0019-thong-bao-web-push-hang-ngay.md), [ARCHITECTURE.md](../ARCHITECTURE.md) (mục 2, 3.3).
- **Vấn đề:** Tài liệu chỉ ghi "`pg_cron` kích hoạt Edge Function" nhưng chưa nêu dùng `pg_net` (`net.http_post`) và nơi giữ khóa. Nếu nhúng trực tiếp `service_role` key vào câu lệnh `cron.schedule(...)`, khóa sẽ nằm dạng rõ trong `cron.job` và có nguy cơ lộ qua log/dump. Đồng thời, nếu Edge Function không kiểm tra caller token ở đầu hàm, bất kỳ ai gọi URL công khai cũng có thể kích hoạt gửi hàng loạt push notification.
- **Đề xuất:**
  - Lưu `project_url` và secret key (hoặc cron secret riêng) trong **Supabase Vault** (`vault.decrypted_secrets`).
  - Lưu `VAPID_PRIVATE_KEY` trong Supabase Edge Function secrets (`supabase secrets set`).
  - `pg_cron` chạy mỗi giờ theo UTC (`0 * * * *`) và Edge Function lọc nhà có `EXTRACT(HOUR FROM (now() AT TIME ZONE h.timezone)) = h.digest_hour`. Trước khi gửi, kiểm tra lại user vẫn còn trong `household_members`.
  - Xác thực caller (JWT/secret) bằng so sánh hằng thời gian ở đầu Edge Function. Lên lịch dọn `cron.job_run_details` định kỳ để tránh phình dung lượng 500 MB gói free.

```sql
SELECT cron.schedule(
  'daily-digest-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url')
           || '/functions/v1/send-daily-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')
    ),
    body := jsonb_build_object('triggered_at', now())
  );
  $$
);
```

- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0019.
- **Nguồn:** Supabase docs ("Schedule Edge Functions" với `pg_cron`, `pg_net`, Vault); `supabase-security-audit` (Edge Functions).

<a id="db-01"></a>
### DB-01. `stock_movements.reverts_id` thiếu ràng buộc `UNIQUE` chống hoàn tác hai lần

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, `stock_movements`), [ADR 0010](../adr/0010-thay-doi-kho-qua-ham-postgres.md).
- **Vấn đề:** Cột `reverts_id` cho phép hoàn tác bằng biến động ngược, nhưng không có unique index. Hai yêu cầu `stock_undo` mang `client_op_id` khác nhau (bấm từ hai thiết bị hoặc retry lỗi mạng) có thể hoàn tác cùng một biến động hai lần, làm sai lệch `stock_lots` và `items.quantity`. Chưa có quy tắc chặn hoàn tác dòng `undo` hoặc khi lô đã đổi/không đủ số lượng.
- **Đề xuất:** Thêm partial unique index trên `(household_id, reverts_id)` và khóa dòng `items` `FOR UPDATE` trước khi kiểm tra và ghi dòng `undo`. Từ chối hoàn tác dòng `type = 'undo'` và từ chối (hoặc báo lỗi rõ) nếu hoàn tác `purchase` làm lô xuống dưới 0.

```sql
CREATE UNIQUE INDEX stock_movements_hh_reverts_key
  ON public.stock_movements (household_id, reverts_id)
  WHERE reverts_id IS NOT NULL;
```

- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0010.
- **Nguồn:** `ponytail-review` (Scale: check-then-write race); `supabase-postgres-best-practices/references/query-partial-indexes.md`, `lock-deadlock-prevention.md`.

<a id="db-02"></a>
### DB-02. Xóa tài khoản (`auth.users`) có thể lỗi FK hoặc xóa mất lịch sử kho của cả nhà

- **Mức độ:** Must fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 3, 7), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0005](../adr/0005-quy-uoc-database.md).
- **Vấn đề:** Các cột kiểm toán (`created_by`, `added_by`, `resolved_by`) và `persons.linked_user_id` tham chiếu người dùng. Nếu dùng `ON DELETE RESTRICT`/`NO ACTION` mặc định, xóa `auth.users` sẽ lỗi khóa ngoại. Nếu dùng `ON DELETE CASCADE`, xóa một thành viên sẽ cuốn mất toàn bộ biến động và hóa đơn của cả nhà. Ngoài ra, xóa user trên Supabase Auth **không tự vô hiệu hóa ngay** các access token JWT đang còn hạn.
- **Đề xuất:**
  - Dùng `ON DELETE SET NULL` (cột cho phép `NULL`) cho mọi cột lịch sử/kiểm toán (`created_by`, `added_by`, `resolved_by`, `persons.linked_user_id`).
  - Dùng `ON DELETE CASCADE` chỉ cho bảng dữ liệu cá nhân (`profiles`, `push_subscriptions`, `notification_prefs`, `household_members`).
  - Chạy quy trình xóa tài khoản trong một Edge Function kiểm tra điều kiện `owner`, thu hồi session (`signOut`/xóa session) trước khi xóa user qua Admin API (giữ `JWT expiry` ngắn nếu cần chặt hơn).
- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0004 và ADR 0005 (liên kết mục "Cơ chế xóa tài khoản và xóa nhà" trong [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Nguồn:** `supabase` skill ("Deleting a user does not invalidate existing access tokens"); `supabase-postgres-best-practices/references/schema-foreign-key-indexes.md`.

---

## Should fix

<a id="sec-08"></a>
### SEC-08. Realtime `postgres_changes` không áp dụng RLS cho sự kiện `DELETE`

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7 `shopping_list_items`), [ADR 0018](../adr/0018-realtime-cho-danh-sach-mua-sam.md).
- **Vấn đề:** Supabase Realtime áp dụng RLS cho `INSERT` và `UPDATE`, nhưng **không áp dụng RLS cho `DELETE`** vì dòng đã biến mất khỏi bảng nên Postgres không đánh giá được policy (payload chỉ chứa khóa chính). Nếu cho phép hard `DELETE` trên `shopping_list_items`, các client khác đang subscribe có thể nhận thông báo PK đã xóa từ nhà khác.
- **Đề xuất:** Không dùng hard `DELETE` trên `shopping_list_items`. Thu hồi quyền `DELETE` trực tiếp từ `authenticated` và chỉ cập nhật `status = 'dismissed' | 'bought'` bằng `UPDATE` (được RLS bảo vệ đầy đủ). Giữ `postgres_changes` cho v1.0 là đủ gọn, chưa cần đổi sang Broadcast.
- **Phân loại:** **(b)** Chi tiết triển khai nằm trong ADR 0018.
- **Nguồn:** Supabase Realtime docs (`postgres_changes` DELETE & RLS limitation).

<a id="sec-09"></a>
### SEC-09. Thiếu cấu hình OAuth redirect allow-list, scoped PAT trong CI và đếm ngược OTP

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [ADR 0012](../adr/0012-xac-thuc-otp-va-google.md), [ADR 0020](../adr/0020-hosting-cloudflare-pages.md), [ADR 0021](../adr/0021-moi-truong-va-quy-trinh-cicd.md).
- **Vấn đề:**
  1. Chưa quy định cấu hình `Site URL` (URL chính xác, không wildcard) và `Redirect URLs allow-list`. Đặt wildcard rộng như `https://*.pages.dev/**` có thể tạo lỗ hổng open redirect sang bất kỳ trang Cloudflare Pages nào khác.
  2. Chưa nêu rõ CI phải dùng **scoped Personal Access Token** cho `SUPABASE_ACCESS_TOKEN` (thay vì classic token từ `supabase login`) và lưu ý rằng `SUPABASE_DB_PASSWORD` dùng cho `supabase db push` / `db dump` **không** bị giới hạn bởi scope của PAT.
  3. Mặc định Supabase Auth giới hạn OTP 1 yêu cầu/60 giây mỗi user và 30 yêu cầu/5 phút mỗi IP (có thể chỉnh `rate_limit_otp` trong Dashboard). Thiếu countdown trên UI sẽ làm người dùng bấm lại dính lỗi 429.
- **Đề xuất:** Khai báo URL chính xác cho production/staging; chỉ dùng wildcard hẹp dạng `https://*-<project>.pages.dev/**` cho staging preview (nếu cần). Tách GitHub Environments riêng cho `staging` và `production` (prod yêu cầu duyệt tay). Thêm bộ đếm ngược 60 giây cho nút gửi lại mã OTP.
- **Phân loại:** **(b)** Chi tiết triển khai trong ADR 0012 và ADR 0021.
- **Nguồn:** `supabase` skill (Scoped PATs & `SUPABASE_DB_PASSWORD`); Supabase Auth docs (Redirect URLs wildcards & Rate Limits).

<a id="sec-10"></a>
### SEC-10. Policy `profiles` và cột `last_household_id`

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7 `profiles`), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md).
- **Vấn đề:** `profiles` không có `household_id`. Nếu policy chỉ cho `id = (select auth.uid())`, thành viên không thấy được tên người cùng nhà trong danh sách thành viên hay lịch sử biến động. Nếu mở `SELECT` cho mọi `authenticated` sẽ lộ danh sách người dùng toàn hệ thống. Ngoài ra, nếu không kiểm tra `last_household_id` khi `UPDATE`, user có thể ghi UUID nhà lạ.
- **Đề xuất:** Cho phép `SELECT` các cột không nhạy cảm của chính mình **hoặc** người có chung ít nhất một nhà (không bao giờ lưu email/SĐT trong bảng này). Với `UPDATE`: chỉ cho sửa dòng của chính mình và kiểm tra `WITH CHECK (id = (select auth.uid()) AND (last_household_id IS NULL OR (select private.has_role(last_household_id, 'viewer'))))`.
- **Phân loại:** **(b)** Chi tiết triển khai RLS trong ADR 0004.
- **Nguồn:** `supabase` skill (`WITH CHECK`, `security_invoker`); `supabase-security-audit`.

<a id="db-03"></a>
### DB-03. Tính `effective_expiry` cộng `pao_days` dễ lệch 1 ngày do múi giờ UTC

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7 `stock_lots`), [ADR 0009](../adr/0009-quan-ly-lo-va-han-su-dung.md).
- **Vấn đề:** `opened_at` là `timestamptz` còn `expiry_date` là `date`. Nếu cộng ngày trực tiếp trên server chạy UTC khi người dùng ở Việt Nam (UTC+7) mở hộp sữa lúc 01:00 sáng, `(opened_at::date)` sẽ lùi về ngày hôm qua, làm hạn sau mở bị sớm mất 1 ngày.
- **Đề xuất:** Khi tính trong `stock_open`, quy đổi `opened_at` sang múi giờ của nhà trước khi cắt về `date`:

```sql
-- v_opened_date là kiểu date theo múi giờ nhà
v_opened_date := (p_opened_at AT TIME ZONE v_timezone)::date;
v_effective_expiry := LEAST(v_expiry_date, v_opened_date + v_pao_days);
-- Lưu ý trong Postgres LEAST bỏ qua NULL, khớp đúng định nghĩa ADR 0009.
```

- **Phân loại:** **(b)** Chi tiết triển khai trong ADR 0009.
- **Nguồn:** `ponytail-review` (Bug: timezone edge case); `supabase-postgres-best-practices/references/schema-data-types.md`.

<a id="db-04"></a>
### DB-04. Thứ tự khóa chống deadlock cho thao tác nhiều món, `PK` của `notification_prefs` và ngoại lệ index

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5 "Chế độ đi chợ", mục 7 `Quy ước chung` & `notification_prefs`), [ADR 0010](../adr/0010-thay-doi-kho-qua-ham-postgres.md).
- **Vấn đề:**
  1. Nếu sau này triển khai RPC lưu cả hóa đơn đi chợ gồm nhiều món trong một transaction mà không khóa theo thứ tự ID cố định, hai người lưu cùng tập món ngược thứ tự sẽ gây deadlock.
  2. `PRODUCT_SPEC.md` mục 7 không ghi rõ khóa chính của `notification_prefs` (`PK (user_id, household_id)`).
  3. Mục 7 "Quy ước chung" ghi "mọi bảng thuộc nhà đều có `household_id` và index bắt đầu bằng cột này" nhưng chưa nhắc 3 ngoại lệ kỹ thuật đã ghi ở ADR 0004.
- **Đề xuất:** Mọi RPC chạm nhiều dòng `items` phải chạy `SELECT id FROM public.items WHERE id = ANY(p_item_ids) ORDER BY id FOR UPDATE` và giữ transaction ngắn (không gọi HTTP ngoài). Bổ sung `PK (user_id, household_id)` và câu ngoại lệ index vào `PRODUCT_SPEC.md`.
- **Phân loại:** **(a)** cho phần `PK` và câu ngoại lệ index (đã sửa trực tiếp ở [PRODUCT_SPEC.md](../PRODUCT_SPEC.md)); **(b)** cho quy tắc khóa `ORDER BY id` trong ADR 0010.
- **Nguồn:** `supabase-postgres-best-practices/references/lock-deadlock-prevention.md`, `lock-short-transactions.md`.

<a id="perf-01"></a>
### PERF-01. Thiếu index trên các cột FK và index đảo chiều cho `has_role` / digest

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0009](../adr/0009-quan-ly-lo-va-han-su-dung.md).
- **Vấn đề:** Postgres không tự tạo index cho khóa ngoại. Thiết kế hiện tại mới nêu index trên `stock_lots(household_id, effective_expiry)` và `stock_movements(household_id, item_id, occurred_at desc)`. Thiếu index FK sẽ làm chậm JOIN, RLS, digest hằng ngày và thao tác `ON DELETE SET NULL`/`CASCADE` khi xóa tài khoản.
- **Đề xuất:** Lên danh sách index bắt buộc khi viết migration:
  - `household_members(user_id, household_id)` (tra nhà theo user khi đổi nhà và RLS)
  - `notification_prefs(household_id, user_id)` (digest quét theo `household_id`)
  - `household_invites(household_id)`, `persons(household_id)`, `persons(linked_user_id) WHERE linked_user_id IS NOT NULL`
  - `categories(household_id, parent_id)`, `locations(household_id)`, `stores(household_id)`
  - `items(household_id, category_id)`, `items(household_id, location_id)` (cân nhắc partial `WHERE archived_at IS NULL`)
  - `item_persons(household_id, person_id)` (và `(household_id, item_id)` nếu không là PK)
  - `stock_lots(household_id, item_id)`, `stock_lots(household_id, store_id)`, `stock_lots(household_id, purchase_id)`
  - `stock_lots(household_id, effective_expiry) WHERE quantity > 0 AND effective_expiry IS NOT NULL` (thu nhỏ index hiện có)
  - `stock_movements(household_id, lot_id)`, `stock_movements(created_by) WHERE created_by IS NOT NULL`
  - `purchases(household_id, store_id)`, `shopping_list_items(household_id, item_id)`
  - `push_subscriptions(user_id)`, `notification_log(household_id, user_id)`, `profiles(last_household_id) WHERE last_household_id IS NOT NULL`
- **Phân loại:** **(b)** Chi tiết triển khai index.
- **Nguồn:** `supabase-postgres-best-practices/references/schema-foreign-key-indexes.md`, `query-partial-indexes.md`, `query-composite-indexes.md`.

<a id="sec-11"></a>
### SEC-11. Index mở của `shopping_list_items` và giới hạn xóa cache trên iOS PWA

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0011](../adr/0011-chien-luoc-mang-yeu.md).
- **Vấn đề:**
  1. `shopping_list_items` khai báo `unique (item_id) where status = 'open'`. Dù `item_id` là UUID duy nhất (không lỗi chéo nhà), thêm `household_id` đứng đầu giúp khớp quy ước chung và hỗ trợ trực tiếp truy vấn theo nhà.
  2. Trên iOS, PWA cài vào Home Screen được miễn luật xóa dữ liệu 7 ngày của Safari ITP, nhưng WebKit vẫn có thể xóa `IndexedDB`/`localStorage` khi thiết bị cạn bộ nhớ hoặc người dùng gỡ icon.
- **Đề xuất:**
  - Cân nhắc đổi partial unique thành `(household_id, item_id) WHERE status = 'open'` ở M3.
  - Gọi `navigator.storage?.persist?.()` ở client và giữ nguyên tắc không coi IndexedDB là nguồn chân lý duy nhất.
- **Phân loại:** **(b)** cho `navigator.storage.persist()`; **(c)** nếu muốn bỏ ngoại lệ khỏi ADR 0004 (đã ghi ở [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)).
- **Nguồn:** WebKit Storage Policy (standalone PWA exemption & storage pressure eviction); `supabase-postgres-best-practices/references/query-composite-indexes.md`.

<a id="simp-01"></a>
### SIMP-01. Một vài chi tiết v1.0 chưa cần dùng (`avatar_path`, hai đích backup, đa tiền tệ)

- **Mức độ:** Should fix
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7, 9), [ADR 0022](../adr/0022-sao-luu-database-hang-dem.md).
- **Vấn đề:**
  1. `profiles.avatar_path`: mục 5 không có màn hình tải/sửa ảnh đại diện, ADR 0017 chỉ thiết kế cho ảnh món. Giữ cột này buộc phải thiết kế thêm bucket/policy riêng hoặc để cột không dùng.
  2. ADR 0022 nêu hai lựa chọn lưu backup ("Cloudflare R2 hoặc GitHub Actions artifacts"). Artifacts có giới hạn thời gian lưu ngắn, không phù hợp làm bản sao lưu dài hạn.
  3. Chưa cần xây bộ ánh xạ chữ số thập phân tiền tệ ngoài VND ở v1.0 khi chỉ phục vụ gia đình Việt Nam.
- **Đề xuất:** Hoãn `avatar_path` (bỏ khỏi schema v1.0 hoặc chưa tạo bucket); chốt duy nhất **Cloudflare R2** cho backup hằng đêm; giữ cột `currency CHAR(3) DEFAULT 'VND'` (rẻ để mở rộng sau) nhưng hoãn logic format đa tiền tệ tới khi thực sự cần.
- **Phân loại:** **(c)** Quyết định phạm vi v1.0 (đã ghi vào [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md), không tự sửa ADR 0022).
- **Nguồn:** `ponytail-review` (Lean / YAGNI).

---

## Nice to have

<a id="perf-02"></a>
### PERF-02. Tìm kiếm không dấu tiếng Việt nên xử lý ở client

- **Mức độ:** Nice to have
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 7).
- **Vấn đề:** Mục 5 yêu cầu tìm không dấu (`"dau goi"` → `"Dầu gội"`), nhưng mục 7 chưa nêu làm ở Postgres (`unaccent` + `pg_trgm`) hay client. Nếu cài extension vào `public` sẽ làm lộ thêm hàm qua PostgREST.
- **Đề xuất:** Vì `get_household_snapshot` đã tải sẵn toàn bộ món (~100–200 KB) về máy, chuẩn hóa chuỗi phía client bằng `normalize('NFD').replace(/[\u0300-\u036f]/g, '')` và chuyển `đ`/`Đ` → `d`/`D`. Nếu sau này cần extension Postgres thì luôn cài vào schema `extensions`.
- **Phân loại:** **(b)** Chi tiết triển khai.
- **Nguồn:** `supabase-security-audit` (Public Extension Schema); `ponytail-review` (Lean / stdlib).

<a id="db-05"></a>
### DB-05. Lựa chọn UUIDv4 vs UUIDv7 khi bảng lịch sử lớn lên

- **Mức độ:** Nice to have
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7), [ADR 0005](../adr/0005-quy-uoc-database.md).
- **Vấn đề:** UUIDv4 ngẫu nhiên gây phân mảnh B-tree index trên bảng rất lớn. Ở quy mô Kho Nhà (1–2 MB/năm/nhà) thì không phải vấn đề, nên không cần thêm extension hay thư viện ở v1.0.
- **Đề xuất:** Giữ UUIDv4 ở v1.0; chỉ cân nhắc UUIDv7 khi `stock_movements` tăng lớn (hoặc khi Supabase chạy phiên bản Postgres hỗ trợ sẵn `uuidv7()`).
- **Phân loại:** **(b)** Ghi chú triển khai tùy chọn.
- **Nguồn:** `supabase-postgres-best-practices/references/schema-primary-keys.md`.

<a id="db-06"></a>
### DB-06. Ràng buộc dấu cho `stock_movements.delta`, giá không âm và `FORCE ROW LEVEL SECURITY`

- **Mức độ:** Nice to have
- **Tài liệu ảnh hưởng:** [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7), [ADR 0004](../adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [ADR 0010](../adr/0010-thay-doi-kho-qua-ham-postgres.md).
- **Vấn đề:** Chưa ghi ràng buộc `CHECK` cho dấu `delta` theo `type` (`purchase > 0`, `consume`/`discard < 0`, `open = 0`), giá không âm (`unit_price >= 0`, `total_paid >= 0`), ngưỡng không âm (`min_quantity >= 0`, `restock_to >= 0`). Khi viết migration cũng cần nhớ Postgres không hỗ trợ `ADD CONSTRAINT IF NOT EXISTS`.
- **Đề xuất:** Thêm các ràng buộc `CHECK` ngay trong lệnh `CREATE TABLE` và bật thêm `FORCE ROW LEVEL SECURITY` làm lớp phòng vệ phụ cho các role không có `BYPASSRLS`.
- **Phân loại:** **(b)** Chi tiết triển khai schema.
- **Nguồn:** `supabase-postgres-best-practices/references/schema-constraints.md`, `security-rls-basics.md`; `supabase-security-audit`.

---

## Phụ lục: Ma trận gợi ý quyền & RLS cho các bảng ở mục 7

| Bảng | `household_id` | SELECT | INSERT | UPDATE | DELETE | Ghi chú chính |
|---|---|---|---|---|---|---|
| `profiles` | Không | chính mình hoặc cùng nhà | trigger auth | chính mình (`WITH CHECK` `last_household_id`) | cascade từ auth | Không lưu email/SĐT; hoãn `avatar_path` |
| `households` | PK `id` | `viewer` (chưa xóa) | RPC tạo nhà | `admin` | không (dùng `deleted_at` qua RPC `owner`) | `has_role` lọc `deleted_at IS NULL` |
| `household_members` | Có | `viewer` | RPC join/tạo nhà | RPC đổi vai trò | RPC xóa/rời nhà | Unique 1 `owner`/nhà; `admin` không đụng `owner`/`admin` |
| `household_invites` | Có | `admin` (ẩn `token_hash`) | RPC tạo lời mời | RPC thu hồi | không | `CHECK (role IN ('admin','member','viewer'))` |
| `persons` | Có | `viewer` | `admin` | `admin` (`archived_at`) | không | Composite FK `(household_id, linked_user_id)` |
| `category_templates` / `location_templates` / `item_templates` | Không (dùng chung) | `authenticated` | không | không | không | Seed bằng migration |
| `categories` / `locations` / `stores` | Có | `viewer` | `admin` | `admin` (`archived_at`) | không | Composite FK `categories(household_id, parent_id)` |
| `items` | Có | `viewer` | `member` (hoặc RPC) | `member` (cột cho phép, khóa `quantity`/`version`/`household_id`) | không (`archived_at`) | Composite FK `category_id`/`location_id` |
| `item_persons` | Có | `viewer` | `member` | không | `member` (gỡ nhãn người) | Composite FK `item_id` và `person_id` |
| `stock_lots` | Có | `viewer` | RPC `stock_*` only | RPC `stock_*` only | không | Partial index `quantity > 0 AND effective_expiry IS NOT NULL` |
| `stock_movements` | Có | `viewer` | RPC `stock_*` only | không (bất biến) | không (bất biến) | `UNIQUE (household_id, client_op_id)` (xem SEC-01) & `reverts_id` |
| `purchases` | Có | `viewer` | RPC `stock_*` only | RPC only | không | `total_paid >= 0` |
| `shopping_list_items` | Có | `viewer` | `member` | `member` (`status = 'dismissed'/'bought'`) | không (xem SEC-08) | Realtime `postgres_changes` |
| `push_subscriptions` | Không | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | Edge Function (`service_role`) xóa khi HTTP 404/410 |
| `notification_prefs` | Có | `user_id = auth.uid()` và `viewer` | `user_id = auth.uid()` và `viewer` | `user_id = auth.uid()` và `viewer` | `user_id = auth.uid()` | `PK (user_id, household_id)` + FK `household_members` |
| `notification_log` | Có | không (hoặc `user_id = auth.uid()`) | `service_role` only | không | không | Chốt khóa `UNIQUE` trong `OPEN_QUESTIONS.md` |

## Chưa thể kiểm chứng

- Chưa có mã nguồn, SQL migration, hay Supabase local nên chưa chạy được `supabase db advisors`, `pgTAP`, hay truy vấn kiểm tra `EXPLAIN` thực tế.
- Hành vi cấp `EXECUTE` trên `private.has_role()` cho `authenticated` kết hợp `db_schemas` của PostgREST cần được kiểm chứng bằng test pgTAP và gọi HTTP thật khi khởi tạo M0.
- Thời hạn `JWT expiry`, cài đặt `rate_limit_otp` thực tế và quy tắc `Redirect URLs` cần kiểm tra trực tiếp trên Dashboard khi tạo project `staging` và `production`.
