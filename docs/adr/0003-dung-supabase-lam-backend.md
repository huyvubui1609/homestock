# 0003. Dùng Supabase làm backend thay vì tự xây API server

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Kho Nhà cần dữ liệu quan hệ (nhà, thành viên, món, lô, biến động, hóa đơn), giao dịch nguyên tử có khóa dòng, phân quyền theo vai trò, xác thực, lưu ảnh private, đồng bộ realtime cho danh sách mua sắm và tác vụ định kỳ gửi thông báo. Quy mô ban đầu nhỏ (vài trăm món mỗi nhà, 1–2 MB database/năm/nhà).

## Quyết định

Sử dụng Supabase làm backend duy nhất, gồm các thành phần: PostgreSQL, Auth, Row Level Security (RLS), Storage, Realtime, Edge Functions và `pg_cron`. Không tự xây dựng hay vận hành một API server riêng.

Mọi logic nghiệp vụ nhạy cảm (đột biến kho, kiểm tra vai trò, snapshot prefetch) nằm trực tiếp trong các hàm Postgres hoặc Edge Functions.

Giới hạn gói free đã tính đến:
- Database 500 MB và Storage 1 GB (đủ chứa khoảng 10.000 ảnh WebP 100 KB).
- Project free bị tạm dừng sau 1 tuần không hoạt động ([Supabase pricing](https://supabase.com/pricing)); production có người nhà dùng hằng ngày, staging có thể bật lại khi cần.
- Khi vượt giới hạn, nâng cấp lên gói Pro (khoảng 25 USD/tháng) mà không phải sửa frontend tĩnh.

## Các phương án đã cân nhắc

### Phương án A: Supabase (được chọn)
- **Ưu điểm:** đầy đủ Postgres, RLS, Auth, Storage, Realtime, Edge Functions và `pg_cron` trên một nền tảng; dữ liệu quan hệ và transaction mạnh; migration chuẩn SQL; có gói free đủ cho v1.0.
- **Nhược điểm:** gói free không có backup tự động và có cơ chế tạm dừng khi nhàn rỗi; gắn một phần vào SDK và quy ước Auth/Storage của Supabase.

### Phương án B: Tự xây API server (Node.js/Go + Postgres)
- **Ưu điểm:** toàn quyền kiểm soát runtime, middleware, routing và ít phụ thuộc nhà cung cấp.
- **Nhược điểm:** phải tự xây và bảo trì Auth, phân quyền, upload ảnh, realtime WebSocket, cron scheduler, hosting và bảo mật server. Chi phí phát triển và vận hành quá cao cho một app gia đình.

### Phương án C: Firebase (Firestore)
- **Ưu điểm:** SDK offline tốt và tích hợp Auth/Storage/Functions nhanh.
- **Nhược điểm:** dữ liệu kho có tính quan hệ cao (lô, biến động, hóa đơn, thống kê chi tiêu theo tháng/danh mục/cửa hàng) và cần transaction khóa dòng + ràng buộc unique nghiêm ngặt. Mô hình tài liệu NoSQL khó kiểm soát toàn vẹn và khó truy vấn tổng hợp hơn Postgres.

## Hệ quả

- **Tích cực:** rút ngắn đáng kể thời gian xây dựng v1.0; logic toàn vẹn dữ liệu đặt sát dữ liệu trong Postgres; hỗ trợ phát triển local qua Supabase CLI.
- **Tiêu cực:** cần tự dựng cơ chế backup ngoài cho gói free (xem ADR 0022) và nắm vững RLS/SECURITY DEFINER để tránh lỗi bảo mật.
- **Rủi ro:** phụ thuộc vào nền tảng Supabase. Cách giảm thiểu: phần lõi là PostgreSQL thuần (schema, RLS, hàm SQL), có thể chuyển sang Postgres tự host nếu cần trong tương lai.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, 8, 9)
- Multi-tenancy và RLS: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md)
- Đột biến kho qua hàm Postgres: [0010-thay-doi-kho-qua-ham-postgres.md](./0010-thay-doi-kho-qua-ham-postgres.md)
- Môi trường và CI/CD: [0021-moi-truong-va-quy-trinh-cicd.md](./0021-moi-truong-va-quy-trinh-cicd.md)
- Sao lưu database hằng đêm: [0022-sao-luu-database-hang-dem.md](./0022-sao-luu-database-hang-dem.md)
