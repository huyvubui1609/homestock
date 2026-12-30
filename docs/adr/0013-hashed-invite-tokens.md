# 0013. Cơ chế lời mời bằng token ngẫu nhiên chỉ lưu hash SHA-256

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Chủ nhà và admin cần mời người thân vào nhà bằng link `https://<domain>/join/<token>` hoặc mã QR. Nếu bảng `household_invites` lưu token gốc hoặc dùng mã ngắn, một lỗ hổng đọc database hoặc hành vi dò token sẽ cho phép người lạ tự tham gia vào nhà người khác.

## Quyết định

Thiết kế bảng `household_invites` và luồng tham gia như sau:

- **Token:** sinh ngẫu nhiên 32 byte mật mã học. Link trả về dạng `https://<domain>/join/<token>` (có thể tạo mã QR từ link này).
- **Chỉ lưu hash:** database chỉ lưu `token_hash` (SHA-256, `UNIQUE`), không lưu token gốc.
- **Thuộc tính kiểm soát:** mỗi lời mời có `role`, `expires_at` (mặc định 7 ngày), `max_uses`, `use_count`, `created_by`, `revoked_at` (thu hồi được).
- **Luồng người chưa có tài khoản:** mở link sẽ đăng nhập trước (giữ token qua bước đăng nhập), sau đó tự động gọi hàm tham gia nhà.
- **Chống dò:** áp dụng giới hạn số lần thử token sai (rate limit).

## Các phương án đã cân nhắc

### Phương án A: Token 32 byte, chỉ lưu SHA-256 hash + hạn dùng + max_uses + rate limit (được chọn)
- **Ưu điểm:** lộ bản dump database cũng không lộ link mời còn hiệu lực; kiểm soát được số lượt dùng và thu hồi tức thì; 32 byte entropy không thể đoán mò.
- **Nhược điểm:** không hiển thị lại được link cũ sau khi đã tạo (nếu quên phải tạo link mới).

### Phương án B: Lưu trực tiếp token dạng rõ trong database
- **Ưu điểm:** xem lại và copy lại link mời bất cứ lúc nào.
- **Nhược điểm:** nếu bị lộ dữ liệu hoặc backup, kẻ tấn công chiếm được mọi lời mời chưa hết hạn.

### Phương án C: Mã mời 6 chữ số ngắn để đọc qua điện thoại
- **Ưu điểm:** dễ gõ tay.
- **Nhược điểm:** không gian mã quá nhỏ, phụ thuộc nặng vào rate limit và dễ bị dò; link + QR đã đủ tiện trong nhóm gia đình.

## Hệ quả

- **Tích cực:** bề mặt tấn công nhỏ, thu hồi ngay được link gửi nhầm, dễ gắn vai trò cho từng đợt mời.
- **Tiêu cực:** cần triển khai cụ thể cơ chế lưu trữ/cưỡng chế rate limit (Edge Function hoặc bảng đếm theo IP/user) và quy tắc không cho `admin` tạo lời mời vai trò `owner`/`admin` ở mốc M1.
- **Rủi ro:** token nằm trong URL nên cần tránh gửi `Referer` ra bên thứ ba (xử lý bằng `Referrer-Policy` trong `_headers`, xem ADR 0020) và không log nguyên URL `/join/<token>` lên Sentry.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 4, 7)
- Mô hình đa nhà và phân quyền: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Hosting và security headers: [0020-cloudflare-pages-hosting.md](./0020-cloudflare-pages-hosting.md)
- Giám sát lỗi Sentry: [0024-sentry-error-monitoring.md](./0024-sentry-error-monitoring.md)
- Bổ sung bởi: [ADR 0033](./0033-admin-permissions-and-invite-limits.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Mã hóa token 32 byte bằng base64url (không padding); thêm `CHECK (role IN ('admin', 'member', 'viewer'))` và không trả `token_hash` về client ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).
- Dùng một lệnh atomic `UPDATE ... WHERE revoked_at IS NULL AND expires_at > now() AND (max_uses IS NULL OR use_count < max_uses) RETURNING ...` để tránh vượt `max_uses` khi join đồng thời; không tăng `use_count` nếu người gọi đã là thành viên.
- Đặt rate limit ngay tại điểm vào công khai duy nhất (nếu expose RPC trực tiếp thì đếm trong Postgres; nếu đặt ở Edge Function thì `REVOKE` RPC nội bộ khỏi `authenticated`) ([SEC-05](../reviews/2026-12-30-supabase-security-review.md#sec-05)).
  - Đã thay bằng phương án chốt cụ thể tại [ADR 0033](./0033-admin-permissions-and-invite-limits.md): rate limit trong Postgres (`invite_attempts`) ngay trong `invite_accept` và khóa `FOR UPDATE`.
