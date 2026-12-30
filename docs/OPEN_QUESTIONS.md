# Câu hỏi mở và quyết định chờ chốt

Tài liệu này gom: (1) các câu hỏi sản phẩm còn mở ở mục 11 của [PRODUCT_SPEC.md](./PRODUCT_SPEC.md), (2) mọi ADR đang ở trạng thái `Proposed`, và (3) các chi tiết kỹ thuật chưa được đặc tả rõ khi đi vào M1–M4.

## 1. Câu hỏi sản phẩm (từ mục 11 đặc tả)

| Vấn đề | Các phương án | Chặn mốc / công việc nào |
|---|---|---|
| **Tên sản phẩm và domain** (xem [ADR 0025](./adr/0025-yeu-cau-domain-rieng.md)) | 1. Giữ tên tạm "Kho Nhà" và mua domain tương ứng.<br>2. Chọn tên mới và kiểm tra domain còn trống.<br>3. Dùng ưu đãi `.me` năm đầu của GitHub Student Pack (cần kiểm tra giá gia hạn từ năm thứ hai) hoặc mua trực tiếp đuôi có giá gia hạn ổn định. | Chặn xác minh DNS trên Resend (gửi OTP thật), cấu hình Google OAuth redirect, và **bắt buộc chốt trước khi đưa người nhà cài PWA** (M5). |
| **Món riêng tư chỉ một người thấy** (ví dụ khi ở ghép) | 1. Giữ nguyên v1.0: mọi thành viên trong nhà thấy mọi món.<br>2. Thêm cột phạm vi/chủ sở hữu riêng (tác động trực tiếp đến RLS, `item_persons`, snapshot, danh sách mua và thống kê). | Tác động schema M2 và chính sách RLS/pgTAP nếu quyết định đưa vào v1.0. |

## 2. Các ADR đang ở trạng thái `Proposed`

| ADR | Quyết định đề xuất | Phương án thay thế | Chặn mốc nào |
|---|---|---|---|
| [0026](./adr/0026-trinh-quan-ly-goi.md) | `pnpm` + `pnpm-lock.yaml` | `npm`, `bun` | M0 (khởi tạo repo, CI, Cloudflare Pages) |
| [0027](./adr/0027-cau-truc-thu-muc-mot-app.md) | Single app (`src/` + `supabase/`) | Monorepo (workspaces + Turborepo) | M0 (cấu trúc dự án và build pipeline) |
| [0028](./adr/0028-cong-cu-lint-va-format.md) | ESLint (flat config) + Prettier | Biome, Oxlint + Prettier | M0 (script CI kiểm tra PR) |
| [0029](./adr/0029-phien-ban-node-js.md) | Ghim một bản Node.js Active LTS bằng `.nvmrc` + `engines` | Dùng bản Current mới nhất, hoặc không ghim | M0 (đồng bộ máy dev, CI, Cloudflare Pages) |

## 3. Chi tiết kỹ thuật cần chốt khi triển khai

Đây là các điểm hở nhỏ phát hiện khi đối chiếu `PRODUCT_SPEC.md` để lập ADR. Không phải câu hỏi mở về định hướng sản phẩm nhưng cần chốt trước khi viết migration của từng mốc:

