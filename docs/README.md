# Tài liệu dự án Kho Nhà

Thư mục `docs/` chứa đặc tả sản phẩm, kiến trúc tổng quan, bảng thuật ngữ, câu hỏi mở và các quyết định kiến trúc (ADR).

## Danh mục tài liệu

- [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) — Đặc tả sản phẩm v0.3 (nguồn gốc của phạm vi, schema, hạ tầng và lộ trình M0–M5).
- [DECISIONS.md](./DECISIONS.md) — Nhật ký tổng hợp toàn bộ quyết định sản phẩm, kỹ thuật và cách làm việc đã chốt.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Tổng quan kiến trúc một trang: thành phần, sơ đồ, luồng dữ liệu chính và ranh giới tin cậy.
- [GLOSSARY.md](./GLOSSARY.md) — Bảng thuật ngữ miền nghiệp vụ ánh xạ tiếng Việt sang định danh tiếng Anh trong code và DB.
- [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) — Bảng đối chiếu các mục đã chốt, việc người dùng cần tự làm và kiểm chứng theo mốc.
- [reviews/2026-12-30-supabase-security-review.md](./reviews/2026-12-30-supabase-security-review.md) — Review thiết kế database, RLS, bảo mật Supabase và độ gọn v1.0.
- [adr/README.md](./adr/README.md) — Mục lục toàn bộ Architecture Decision Records (ADR) và hướng dẫn thêm ADR mới.

## Thứ tự đọc cho người mới

1. Đọc [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) để nắm phạm vi, khái niệm và lộ trình M0–M5.
2. Đọc [DECISIONS.md](./DECISIONS.md) để xem nhanh toàn bộ quyết định đã chốt.
3. Đọc [GLOSSARY.md](./GLOSSARY.md) để dùng đúng thuật ngữ và tên định danh tiếng Anh.
4. Đọc [ARCHITECTURE.md](./ARCHITECTURE.md) để hiểu toàn cảnh hệ thống và các ranh giới tin cậy.
5. Tra cứu [adr/README.md](./adr/README.md) khi cần biết lý do đằng sau một quyết định cụ thể (schema, RLS, kho, mạng yếu, auth, deploy).
6. Xem [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) để biết việc người dùng cần tự làm và các điểm cần kiểm chứng theo mốc.
