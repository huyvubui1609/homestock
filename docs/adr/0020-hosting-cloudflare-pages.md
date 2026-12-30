# 0020. Host frontend trên Cloudflare Pages thay vì GitHub Pages

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Frontend của Kho Nhà là ứng dụng web tĩnh (SPA/PWA). Cần nơi hosting miễn phí, hỗ trợ routing sâu (như `/items/123` và `/join/<token>`), chỉnh được HTTP security/cache headers, có bản preview cho mỗi PR và không bị điều khoản chặn khi mở rộng cho nhiều gia đình hoặc thương mại hóa sau này.

## Quyết định

Lưu mã nguồn trong **GitHub repo private** (Student Pack có GitHub Pro), chạy CI trên **GitHub Actions**, và deploy frontend lên **Cloudflare Pages** kết nối trực tiếp với repo.

Cấu hình security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`) và cache headers trong file `_headers` của Cloudflare Pages.

| Tiêu chí | GitHub Pages | Cloudflare Pages |
|---|---|---|
| Giá | Miễn phí | Miễn phí |
| Route kiểu `/items/123` khi tải lại trang | Phải dùng mẹo `404.html` hoặc hash router | Hỗ trợ sẵn |
| Header bảo mật và cache | Không chỉnh được | File `_headers` |
| Bản preview cho mỗi PR | Không | Có |
| Băng thông | Giới hạn mềm 100 GB/tháng | Không giới hạn với file tĩnh |
| Điều khoản | Không cho chạy SaaS thương mại ([GitHub docs](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | Không có hạn chế này |

## Các phương án đã cân nhắc

### Phương án A: Cloudflare Pages (được chọn)
- **Ưu điểm:** đáp ứng toàn bộ yêu cầu SPA fallback, `_headers`, preview URL theo PR, băng thông tĩnh không giới hạn và không bị ràng buộc điều khoản SaaS; quản lý DNS chung với domain nếu chuyển DNS sang Cloudflare.
- **Nhược điểm:** thêm một tài khoản/nền tảng ngoài GitHub để kết nối deploy.

### Phương án B: GitHub Pages
- **Ưu điểm:** nằm ngay trên GitHub, không cần cấu hình dịch vụ mới.
- **Nhược điểm:** không đặt được security headers (không có CSP/`Referrer-Policy` bảo vệ token mời), không hỗ trợ native SPA routing, không có PR preview, giới hạn mềm 100 GB/tháng và điều khoản không cho phép chạy SaaS thương mại.

## Hệ quả

- **Tích cực:** có preview link cho mỗi PR để test nhanh trên điện thoại; bảo vệ tốt hơn nhờ CSP và `Referrer-Policy` qua `_headers`.
- **Tiêu cực:** cần cấu hình đồng bộ domain, DNS và biến môi trường (`VITE_SUPABASE_URL`, anon key, Sentry DSN) giữa staging và production.
- **Rủi ro:** cấu hình CSP quá chặt có thể chặn Supabase API/Realtime/Storage, Sentry hoặc ZXing WASM (xem ADR 0016). Cần test bản preview kỹ trước khi release.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 7, 9)
- Lời mời (bảo vệ `Referer`): [0013-co-che-loi-moi-bang-hash-token.md](./0013-co-che-loi-moi-bang-hash-token.md)
- Quét mã vạch (WASM và CSP): [0016-quet-ma-vach-barcode-detector.md](./0016-quet-ma-vach-barcode-detector.md)
- Yêu cầu domain riêng: [0025-yeu-cau-domain-rieng.md](./0025-yeu-cau-domain-rieng.md)
