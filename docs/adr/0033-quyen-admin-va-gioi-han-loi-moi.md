# 0033. Quyền `admin`, khóa đồng thời và rate limit lời mời trong Postgres

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

[ADR 0004](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md) và [ADR 0013](./0013-co-che-loi-moi-bang-hash-token.md) chưa chốt rõ phạm vi vai trò mà `admin` được cấp qua lời mời hoặc xóa bỏ, chưa chốt nơi đặt rate limit cho lời mời, và còn nguy cơ race condition vượt `max_uses` khi hai người dùng cùng mở một link ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).

## Quyết định

1. **Quyền của `admin` với lời mời:** `admin` chỉ tạo được lời mời vai trò `member` hoặc `viewer`. Chỉ `owner` tạo được lời mời vai trò `admin`. Không có lời mời vai trò `owner` (`owner` chỉ đổi qua thao tác chuyển quyền).
2. **Quyền của `admin` với thành viên:** `admin` chỉ đổi vai trò hoặc xóa `member`/`viewer`. Chỉ `owner` đổi vai trò hoặc xóa `admin`.
3. **Rate limit trong Postgres:** đặt ngay trong RPC `invite_accept` qua bảng `invite_attempts (user_id, attempted_at, success)`. Quá 10 lần sai trong 1 giờ thì từ chối cho đến hết cửa sổ 1 giờ. Người mở link bắt buộc đăng nhập trước nên đếm theo `user_id` là đủ. Token 32 byte đã đủ chống dò; giới hạn này là lớp phòng thủ bổ sung.
4. **Chống vượt `max_uses`:** trong `invite_accept`, khóa dòng lời mời bằng `SELECT ... FOR UPDATE` trước khi kiểm tra `revoked_at`, `expires_at`, `max_uses` và tăng `use_count` (không tăng nếu caller đã là thành viên).

```sql
CREATE TABLE public.invite_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  success boolean NOT NULL
);

CREATE INDEX invite_attempts_user_time_idx
  ON public.invite_attempts (user_id, attempted_at DESC);
```

## Các phương án đã cân nhắc

### Phương án A: Rate limit trong Postgres (`invite_attempts`) + `FOR UPDATE` (được chọn)
- **Ưu điểm:** nằm đúng tại điểm vào duy nhất nên không thể gọi thẳng PostgREST `/rpc/invite_accept` để bỏ qua; không phải dựng Edge Function riêng chỉ để kiểm tra rate limit; `FOR UPDATE` khóa chặt đồng thời.
- **Nhược điểm:** bảng `invite_attempts` phát sinh dòng ghi nhỏ, cần dọn bản ghi cũ định kỳ (hoặc chấp nhận dung lượng nhỏ ở quy mô gia đình).

### Phương án B: Đặt rate limit ở Edge Function hoặc Cloudflare rule
- **Ưu điểm:** chặn request trước khi chạm Postgres.
- **Nhược điểm:** nếu RPC vẫn mở cho `authenticated` thì bị bypass qua `/rpc/...`; nếu khóa RPC phải thêm một hop Edge Function và quản lý secret `service_role`.

### Phương án C: Cho `admin` tạo lời mời `admin` và xóa `admin` khác
- **Ưu điểm:** ít nhánh kiểm tra vai trò hơn.
- **Nhược điểm:** cho phép `admin` leo quyền ngầm hoặc loại bỏ đồng cấp mà không qua `owner`.

## Hệ quả

- **Tích cực:** đóng dứt điểm lỗ hổng bypass rate limit, leo quyền qua lời mời và race condition vượt `max_uses`; kiểm thử trực tiếp được bằng pgTAP ở M1.
- **Tiêu cực:** cần bổ sung bảng `invite_attempts` (bật RLS, chặn client đọc/ghi trực tiếp) và index `(user_id, attempted_at DESC)`.
- **Rủi ro:** người dùng thử sai nhiều lần có thể bị khóa thử 1 giờ; chấp nhận vì link mời hợp lệ không cần gõ tay. Nếu bảng `invite_attempts` phình lớn sau nhiều năm thì thêm job dọn dòng cũ hơn 24 giờ.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 3, 4, 7)
- Báo cáo rà soát: [SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)
- Làm rõ cho: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md), [0013-co-che-loi-moi-bang-hash-token.md](./0013-co-che-loi-moi-bang-hash-token.md)
