# 0004. Mô hình đa nhà (multi-tenancy) và phân quyền bằng RLS

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Kho Nhà phục vụ gia đình mình trước nhưng kiến trúc phải sẵn sàng cho nhiều gia đình khác dùng chung một database. Một tài khoản có thể thuộc nhiều nhà (ví dụ nhà mình và nhà ông bà). Mọi rò rỉ dữ liệu chéo nhà là lỗi nghiêm trọng.

## Quyết định

Áp dụng mô hình multi-tenancy ở mức dòng trên một database PostgreSQL chung:

- **Khóa cô lập:** mọi bảng thuộc sở hữu của nhà đều có cột `household_id` và có index bắt đầu bằng `household_id` (trừ các unique constraint kỹ thuật như `token_hash`, `client_op_id`, hoặc `item_id` trên mục mua sắm đang mở).
- **Row Level Security (RLS):** bật RLS cho mọi bảng. Không có bảng nào mở quyền mặc định cho client.
- **Hàm kiểm tra quyền:** tạo hàm `has_role(household_id, min_role)` với thuộc tính `SECURITY DEFINER` và `search_path` rỗng (tránh tấn công chèn object qua search_path). Mọi policy RLS và đầu mỗi hàm RPC kho đều gọi hàm này.
- **4 vai trò trong `household_members`:** `owner`, `admin`, `member`, `viewer`:
  - `viewer`: xem kho, lịch sử, thống kê.
  - `member`: thêm/sửa/lưu trữ món; nhập, dùng, mở, bỏ hàng; thêm/đánh dấu danh sách mua.
  - `admin`: quản lý danh mục, vị trí, người dùng đồ, cửa hàng; tạo/thu hồi lời mời; đổi vai trò (trừ `owner` và `admin` khác) và xóa thành viên (trừ `owner`); đổi tên nhà, tiền tệ, múi giờ.
  - `owner`: toàn quyền, bao gồm chuyển quyền `owner` và xóa nhà.
- **Quy tắc thành viên:**
  - Mỗi nhà có đúng một `owner`, cưỡng chế bằng unique index trên `household_members` cho vai trò `owner`.
  - `admin` không đổi được vai trò của `owner` hay `admin` khác; chỉ `owner` làm được.
  - Thành viên bất kỳ tự rời nhà được, riêng `owner` phải chuyển quyền hoặc xóa nhà trước.
  - Xóa tài khoản: nếu là `owner` của nhà còn người khác thì phải chuyển quyền trước; nếu nhà chỉ có một mình thì xóa luôn nhà.

## Các phương án đã cân nhắc

### Phương án A: Bảng chung có `household_id` + RLS + `has_role()` (được chọn)
- **Ưu điểm:** vận hành đơn giản, một bộ migration duy nhất, hỗ trợ tự nhiên một tài khoản thuộc nhiều nhà, kiểm thử chéo nhà trực tiếp bằng pgTAP.
- **Nhược điểm:** mọi bảng và index mới đều phải nhớ thêm `household_id` và viết policy; lỗi policy có thể làm lộ dữ liệu nếu thiếu test.

### Phương án B: Mỗi nhà một schema hoặc một database riêng
- **Ưu điểm:** cô lập dữ liệu ở mức vật lý/logic cao hơn.
- **Nhược điểm:** không phù hợp gói Supabase free, phức tạp khi chạy migration cho hàng trăm nhà, khó chuyển đổi nhanh giữa nhiều nhà và khó làm thống kê chéo sau này.

### Phương án C: Kiểm tra quyền ở client hoặc chỉ trong Edge Functions
- **Ưu điểm:** dễ viết bằng TypeScript.
- **Nhược điểm:** client không đáng tin cậy; Supabase PostgREST mở trực tiếp tới database nên bỏ qua Edge Function sẽ vượt qua được kiểm tra quyền.

## Hệ quả

