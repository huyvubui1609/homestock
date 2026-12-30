# 0016. Quét mã vạch bằng polyfill `barcode-detector`

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-30

## Bối cảnh

Chức năng thêm/nhập hàng cần quét mã vạch nhanh bằng camera điện thoại: nếu mã đã có trong nhà thì mở đúng món đó để nhập thêm. Trình duyệt Chrome trên Android hỗ trợ sẵn chuẩn `BarcodeDetector` API, nhưng Safari/WebKit trên iOS chưa hỗ trợ gốc API này.

## Quyết định

Sử dụng polyfill `barcode-detector`:
- Trên trình duyệt có sẵn `BarcodeDetector` (Android Chrome): dùng API gốc của hệ thống, không tải thêm WASM.
- Trên trình duyệt chưa hỗ trợ (iOS Safari/PWA): fallback sang ZXing WebAssembly.

Cần lưu ý chính sách CSP trong `_headers` cho phép WebAssembly nếu trình duyệt yêu cầu khi tải ZXing WASM, và test thật luồng camera trên iPhone/Android ở mốc M5.

## Các phương án đã cân nhắc

### Phương án A: Polyfill `barcode-detector` (được chọn)
- **Ưu điểm:** bám chuẩn Web API `BarcodeDetector`; trên Android gần như không tốn bundle thêm; trên iOS vẫn quét được nhờ ZXing WASM.
- **Nhược điểm:** lần đầu quét trên iOS phải tải file `.wasm` (cần tính đến cache/mạng yếu và CSP).

### Phương án B: Thư viện thuần JS quét trên mọi trình duyệt (không tận dụng native API)
- **Ưu điểm:** hành vi giống hệt nhau trên mọi máy.
- **Nhược điểm:** tốn CPU/pin hơn và bỏ qua tăng tốc phần cứng sẵn có trên Android Chrome.

### Phương án C: Không hỗ trợ quét mã vạch trên iOS
- **Ưu điểm:** đơn giản hơn, không cần WASM.
- **Nhược điểm:** hỏng trải nghiệm cốt lõi cho người nhà dùng iPhone.

## Hệ quả

- **Tích cực:** một API duy nhất trong code ứng dụng, chạy được cả Android lẫn iOS.
- **Tiêu cực:** cần đảm bảo asset ZXing WASM được phục vụ cùng origin (hoặc được CSP cho phép) và xử lý trạng thái không có quyền camera/mạng yếu.
- **Rủi ro:** file `.wasm` có thể bị chặn bởi CSP quá chặt (ví dụ thiếu `'wasm-unsafe-eval'` nếu runtime yêu cầu) hoặc không tải được khi mất sóng lần đầu. Cách giảm thiểu: kiểm tra CSP và thử nghiệm thật trên iPhone ở M2/M5.

## Liên quan

- Đặc tả sản phẩm: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (mục 5, 8)
- Hosting và CSP `_headers`: [0020-hosting-cloudflare-pages.md](./0020-hosting-cloudflare-pages.md)
