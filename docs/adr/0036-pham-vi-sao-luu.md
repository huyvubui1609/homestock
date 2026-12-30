# 0036. Phạm vi sao lưu database hằng đêm lên Cloudflare R2

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30
- **Thay thế:** [ADR 0022](./0022-sao-luu-database-hang-dem.md)

## Bối cảnh

[ADR 0022](./0022-sao-luu-database-hang-dem.md) chưa chọn dứt khoát giữa Cloudflare R2 và GitHub Actions artifacts, đồng thời chưa làm rõ việc `supabase db dump` mặc định chỉ xuất schema, bỏ sót dữ liệu schema `auth` và không bao gồm file ảnh nhị phân trong Storage ([SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06)). Cần chốt một đích lưu duy nhất và quy trình dump/khôi phục rõ ràng.

## Quyết định

Thiết lập workflow GitHub Actions chạy mỗi đêm:

1. **Đích lưu duy nhất: Cloudflare R2** (gói free). Bỏ phương án lưu vào GitHub Actions artifacts vì thời gian giữ ngắn, không phù hợp làm bản sao lưu dài hạn.
2. **Dump 3 file mỗi đêm** theo hướng dẫn [Supabase Backup & Restore bằng CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore):
   - Roles: `supabase db dump --db-url "$DB_URL" -f roles.sql --role-only`
   - Schema: `supabase db dump --db-url "$DB_URL" -f schema.sql`
   - Data (gồm dữ liệu schema `auth` để giữ tài khoản): `supabase db dump --db-url "$DB_URL" -f data.sql --data-only --use-copy`
   - Các cờ chi tiết phụ thuộc phiên bản CLI (chọn `--db-url` hay `--remote`, cờ loại trừ `-x "storage.buckets_vectors" -x "storage.vector_indexes"`, và xác nhận dữ liệu `auth` được xuất đủ) sẽ được **kiểm tra ở M5** trong lần diễn tập khôi phục đầu tiên.
3. **Mã hóa:** mã hóa bằng **`age`** trước khi tải lên R2. Khóa công khai lưu trong config/secrets; khóa giải mã giữ ngoài repo và CI.
4. **Chính sách lưu giữ:** giữ **30 bản hằng ngày** và **12 bản hằng tháng**.
5. **Không sao lưu file ảnh trong Storage ở v1.0:** ảnh món chụp lại được nên chấp nhận rủi ro mất ảnh. Ghi nhận đây là `// shortcut: v1.0 không sao lưu file nhị phân trong Supabase Storage, xem lại sau v1.0 hoặc khi có ảnh khó chụp lại`.
6. **Diễn tập khôi phục:** thử khôi phục vào Supabase local một lần ở **M5**, sau đó mỗi quý một lần. Ghi kết quả diễn tập vào `docs/`.

## Các phương án đã cân nhắc

### Phương án A: Cloudflare R2 + dump 3 file có `auth` + mã hóa `age` + bỏ ảnh (được chọn)
- **Ưu điểm:** chi phí 0 USD, giữ dài hạn đúng chính sách 30 ngày / 12 tháng, giữ được tài khoản `auth.users` để không gãy khóa ngoại sang `profiles`/`household_members`, luồng tự động gọn nhẹ.
- **Nhược điểm:** không bảo toàn file ảnh WebP nếu mất Storage; không có PITR từng giây như gói trả phí.

### Phương án B: Lưu backup vào GitHub Actions artifacts
- **Ưu điểm:** không cần cấu hình thêm bucket R2.
- **Nhược điểm:** thời hạn lưu ngắn, không phù hợp làm kho backup dài hạn.

### Phương án C: Đồng bộ cả bucket ảnh Storage sang R2 ngay từ v1.0
- **Ưu điểm:** khôi phục được cả ảnh món khi có sự cố.
- **Nhược điểm:** thêm tác vụ đồng bộ, quyền S3/token và dung lượng theo dõi trong khi ảnh đồ gia dụng chụp lại được.

## Hệ quả

- **Tích cực:** chỉ còn một đích backup rõ ràng, đảm bảo đủ roles/schema/data (gồm `auth`) và có lịch diễn tập định kỳ.
- **Tiêu cực:** phải giữ khóa bí mật `age` an toàn và theo dõi cảnh báo khi job backup ban đêm lỗi.
- **Rủi ro:** file ảnh Storage không được sao lưu ở v1.0; các bản dump chứa dữ liệu `auth` nhạy cảm nên bắt buộc mã hóa `age` trước khi rời runner CI. Cũng cần khai báo định nghĩa `pg_cron` (không kèm secret) trong SQL migration.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 9, 10)
- Báo cáo rà soát: [SEC-06](../reviews/2026-12-30-supabase-security-review.md#sec-06), [SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)
- Thay thế: [0022-sao-luu-database-hang-dem.md](./0022-sao-luu-database-hang-dem.md)
- Lưu trữ ảnh: [0017-xu-ly-va-luu-tru-anh-san-pham.md](./0017-xu-ly-va-luu-tru-anh-san-pham.md)
