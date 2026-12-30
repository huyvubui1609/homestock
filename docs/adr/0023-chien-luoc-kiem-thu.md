# 0023. Chiến lược kiểm thử đa tầng (Vitest, Playwright, pgTAP)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Hai vùng rủi ro cao nhất của Kho Nhà là: (1) rò rỉ dữ liệu hoặc sai quyền giữa các nhà/vai trò trong database đa người dùng, và (2) lỗi giao diện/PWA/WebKit trên điện thoại (nhất là iOS Safari/PWA) cùng logic lô, hạn dùng và hàng đợi mạng yếu.

## Quyết định

Áp dụng 3 lớp kiểm thử chạy tự động trên CI cho mọi PR:

1. **Unit & component tests (`Vitest` + `Testing Library`):** kiểm thử logic tính toán phía client (hạn hiệu lực, validate Zod, hàng đợi mutation, component UI).
2. **End-to-end tests (`Playwright`):** chạy trên cả **Chromium** và **WebKit** ở kích thước màn hình điện thoại để kiểm tra các luồng người dùng chính và bắt lỗi khác biệt của Safari/iOS WebKit.
3. **Database & RLS tests (`pgTAP`):** chạy trên Supabase local. Bắt buộc có test cho **từng cặp (vai trò × bảng × thao tác)** (bao gồm truy cập chéo nhà, 4 vai trò `owner`/`admin`/`member`/`viewer`, và các hàm kho `stock_*`). Đây là lớp chặn bảo mật chính khi mở app cho nhiều gia đình.

Ngoài kiểm thử tự động, mốc M5 bắt buộc test thực tế trên iPhone và Android thật (đặc biệt luồng cài Home Screen, Google OAuth, web push và quét mã vạch).

## Các phương án đã cân nhắc

### Phương án A: Vitest + Testing Library + Playwright (Chromium & WebKit) + pgTAP (được chọn)
- **Ưu điểm:** đúng công cụ chuẩn của hệ sinh thái Vite/Supabase; kiểm tra trực tiếp RLS/SQL ở tầng database; WebKit trong Playwright phát hiện sớm lỗi iOS.
- **Nhược điểm:** thời gian chạy CI dài hơn vì phải dựng Supabase local và cài browser Chromium/WebKit.

### Phương án B: Chỉ test ở tầng UI / E2E trên Chromium
- **Ưu điểm:** cấu hình đơn giản, CI chạy nhanh hơn.
- **Nhược điểm:** không bao phủ hết ma trận (vai trò × bảng × thao tác) trước PostgREST trực tiếp và bỏ lọt lỗi đặc thù của WebKit/iOS.

### Phương án C: Test thủ công trên staging trước khi phát hành
- **Ưu điểm:** không mất công viết test.
- **Nhược điểm:** không lặp lại được khi sửa RLS hoặc hàm kho ở các mốc sau, dễ sót lỗi chéo nhà khi mở rộng.

## Hệ quả

- **Tích cực:** tăng độ tin cậy khi sửa schema, RLS và hàm PL/pgSQL; giảm lỗi vỡ layout hoặc API không tương thích trên iOS.
- **Tiêu cực:** cần duy trì bộ fixture và seed test cho cả Supabase local lẫn Playwright.
- **Rủi ro:** Playwright WebKit trên Linux CI không hoàn toàn giống PWA standalone trên iOS thật (push, Google OAuth, camera). Cách giảm thiểu: giữ bước test tay trên máy thật ở M1, M2 và M5.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, 8, 9, 10)
- Multi-tenancy và RLS: [0004-mo-hinh-da-nha-va-phan-quyen-rls.md](./0004-mo-hinh-da-nha-va-phan-quyen-rls.md)
- Đột biến kho qua hàm Postgres: [0010-thay-doi-kho-qua-ham-postgres.md](./0010-thay-doi-kho-qua-ham-postgres.md)
- Quy trình CI/CD: [0021-moi-truong-va-quy-trinh-cicd.md](./0021-moi-truong-va-quy-trinh-cicd.md)
