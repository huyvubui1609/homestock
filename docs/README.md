# Tài liệu dự án Kho Nhà

Thư mục `docs/` chứa đặc tả sản phẩm, kiến trúc tổng quan, bảng thuật ngữ, câu hỏi mở và các quyết định kiến trúc (ADR).

## Danh mục tài liệu

- [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) — Đặc tả sản phẩm v0.2 (nguồn gốc của phạm vi, schema, hạ tầng và lộ trình M0–M5).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Tổng quan kiến trúc một trang: thành phần, sơ đồ, luồng dữ liệu chính và ranh giới tin cậy.
- [GLOSSARY.md](./GLOSSARY.md) — Bảng thuật ngữ miền nghiệp vụ ánh xạ tiếng Việt sang định danh tiếng Anh trong code và DB.
- [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) — Câu hỏi mở về sản phẩm, danh sách ADR đang đề xuất (`Proposed`) và chi tiết kỹ thuật cần chốt theo mốc.
- [reviews/2026-12-30-supabase-security-review.md](./reviews/2026-12-30-supabase-security-review.md) — Review thiết kế database, RLS, bảo mật Supabase và độ gọn v1.0.
- [adr/README.md](./adr/README.md) — Mục lục toàn bộ Architecture Decision Records (ADR) và hướng dẫn thêm ADR mới.

## Thứ tự đọc cho người mới

1. Đọc [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) để nắm phạm vi, khái niệm và lộ trình M0–M5.
2. Đọc [GLOSSARY.md](./GLOSSARY.md) để dùng đúng thuật ngữ và tên định danh tiếng Anh.
3. Đọc [ARCHITECTURE.md](./ARCHITECTURE.md) để hiểu toàn cảnh hệ thống và các ranh giới tin cậy.
4. Tra cứu [adr/README.md](./adr/README.md) khi cần biết lý do đằng sau một quyết định cụ thể (schema, RLS, kho, mạng yếu, auth, deploy).
5. Xem [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) để biết các quyết định còn mở trước khi bắt đầu mốc hiện tại.