- **Khóa chống trùng `notification_log` (M4):** đặc tả ghi "mỗi lô chỉ nhắc một lần cho mỗi mốc" nhưng bảng có cột `sent_on`. Cần chốt unique là `(household_id, user_id, kind, ref_id)` (mỗi mốc nhắc đúng 1 lần) hay kèm `sent_on` (cho phép nhắc lại mỗi ngày).
- **Quyền `admin` với lời mời và thành viên (M1):** xác nhận `admin` chỉ tạo được lời mời cho vai trò `member` hoặc `viewer` (không tạo lời mời `admin`/`owner`), và xác nhận `admin` có được xóa `admin` khác khỏi nhà hay chỉ `owner` làm được.
- **Nơi cưỡng chế rate limit lời mời (M1):** chọn đặt ở Edge Function, bảng đếm trong Postgres hay rule của Cloudflare.
- **Bảo vệ `items.quantity` và `version` (M2):** thu hồi quyền `UPDATE` cột trực tiếp hay chặn toàn bộ direct `UPDATE` trên `items` và chỉ cho đi qua RPC.
- **Ràng buộc `barcode` trên món đã lưu trữ (M2):** cân nhắc đổi thành `UNIQUE (household_id, barcode) WHERE barcode IS NOT NULL AND archived_at IS NULL` để không xung đột khi lưu trữ món cũ rồi thêm lại.
- **Cập nhật `effective_expiry` khi đổi `items.pao_days` (M2):** xác nhận có tính lại cho các lô đang mở hay chỉ áp dụng cho lần mở mới.
- **Quy tắc danh sách mua tự động (M2/M3):** xử lý khi `min_quantity` có nhưng `restock_to` để `NULL` (hoặc `<= min_quantity`); khi kho đủ lại thì chỉ tự gỡ mục `source = 'auto'` hay cả `manual`.
- **Liên kết `purchases` trong chế độ đi chợ (M3):** cách gom nhiều lần gọi `stock_purchase` vào một `purchase_id` và xử lý khi `total_paid` lệch với tổng `unit_price * quantity`.
- **Nội dung `get_household_snapshot` (M2):** xác nhận có lọc `archived_at IS NULL`, lọc `stock_lots.quantity > 0` và không đưa lịch sử `stock_movements` vào snapshot.
- **Chuyển đổi tiền tệ ngoài VND (M3/M4):** quy ước ánh xạ số chữ số thập phân (exponent) cho `households.currency` khi format `BIGINT` minor unit.
- **Cơ chế xóa tài khoản và xóa nhà (M5):** thời gian giữ `households.deleted_at` và cách xóa/ẩn danh dữ liệu cá nhân trong `profiles`/`stock_movements` khi xóa `auth.users`.
- **Phạm vi unique của `client_op_id` ([SEC-01](./reviews/2026-12-30-supabase-security-review.md#sec-01), M2):** đổi ngoại lệ trong [ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md) từ `UNIQUE (client_op_id)` toàn cục sang `UNIQUE (household_id, client_op_id)` để tránh nguy cơ dò/rò rỉ chéo nhà. Nếu chốt đổi, cần ADR mới thay thế phần ngoại lệ này (hoặc ghi nhận chính thức).
- **Phạm vi sao lưu `auth.users` và ảnh Storage ([SEC-06](./reviews/2026-12-30-supabase-security-review.md#sec-06), M5):** vì `supabase db dump` mặc định bỏ qua `auth`/`storage` và không chứa file ảnh nhị phân, cần chốt có sao lưu thêm dữ liệu `auth` (cần mã hóa chặt) và đồng bộ bucket ảnh sang R2 hay chấp nhận rủi ro mất ảnh ở v1.0.
- **Ràng buộc unique mở của `shopping_list_items` ([SEC-11](./reviews/2026-12-30-supabase-security-review.md#sec-11), M3):** cân nhắc đổi `UNIQUE (item_id) WHERE status = 'open'` sang `UNIQUE (household_id, item_id) WHERE status = 'open'` để bỏ ngoại lệ index trong [ADR 0004](./adr/0004-mo-hinh-da-nha-va-phan-quyen-rls.md).
- **Cắt giảm chi tiết v1.0 ([SIMP-01](./reviews/2026-12-30-supabase-security-review.md#simp-01), M0–M5):** chốt bỏ hoặc hoãn `profiles.avatar_path` (chưa có UI tải avatar), chốt duy nhất **Cloudflare R2** làm đích backup dài hạn (thay vì "R2 hoặc artifacts" ở [ADR 0022](./adr/0022-sao-luu-database-hang-dem.md)), và giữ `households.currency` mặc định `'VND'` nhưng hoãn formatter đa tiền tệ.
