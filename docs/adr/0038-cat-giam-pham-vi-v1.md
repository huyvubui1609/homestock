# 0038. Cắt giảm phạm vi v1.0 (`avatar_path` và đa tiền tệ)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Bản rà soát chỉ ra hai chi tiết chưa cần dùng trong v1.0 ([SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)): cột `profiles.avatar_path` không có màn hình tải ảnh đại diện (trong khi [ADR 0017](./0017-xu-ly-va-luu-tru-anh-san-pham.md) chỉ thiết kế bucket cho ảnh món), và chưa cần xây bộ định dạng/chuyển đổi đa tiền tệ ngoài VND khi người dùng mục tiêu là gia đình tại Việt Nam. Phần đích sao lưu của SIMP-01 được chốt riêng tại [ADR 0036](./0036-pham-vi-sao-luu.md).

## Quyết định

1. **Bỏ `profiles.avatar_path`:** không tạo cột này trong schema v1.0 và không dựng bucket ảnh đại diện riêng. Giao diện hiển thị chữ cái đầu kèm màu nền cho người dùng.
2. **Chỉ dùng VND trong v1.0:**
   - Vẫn giữ cột `households.currency` (`CHAR(3)`, mặc định `'VND'`) theo [ADR 0005](./0005-quy-uoc-database.md) để rẻ khi mở rộng sau.
   - Không cho đổi tiền tệ trong cài đặt nhà (bỏ mục đổi tiền tệ ở giao diện cài đặt nhà và bước 1 wizard tạo nhà).
   - Format hiển thị bằng API chuẩn của trình duyệt: `Intl.NumberFormat('vi-VN', { style: 'currency', currency })`.

## Các phương án đã cân nhắc

### Phương án A: Bỏ `avatar_path`, giữ cột `currency = 'VND'` nhưng khóa đổi ở UI (được chọn)
- **Ưu điểm:** tránh tạo cột chết, bucket thừa và policy Storage không dùng; không phải viết bảng ánh xạ exponent cho nhiều loại tiền tệ ở v1.0 nhưng vẫn giữ chỗ rẻ trong schema.
- **Nhược điểm:** nếu sau này cần ảnh đại diện hoặc tiền tệ khác VND sẽ phải bổ sung migration/policy và bảng exponent tương ứng.

### Phương án B: Giữ `profiles.avatar_path` và hỗ trợ chọn đa tiền tệ ngay ở v1.0
- **Ưu điểm:** không cần mở rộng giao diện hay schema sau này.
- **Nhược điểm:** tăng phạm vi thiết kế bucket/policy avatar, luồng nén/upload và logic format số thập phân mà v1.0 chưa cần đến.

## Hệ quả

- **Tích cực:** giảm độ phức tạp của schema, policy Storage, cài đặt nhà và kiểm thử ở M0–M4.
- **Tiêu cực:** không cho đổi tiền tệ hay tải ảnh đại diện ở v1.0.
- **Rủi ro:** không đáng kể. Lưu ý giữ quy ước `BIGINT` minor units của [ADR 0005](./0005-quy-uoc-database.md) để khi mở rộng đa tiền tệ không phải đổi kiểu cột tiền.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 3, 4, 7)
- Báo cáo rà soát: [SIMP-01](../reviews/2026-12-30-supabase-security-review.md#simp-01)
- Quy ước database: [0005-quy-uoc-database.md](./0005-quy-uoc-database.md)
- Đích sao lưu duy nhất (phần còn lại của SIMP-01): [0036-pham-vi-sao-luu.md](./0036-pham-vi-sao-luu.md)