- **Tích cực:** bảo mật được cưỡng chế ngay tại tầng database, nhất quán cho mọi luồng (PostgREST, RPC, Realtime).
- **Tiêu cực:** cần viết và bảo trì ma trận test pgTAP cho mọi cặp (vai trò × bảng × thao tác).
- **Rủi ro:** hàm `SECURITY DEFINER` có thể vượt RLS nếu viết sai `search_path` hoặc thiếu kiểm tra đầu vào; ràng buộc `admin` không được phát hành lời mời vai trò `admin`/`owner` cần được đặc tả rõ khi triển khai RPC. Cách giảm thiểu: luôn đặt `search_path = ''`, gọi tên bảng đầy đủ schema, và khóa bằng test pgTAP (xem ADR 0023).

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 2, 3, 7)
- Đột biến kho qua hàm Postgres: [0010-thay-doi-kho-qua-ham-postgres.md](./0010-thay-doi-kho-qua-ham-postgres.md)
- Lời mời: [0013-co-che-loi-moi-bang-hash-token.md](./0013-co-che-loi-moi-bang-hash-token.md)
- Storage ảnh: [0017-xu-ly-va-luu-tru-anh-san-pham.md](./0017-xu-ly-va-luu-tru-anh-san-pham.md)
- Kiểm thử pgTAP: [0023-chien-luoc-kiem-thu.md](./0023-chien-luoc-kiem-thu.md)
- Bổ sung bởi: [ADR 0031](./0031-khong-co-mon-rieng-tu-v1.md), [ADR 0032](./0032-rang-buoc-unique-theo-nha.md), [ADR 0033](./0033-quyen-admin-va-gioi-han-loi-moi.md), [ADR 0034](./0034-bao-ve-cot-items-bang-column-grant.md), [ADR 0037](./0037-xoa-tai-khoan-va-xoa-nha.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md) (không thay đổi quyết định ở trên):
- Đặt `has_role()` trong schema `private` (không expose ra PostgREST), dùng `SECURITY DEFINER`, `SET search_path = ''`, lọc `households.deleted_at IS NULL`, bọc `(SELECT auth.uid())`, `REVOKE EXECUTE ... FROM PUBLIC, anon` và cấp `USAGE`/`EXECUTE` cho `authenticated` để policy RLS gọi được ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Policy luôn dùng `TO authenticated`, bọc `(SELECT private.has_role(...))`, `UPDATE` luôn có cả `USING` và `WITH CHECK`; không dùng `auth.role()`. View (nếu có) dùng `WITH (security_invoker = true)` ([SEC-03](../reviews/2026-12-30-supabase-security-review.md#sec-03)).
- Dùng composite FK `(household_id, ...)` cho mọi tham chiếu cùng nhà (đặc biệt `item_persons`, `items`, `stock_lots`, `stock_movements`, `categories.parent_id`, `persons.linked_user_id`, `notification_prefs`) ([SEC-02](../reviews/2026-12-30-supabase-security-review.md#sec-02)).
- `profiles`: chỉ cho xem dòng của mình hoặc người chung nhà; `UPDATE` kiểm tra `last_household_id IS NULL OR private.has_role(last_household_id, 'viewer')` ([SEC-10](../reviews/2026-12-30-supabase-security-review.md#sec-10)).
- Các cột kiểm toán (`created_by`, `added_by`, `resolved_by`, `persons.linked_user_id`) dùng `ON DELETE SET NULL` để xóa tài khoản không làm mất lịch sử kho ([DB-02](../reviews/2026-12-30-supabase-security-review.md#db-02)).
- Đánh index cho mọi cột FK và index đảo chiều `household_members(user_id, household_id)` ([PERF-01](../reviews/2026-12-30-supabase-security-review.md#perf-01)); cân nhắc `FORCE ROW LEVEL SECURITY` làm lớp phòng vệ phụ ([DB-06](../reviews/2026-12-30-supabase-security-review.md#db-06)).
