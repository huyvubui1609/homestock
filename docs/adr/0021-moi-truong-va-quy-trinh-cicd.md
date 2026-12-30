# 0021. Tách môi trường staging/production và quy trình CI/CD

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Database của Kho Nhà chứa nhiều hàm kho nguyên tử, ràng buộc toàn vẹn và policy RLS. Đẩy trực tiếp migration chưa kiểm thử lên môi trường người nhà đang dùng có thể làm hỏng dữ liệu hoặc mở lỗ hổng bảo mật.

## Quyết định

Duy trì **2 project Supabase free riêng biệt**: `staging` và `production`, cùng với quy trình CI/CD trên GitHub Actions + Cloudflare Pages:

- **Quản lý schema:** mọi thay đổi database đi qua **Supabase CLI migrations** lưu trong repo. Không sửa schema thủ công trên dashboard.
- **Đồng bộ type:** sinh tự động TypeScript types từ schema Supabase để frontend luôn khớp DB.
- **Lưu ý gói free:** project free bị tạm dừng sau 1 tuần không hoạt động ([Supabase pricing](https://supabase.com/pricing)). `production` có người dùng hằng ngày nên không bị dừng; `staging` nếu bị dừng thì bật lại khi cần.

**Luồng CI/CD 3 bước:**
1. **Pull Request:** chạy lint, typecheck, Vitest, pgTAP trên Supabase local, Playwright và tạo bản preview trên Cloudflare Pages.
2. **Merge vào `main`:** chạy migration lên `staging` và deploy frontend lên `staging`.
3. **Tạo tag release:** chạy migration lên `production` (bắt buộc duyệt tay / manual approval), sau đó deploy frontend lên `production`.

## Các phương án đã cân nhắc

### Phương án A: `staging` + `production` + migrations trong repo + duyệt tay khi lên prod (được chọn)
- **Ưu điểm:** kiểm chứng migration và luồng auth/push trên môi trường thật trước khi tới người nhà; lịch sử schema nằm hoàn toàn trong git; tận dụng 2 project free.
- **Nhược điểm:** phải cấu hình và giữ đồng bộ secrets/cấu hình Auth/Resend giữa hai môi trường; `staging` có thể ngủ sau 1 tuần không dùng.

### Phương án B: Chỉ dùng một project Supabase duy nhất
- **Ưu điểm:** ít cấu hình hơn.
- **Nhược điểm:** mọi migration thử nghiệm hoặc bug RLS đều tác động thẳng vào dữ liệu gia đình thật.

### Phương án C: Tự động đẩy mọi commit trên `main` thẳng lên `production`
- **Ưu điểm:** phát hành nhanh hơn.
- **Nhược điểm:** không có điểm chặn để kiểm tra trước khi thay đổi schema database thật (migration SQL khó rollback hơn code frontend).

## Hệ quả

- **Tích cực:** thay đổi schema lặp lại được, type frontend khớp DB và có bước duyệt tay trước khi chạm dữ liệu production.
- **Tiêu cực:** cần quản lý kỹ GitHub Environments / secrets cho cả `staging` và `production`.
- **Rủi ro:** migration làm thay đổi cột đang dùng khi frontend cũ còn mở (trong lúc PWA chưa refresh SW) có thể gây lỗi tạm thời. Cách giảm thiểu: ưu tiên migration tương thích ngược (expand-and-contract) cho thay đổi phá vỡ schema.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 8, 9, 10)
- Dùng Supabase làm backend: [0003-dung-supabase-lam-backend.md](./0003-dung-supabase-lam-backend.md)
- Hosting Cloudflare Pages: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
- Chiến lược kiểm thử: [0023-chien-luoc-kiem-thu.md](./0023-chien-luoc-kiem-thu.md)

## Ghi chú triển khai

Bổ sung từ [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Dùng **scoped Personal Access Token** cho `SUPABASE_ACCESS_TOKEN` trong CI thay vì classic token. Lưu ý `SUPABASE_DB_PASSWORD` không bị giới hạn bởi scope của PAT nên phải tách riêng GitHub Environments `staging` và `production` (prod bắt buộc duyệt tay) ([SEC-09](../reviews/2026-12-30-supabase-security-review.md#sec-09)).
