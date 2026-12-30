# 0002. Xây dựng ứng dụng dưới dạng PWA thay vì app native

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Người dùng trong gia đình dùng lẫn Android, iOS và máy tính. Nhóm phát triển không có tài khoản Apple Developer để phân phối app iOS native qua App Store.

## Quyết định

Xây dựng Kho Nhà dưới dạng Progressive Web App (PWA) chạy trên trình duyệt Android, iOS và máy tính, cài vào màn hình chính từ một codebase web duy nhất.

Các giới hạn trên iOS được chấp nhận và xử lý trong luồng UX:
- Web push trên iOS chỉ hoạt động ở PWA đã cài vào Home Screen trên iOS 16.4 trở lên, nên chỉ xin quyền thông báo sau bước cài app.
- PWA đã cài trên iOS có vùng lưu trữ tách riêng với Safari, nên luồng đăng nhập ưu tiên mã OTP 6 số thay vì magic link (xem ADR 0012).
- iOS không có nút cài tự động, cần hiển thị hướng dẫn trực quan (Chia sẻ → Thêm vào MH chính).

## Các phương án đã cân nhắc

### Phương án A: PWA (được chọn)
- **Ưu điểm:** một codebase cho Android, iOS, desktop; không cần Mac hay phí Apple Developer; cập nhật tức thì không qua duyệt store; triển khai tĩnh đơn giản.
- **Nhược điểm:** bị giới hạn nền tảng trên iOS (push yêu cầu iOS 16.4+ và đã cài, storage tách với Safari, không quét mã bằng API gốc của Chrome).

### Phương án B: App native (Swift/Kotlin)
- **Ưu điểm:** truy cập đầy đủ camera, push, lưu trữ nền và trải nghiệm hệ điều hành.
- **Nhược điểm:** cần hai codebase, máy Mac để build iOS và tài khoản Apple Developer; vượt quá nguồn lực hiện tại.

### Phương án C: Cross-platform wrapper (Capacitor / React Native)
- **Ưu điểm:** tái sử dụng code web/JS, vẫn gói được lên App Store và Play Store.
- **Nhược điểm:** vẫn cần Mac và tài khoản Apple Developer để phát hành lên iOS; tăng độ phức tạp build/release không cần thiết cho phạm vi v1.0.

## Hệ quả

- **Tích cực:** giao diện tĩnh triển khai trên CDN miễn phí, onboarding bằng một đường link và không phải duy trì bản app trên hai store.
- **Tiêu cực:** trải nghiệm cài app và cấp quyền thông báo trên iOS nhiều bước hơn app native.
- **Rủi ro:** người dùng iOS mở nhầm bằng Safari thay vì icon Home Screen sẽ mất phiên đăng nhập/hàng đợi và không nhận push. Cách giảm thiểu: hướng dẫn cài rõ ở bước onboarding và phát hiện chế độ standalone khi xin quyền push.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 1, 4)
- Xác thực OTP và Google: [0012-xac-thuc-otp-va-google.md](./0012-xac-thuc-otp-va-google.md)
- Đóng gói PWA: [0015-dong-goi-pwa-inject-manifest.md](./0015-dong-goi-pwa-inject-manifest.md)
- Quét mã vạch: [0016-quet-ma-vach-barcode-detector.md](./0016-quet-ma-vach-barcode-detector.md)
- Thông báo web push: [0019-thong-bao-web-push-hang-ngay.md](./0019-thong-bao-web-push-hang-ngay.md)
