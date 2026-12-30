# 0014. Stack công nghệ frontend

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Frontend cần chạy mượt như app di động trên Android/iOS, hỗ trợ form nhập liệu nhanh, validate thống nhất giữa form và mutation queue, cache dữ liệu xuống IndexedDB, đảm bảo accessibility và sẵn sàng đa ngôn ngữ (tiếng Việt mặc định, thêm tiếng Anh sau).

## Quyết định

Chốt bộ công nghệ frontend:

- **Ngôn ngữ:** TypeScript ở chế độ `strict`.
- **Framework và build:** React + Vite.
- **Styling và UI:** Tailwind CSS + `shadcn/ui` (nền Radix UI, hỗ trợ sẵn accessibility).
- **Routing và dữ liệu:** TanStack Router + TanStack Query (kết hợp persist cache xuống IndexedDB).
- **Form và validation:** React Hook Form + Zod; dùng chung schema Zod để kiểm tra dữ liệu ở nhiều lớp.
- **Đa ngôn ngữ (i18n):** `i18next`, tiếng Việt là ngôn ngữ mặc định. Mọi chuỗi hiển thị trong giao diện đều đi qua i18n để mở rộng tiếng Anh sau v1.0.

## Các phương án đã cân nhắc

### Phương án A: React + Vite + TanStack + shadcn/ui + RHF/Zod + i18next (được chọn)
- **Ưu điểm:** hệ sinh thái trưởng thành, build tĩnh thuần SPA/PWA nhẹ, không cần server SSR, type-safe tốt giữa router/query/form/schema, accessibility tốt từ Radix.
- **Nhược điểm:** nhiều thư viện ghép nối nên cần kỷ luật cấu trúc ngay từ M0.

### Phương án B: Next.js / SSR meta-framework
- **Ưu điểm:** tích hợp sẵn routing, tối ưu SEO và server components.
- **Nhược điểm:** app nằm sau màn hình đăng nhập, không cần SEO và không cần server rendering; hosting tĩnh trên Cloudflare Pages đơn giản và rẻ hơn.

### Phương án C: Framework UI ít phổ biến hơn hoặc bộ component nặng (MUI/Ant Design)
- **Ưu điểm:** có sẵn nhiều widget phức tạp (data grid...).
- **Nhược điểm:** bundle nặng hơn cho PWA mạng yếu và khó tùy biến thẩm mỹ gọn nhẹ trên màn hình điện thoại; `shadcn/ui` cho phép giữ mã component trong repo và chỉ lấy phần cần dùng.

## Hệ quả

- **Tích cực:** bundle tĩnh gọn, toàn bộ form và dữ liệu RPC đều qua TypeScript strict + Zod, dễ bảo trì khi bổ sung tiếng Anh sau này.
- **Tiêu cực:** mọi chuỗi mới đều phải thêm vào file dịch ngay từ đầu thay vì gõ cứng trong JSX.
- **Rủi ro:** kết hợp sai cấu hình Vite/TanStack Router với service worker có thể làm hỏng reload route sâu; cần cấu hình SPA fallback trên Cloudflare Pages (xem ADR 0020) và kiểm tra bằng Playwright.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 8)
- Chiến lược mạng yếu: [0011-chien-luoc-mang-yeu.md](./0011-chien-luoc-mang-yeu.md)
- Đóng gói PWA: [0015-dong-goi-pwa-inject-manifest.md](./0015-dong-goi-pwa-inject-manifest.md)
- Hosting Cloudflare Pages: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
- Bổ sung bởi: [ADR 0040](./0040-phan-vai-skill-ui-va-nguyen-tac-thiet-ke.md)
