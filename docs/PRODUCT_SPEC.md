# Đặc tả sản phẩm: App quản lý đồ dùng gia đình

Trạng thái: bản nháp v0.3 (đã chốt toàn bộ quyết định sản phẩm và kỹ thuật; xem [DECISIONS.md](./DECISIONS.md)). Tên sản phẩm chính thức là **Kho Nhà** ([ADR 0030](./adr/0030-product-name-and-domain.md)).

Xem thêm: [Mục lục ADR](./adr/README.md) và [Tổng quan kiến trúc](./ARCHITECTURE.md).

## 1. Phạm vi đã chốt

| Quyết định | Lựa chọn |
|---|---|
| Đối tượng | Nhà mình dùng trước, kiến trúc sẵn sàng cho nhiều gia đình khác đăng ký |
| Phát hành | Làm đủ bản v1.0 hoàn chỉnh rồi mới đưa người nhà dùng, không ra MVP |
| Đếm số lượng | Theo bao bì, số nguyên (còn 2 chai, 3 gói) |
| Hạn sử dụng | Có ngay trong v1.0, gồm cả hạn sau khi mở nắp |
| Mạng | Không cần offline hoàn toàn. Bắt buộc: mở app được khi mạng yếu, xem dữ liệu đã cache, thao tác được xếp hàng và tự gửi lại |
| Nền tảng | PWA, chạy trên trình duyệt Android, iOS và máy tính |

## 2. Khái niệm

- **Nhà (household):** đơn vị chia sẻ dữ liệu. Một tài khoản có thể thuộc nhiều nhà, ví dụ nhà mình và nhà ông bà.
- **Thành viên (member):** tài khoản đăng nhập thuộc một nhà, có một vai trò.
- **Người dùng đồ (person):** người mà món đồ dành cho. Có thể gắn với một thành viên hoặc không (em bé, ông bà không dùng app, thú cưng).
- **Món (item):** thứ mà nhà theo dõi, ví dụ "Dầu gội của Ba". Hãng và dung tích mặc định nằm ở món, nhưng từng lần mua có thể khác hãng mà không phải tạo món mới.
- **Lô (lot):** một nhóm bao bì cùng hạn sử dụng và cùng trạng thái mở. Số lượng của món bằng tổng số lượng các lô.
- **Biến động kho (movement):** mỗi lần nhập, dùng, mở, bỏ, kiểm kê đều ghi một dòng. Đây là lịch sử và là nguồn cho thống kê.

Món được phân loại theo 3 chiều độc lập: **danh mục** (loại gì), **vị trí** (để ở đâu), **người dùng** (cho ai, có thể nhiều người hoặc để trống nghĩa là cả nhà).

## 3. Vai trò và phân quyền

| Hành động | Owner | Admin | Member | Viewer |
|---|:-:|:-:|:-:|:-:|
| Xem kho, lịch sử, thống kê | ✓ | ✓ | ✓ | ✓ |
| Thêm, sửa, lưu trữ món; nhập, dùng, mở, bỏ hàng | ✓ | ✓ | ✓ | |
| Thêm, đánh dấu danh sách mua | ✓ | ✓ | ✓ | |
| Quản lý danh mục, vị trí, người dùng đồ, cửa hàng | ✓ | ✓ | | |
| Tạo, thu hồi lời mời; đổi vai trò, xóa thành viên (trừ owner) | ✓ | ✓ | | |
| Đổi tên nhà, múi giờ | ✓ | ✓ | | |
| Chuyển quyền owner, xóa nhà | ✓ | | | |

Quy tắc:
- Mỗi nhà có đúng một owner. Owner muốn rời nhà phải chuyển quyền trước, hoặc xóa nhà.
- Admin không đổi được vai trò của owner hay admin khác, chỉ owner làm được.
- Ai cũng tự rời nhà được (trừ owner như trên).
- Xóa tài khoản: nếu đang là owner của nhà có người khác thì phải chuyển quyền trước; nhà chỉ có mình thì xóa luôn nhà.

## 4. Onboarding

### Đăng nhập
- **Email + mã OTP 6 số** là cách chính. Không dùng magic link: trên iOS, app đã cài vào Home Screen có vùng lưu trữ riêng với Safari, nên bấm link trong email sẽ đăng nhập vào Safari chứ không vào app.
- **Google** là lựa chọn phụ. Cần thử kỹ luồng chuyển hướng trên PWA iOS đã cài.
- Không có Sign in with Apple vì cần tài khoản Apple Developer.
- Email gửi qua SMTP riêng (Resend). Email mặc định của Supabase chỉ gửi được 2 email/giờ và chỉ tới thành viên team dự án ([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)).

### Lần đầu vào app
1. Nhập tên hiển thị.
2. Chọn **Tạo nhà mới** hoặc **Tham gia bằng lời mời**.
3. Tạo nhà mới là một wizard 5 bước, bước nào cũng bỏ qua được:
   1. Tên nhà. Múi giờ lấy tự động (tiền tệ cố định VND ở v1.0, xem [ADR 0038](./adr/0038-v1-scope-cuts.md)).
   2. Nhà bạn có gì: tick các nhóm (có em bé, thú cưng, có trang điểm...). Hệ thống sao chép bộ danh mục mẫu phù hợp vào nhà.
   3. Vị trí: tick từ mẫu (Bếp, Phòng tắm chính, Phòng tắm phụ, Phòng ngủ, Khu giặt, Tủ thuốc...) và thêm tùy ý.
   4. Người dùng đồ: Ba, Mẹ, Bé... chọn loại người lớn, trẻ em, em bé, thú cưng.
   5. Thêm nhanh: checklist các món phổ biến theo nhóm đã chọn, nhập số lượng ngay. Mục tiêu là nhà mới có khoảng 30 món trong 3 phút.
4. Mời thành viên: tạo link hoặc mã QR, chọn vai trò.
5. Hướng dẫn cài app vào Home Screen. Android có nút cài; iOS hiển thị hướng dẫn bằng hình (Chia sẻ → Thêm vào MH chính).
6. Xin quyền thông báo. Trên iOS chỉ hỏi sau khi app đã được cài, vì iOS chỉ cho web push ở PWA đã cài (iOS 16.4 trở lên).

### Lời mời
- Link dạng `https://<domain>/join/<token>`, token ngẫu nhiên 32 byte. Database chỉ lưu hash SHA-256 của token.
- Có vai trò, hạn dùng (mặc định 7 ngày), số lượt dùng tối đa, thu hồi được.
- Người chưa có tài khoản mở link sẽ đăng nhập trước rồi tự vào nhà.
- Giới hạn số lần thử token sai để chống dò.

## 5. Chức năng v1.0

### Trang chủ "Cần chú ý"
- Đã hết hạn, sắp hết hạn (mặc định trong 7 ngày, chỉnh được), đã mở quá hạn dùng.
- Sắp hết hàng (số lượng ≤ ngưỡng tối thiểu) và đã hết.
- Truy cập nhanh: quét mã, thêm món, danh sách mua.

### Kho
- Danh sách món, nhóm theo danh mục, vị trí hoặc người dùng. Tìm kiếm không dấu ("dau goi" tìm được "Dầu gội").
- Lọc theo danh mục, vị trí, người, trạng thái (sắp hết, sắp hết hạn, đang mở).
- Mỗi dòng có nút **−** (dùng hết 1) và **+** (nhập thêm 1). Sau mỗi thao tác hiện snackbar "Hoàn tác" trong 5 giây.
- Nút − lấy lô theo thứ tự: lô đang mở trước, sau đó lô có hạn sớm nhất, cuối cùng là lô mua sớm nhất.

### Chi tiết món
- Thông tin: tên, danh mục, vị trí, người dùng, hãng, dung tích, đơn vị bao bì, ảnh, mã vạch, ghi chú.
- Ngưỡng tối thiểu (khi nào báo sắp hết) và mức mua bù (mua lên bao nhiêu).
- Theo dõi hạn: bật/tắt, số ngày dùng sau khi mở (ví dụ sữa công thức 21 ngày, mascara 90 ngày).
- Danh sách lô: số lượng, hạn, đã mở chưa. Thao tác: **Mở 1 cái**, **Bỏ** (hết hạn, hỏng), **Kiểm kê** (sửa số thực tế).
- Lịch sử biến động và lịch sử giá (giá mỗi bao bì, giá theo đơn vị nếu có dung tích).

### Thêm món
- Quét mã vạch. Nếu mã đã có trong nhà thì mở món đó để nhập thêm.
- Chọn từ mẫu món phổ biến, điền sẵn danh mục, đơn vị, ngưỡng, hạn sau mở.
- Nhập tay.
- Ảnh chụp được nén trên máy thành WebP khoảng 100 KB trước khi tải lên.

### Nhập hàng
- Số lượng, hạn sử dụng (nếu món có theo dõi hạn), giá mỗi bao bì, cửa hàng, ngày mua. Chỉ số lượng là bắt buộc.
- Hãng và dung tích lấy theo món, đổi được cho lần mua này.

### Danh sách mua sắm
- Tự thêm món khi số lượng xuống ≤ ngưỡng, với số cần mua = mức mua bù − số hiện có. Tự gỡ khi kho đủ lại.
- Thêm tay: món có sẵn hoặc dòng chữ tự do.
- **Chế độ đi chợ:** tick một dòng sẽ mở form nhập hàng (số lượng, giá, hạn). Lưu xong là kho được cập nhật. Các dòng tick trong một lần đi chợ gộp thành một hóa đơn, có thể nhập tổng tiền thực trả.
- Cập nhật realtime giữa các máy, để hai người đi chợ không mua trùng.

### Thông báo
- Web push mỗi ngày một lần vào giờ đã chọn (mặc định 8:00 theo múi giờ của nhà): món sắp hết hạn, đã hết hạn, sắp hết hàng.
- Mỗi người tự bật/tắt từng loại cho từng nhà.
- Không gửi trùng: mỗi lô chỉ nhắc một lần cho mỗi mốc.

### Thống kê
- Chi tiêu theo tháng, theo danh mục, theo cửa hàng. Ghi rõ chỉ tính các lần nhập có giá.
- Món dùng nhiều nhất, món bỏ đi nhiều nhất do hết hạn.

### Cài đặt và dữ liệu
- Quản lý nhà: thành viên, lời mời, người dùng đồ, danh mục (cây 2 cấp, sắp xếp được), vị trí, cửa hàng.
- Chuyển giữa các nhà.
- Xuất dữ liệu ra CSV. Xóa nhà, xóa tài khoản.
- Tiếng Việt là ngôn ngữ chính. Mọi chuỗi đi qua i18n để thêm tiếng Anh sau.
- Trang chính sách quyền riêng tư (cần khi mở cho người ngoài).

### Để sau v1.0
- Catalog sản phẩm dùng chung giữa các nhà (quét mã là tự điền tên, ảnh), cần cơ chế kiểm duyệt.
- Dự đoán ngày hết hàng từ lịch sử dùng. Dữ liệu cần cho việc này đã được ghi từ v1.0.
- Offline hoàn toàn, chỉnh sửa không cần mạng nhiều ngày.
- Gói trả phí, nếu có.

## 6. Hành vi khi mạng yếu

| Cơ chế | Cách làm |
|---|---|
| Mở app không cần mạng | Service worker (Workbox) cache sẵn toàn bộ giao diện |
| Xem dữ liệu đã có | Cache của TanStack Query lưu vào IndexedDB, hiển thị ngay rồi làm mới ngầm |
| Prefetch | Khi mở app, một RPC `get_household_snapshot` tải toàn bộ dữ liệu của nhà (món, lô, danh mục, vị trí, người, danh sách mua). Một nhà vài trăm món chỉ khoảng 100–200 KB |
| Thao tác khi mất mạng | Cập nhật giao diện ngay (optimistic), mutation được lưu vào IndexedDB và gửi lần lượt khi có mạng lại |
| Không bị trừ hai lần | Mỗi thao tác có `client_op_id` (UUID sinh trên máy). Server có unique constraint, gửi lại thì trả kết quả cũ |
| Hai người cùng bấm | Thao tác kho gửi dạng "dùng 1", "nhập 2" thay vì "đặt số lượng = 3", nên cả hai đều được tính |
| Sửa thông tin món cùng lúc | Kiểm tra `version`. Nếu lệch thì báo "Có người vừa sửa món này" và tải bản mới |
| Tạo món khi mất mạng | Id là UUID sinh trên máy, nên tạo món rồi nhập hàng cho món đó vẫn xếp hàng được |
| Dùng nhiều hơn số đang có | Do thao tác đến muộn. Server trừ tới 0, ghi chú vào biến động, app báo cho người dùng |
| Trạng thái | Thanh nhỏ "Đang ngoại tuyến · 3 thay đổi chờ gửi" |

## 7. Thiết kế database (PostgreSQL trên Supabase)

Quy ước chung:
- Khóa chính là UUID. Mọi bảng thuộc nhà đều có `household_id` và index bắt đầu bằng cột này (ngoại lệ duy nhất sau [ADR 0032](./adr/0032-household-scoped-unique-constraints.md): `household_invites.token_hash` và `push_subscriptions.endpoint`).
- Tiền lưu `BIGINT` theo đơn vị nhỏ nhất của tiền tệ (VND không có phần lẻ). Không dùng float.
- Dữ liệu người dùng tạo ra thì lưu trữ bằng `archived_at` thay vì xóa, để lịch sử không bị gãy.
- Có `created_at`, `updated_at` và `created_by` ở các bảng chính.

```text
-- Danh tính và nhà
profiles             id (= auth.users.id), display_name, locale, last_household_id   -- bỏ avatar_path ở v1.0 (ADR 0038)
households           id, name, currency CHAR(3) default 'VND', timezone default 'Asia/Ho_Chi_Minh',
                     digest_hour SMALLINT default 8, created_by, deleted_at
household_members    household_id, user_id, role (owner|admin|member|viewer), joined_at
                     PK (household_id, user_id); unique index một owner mỗi nhà
household_invites    id, household_id, role, token_hash UNIQUE, expires_at, max_uses, use_count,
                     created_by, revoked_at
persons              id, household_id, name, kind (adult|child|baby|pet), color,
                     linked_user_id NULL, archived_at

-- Mẫu dùng chung (chỉ đọc với client, seed bằng migration)
category_templates   id, parent_id NULL, key, name_vi, name_en, icon, group_tag, sort_order
location_templates   id, key, name_vi, name_en, icon
item_templates       id, category_template_id, name_vi, name_en, unit_label, default_min,
                     track_expiry, pao_days, group_tag

-- Phân loại của từng nhà (sao chép từ mẫu khi tạo nhà, sửa tự do)
categories           id, household_id, parent_id NULL, template_id NULL, name, icon, sort_order, archived_at
locations            id, household_id, template_id NULL, name, icon, sort_order, archived_at
stores               id, household_id, name, archived_at

-- Kho
items                id, household_id, category_id, location_id NULL, name,
                     brand NULL, size_value NUMERIC NULL, size_unit NULL,   -- 650, 'ml'
                     unit_label,                                            -- 'chai', 'gói'
                     quantity INT >= 0,                                     -- = tổng lô, chỉ RPC được ghi
                     min_quantity INT NULL, restock_to INT NULL,
                     check: restock_to is null or restock_to > min_quantity  -- ADR 0035
                     track_expiry BOOL, pao_days INT NULL,
                     barcode NULL, image_path NULL, note,
                     version INT, archived_at
                     unique (household_id, barcode) where barcode is not null and archived_at is null  -- ADR 0032
item_persons         item_id, person_id, household_id          -- không có dòng = cả nhà
stock_lots           id, household_id, item_id, quantity INT >= 0,
                     expiry_date NULL, opened_at NULL,
                     effective_expiry NULL,                     -- min(hạn in trên bao bì, opened_at + pao_days)
                     brand NULL, size_value NULL, size_unit NULL,  -- khác món thì ghi đè
                     unit_price BIGINT NULL, store_id NULL, purchase_id NULL, purchased_at
                     index (household_id, effective_expiry) where quantity > 0
stock_movements      id, household_id, item_id, lot_id NULL,
                     type (purchase|consume|open|discard|adjust|undo),
                     delta INT, reason NULL, reverts_id NULL,
                     client_op_id UUID, occurred_at, created_by
                     unique (household_id, client_op_id)  -- ADR 0032
                     index (household_id, item_id, occurred_at desc)
purchases            id, household_id, store_id NULL, total_paid BIGINT NULL, purchased_at, created_by

-- Mua sắm
shopping_list_items  id, household_id, item_id NULL, text NULL, quantity INT,
                     source (auto|manual), status (open|bought|dismissed),
                     added_by, resolved_by, resolved_at
                     check: item_id hoặc text phải có
                     unique (household_id, item_id) where status = 'open'  -- ADR 0032

-- Thông báo
push_subscriptions   id, user_id, endpoint UNIQUE, p256dh, auth, user_agent, last_used_at
notification_prefs   user_id, household_id, expiry_soon BOOL, expired BOOL, low_stock BOOL,
                     expiry_days_before INT default 7
                     PK (user_id, household_id)
notification_log     id, household_id, user_id, kind, ref_id, sent_on
                     unique (user_id, kind, ref_id)  -- ADR 0035; sent_on chỉ để ghi nhận
```

### Lý do của các lựa chọn chính

- **Lúc nào cũng có lô**, kể cả món không theo dõi hạn (lô đó có hạn NULL). Logic kho chỉ có một đường. Giao diện ẩn chi tiết lô khi món không theo dõi hạn.
- **"Mở 1 cái"** tách lô: lô 3 chai chưa mở thành lô 2 chai chưa mở và lô 1 chai có `opened_at`, hạn hiệu lực được tính lại.
- **`items.quantity` là số cache** để đọc nhanh. Client không được UPDATE cột này. Mọi thay đổi đi qua các hàm Postgres `stock_purchase`, `stock_consume`, `stock_open`, `stock_discard`, `stock_adjust`, `stock_undo`. Mỗi hàm khóa dòng món (`FOR UPDATE`), sửa lô, ghi biến động, cập nhật số cache và danh sách mua tự động trong cùng một transaction.
- **Giá nằm ở lô**, vì giá thuộc về từng lần mua. Lịch sử giá và thống kê chi tiêu lấy từ đây.
- **Danh mục sao chép từ mẫu** vào từng nhà thay vì dùng chung một bộ. Nhà nào đổi tên hay xóa danh mục cũng không ảnh hưởng nhà khác, và RLS đơn giản hơn. Cột `template_id` giữ lại để sau này thống kê chéo các nhà.
- **Hoàn tác** ghi một biến động ngược (`type = undo`, `reverts_id`) thay vì xóa dòng cũ, nên lịch sử luôn đầy đủ.

### Bảo mật
- Bật Row Level Security cho mọi bảng. Hàm `has_role(household_id, min_role)` là `SECURITY DEFINER`, `search_path` rỗng, dùng trong mọi policy.
- Các hàm kho tự kiểm tra vai trò ở đầu hàm.
- Ảnh nằm trong bucket private, đường dẫn `{household_id}/{item_id}.webp`. Policy của Storage kiểm tra thành viên theo phần đầu đường dẫn.
- Mỗi cặp (vai trò × bảng × thao tác) có test pgTAP. Đây là lớp chặn chính khi mở cho nhiều gia đình.
- Header bảo mật (CSP, `X-Content-Type-Options`, `Referrer-Policy`) đặt trong file `_headers` của Cloudflare Pages.

### Dung lượng và scale
- Một nhà khoảng 300 món và vài nghìn biến động mỗi năm chỉ tốn khoảng 1–2 MB mỗi năm. Gói free 500 MB của Supabase đủ cho nhà mình và vài trăm nhà trong nhiều năm.
- Storage free 1 GB chứa được khoảng 10.000 ảnh 100 KB.
- Khi vượt giới hạn: nâng Supabase Pro (khoảng 25 USD/tháng). Frontend tĩnh nên không cần làm gì thêm. Nếu bảng biến động lên hàng trăm triệu dòng thì partition theo thời gian.

## 8. Công nghệ

| Lớp | Lựa chọn |
|---|---|
| Ngôn ngữ | TypeScript strict |
| UI | React, Vite, Tailwind CSS, shadcn/ui (Radix, có sẵn accessibility) |
| Routing và dữ liệu | TanStack Router, TanStack Query (persist vào IndexedDB) |
| Form | React Hook Form + Zod, dùng chung schema Zod để kiểm tra dữ liệu |
| PWA | `vite-plugin-pwa` chế độ `injectManifest` (cần service worker riêng để nhận push) |
| Quét mã vạch | Polyfill `barcode-detector`: Android dùng API có sẵn của Chrome, iOS dùng ZXing WebAssembly |
| i18n | i18next, tiếng Việt mặc định |
| Backend | Supabase: Postgres, Auth, RLS, Storage, Realtime, Edge Functions, pg_cron |
| Email | Resend qua SMTP (free 100 email/ngày, 3.000/tháng, [Resend docs](https://resend.com/docs/knowledge-base/account-quotas-and-limits)) |
| Lỗi runtime | Sentry gói free |
| Test | Vitest + Testing Library; Playwright chạy Chromium và WebKit ở kích thước điện thoại; pgTAP cho database |
| Migration | Supabase CLI, migration nằm trong repo, type TypeScript sinh từ schema |

## 9. Hạ tầng và deploy

### GitHub Pages hay Cloudflare Pages
GitHub Pages miễn phí và host được PWA này, vì app là web tĩnh còn backend nằm ở Supabase. Tuy vậy Cloudflare Pages hợp hơn:

| | GitHub Pages | Cloudflare Pages |
|---|---|---|
| Giá | Miễn phí | Miễn phí |
| Route kiểu `/items/123` khi tải lại trang | Phải dùng mẹo `404.html` hoặc hash router | Hỗ trợ sẵn |
| Header bảo mật và cache | Không chỉnh được | File `_headers` |
| Bản preview cho mỗi PR | Không | Có |
| Băng thông | Giới hạn mềm 100 GB/tháng | Không giới hạn với file tĩnh |
| Điều khoản | Không cho chạy SaaS thương mại ([GitHub docs](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | Không có hạn chế này |

Đề xuất: code để ở **GitHub repo private** (Student Pack có GitHub Pro), CI chạy trên **GitHub Actions**, frontend deploy lên **Cloudflare Pages** nối với repo.

### Supabase
- 2 project free: `staging` và `production`.
- Project free bị tạm dừng sau 1 tuần không hoạt động ([Supabase pricing](https://supabase.com/pricing)). Production có người nhà dùng hằng ngày nên không bị. Staging bị dừng cũng không sao, cần thì bật lại.
- Gói free **không có backup**. Thêm một GitHub Actions chạy mỗi đêm: dump 3 file (`roles`, `schema`, `data` với `--data-only --use-copy`, kèm dữ liệu schema `auth`), mã hóa bằng `age`, chỉ lưu vào **Cloudflare R2** (giữ 30 bản hằng ngày và 12 bản hằng tháng; bỏ phương án artifact). Không sao lưu file ảnh Storage ở v1.0; thử khôi phục vào Supabase local ở M5 rồi mỗi quý một lần (xem [ADR 0036](./adr/0036-backup-scope.md) thay thế ADR 0022).

### Domain
- GitHub Student Pack cho một domain `.me` miễn phí **năm đầu** qua Namecheap. Từ năm thứ hai trả giá thường, nên xem giá gia hạn trước khi chọn.
- Cần domain riêng vì hai lý do. Resend chỉ gửi email đăng nhập từ domain đã xác minh. PWA gắn với domain: đổi domain sau khi người nhà đã cài thì ai cũng phải cài lại, đăng nhập lại, bật lại thông báo, và mất các thao tác đang chờ gửi.
- Vì vậy cần **chốt domain trước khi đưa người nhà dùng**. Có thể chuyển DNS của domain sang Cloudflare (miễn phí) để quản lý chung một chỗ. Đã chốt mua `khonha.app` qua Cloudflare Registrar (dự phòng `khonha.me` nếu giá gia hạn năm 2 ổn); xem [ADR 0030](./adr/0030-product-name-and-domain.md).

### Quy trình CI/CD
1. PR: lint, typecheck, Vitest, pgTAP trên Supabase local, Playwright, bản preview trên Cloudflare.
2. Merge vào `main`: chạy migration lên staging, deploy staging.
3. Tạo tag release: chạy migration lên production (cần duyệt tay), deploy production.

## 10. Kế hoạch xây dựng

Các mốc dưới đây là thứ tự làm. Người nhà chỉ dùng sau mốc cuối.

| Mốc | Nội dung |
|---|---|
| M0 Nền móng | Repo, CI, Supabase local, khung migration và test RLS, design system, PWA shell, deploy staging |
| M1 Tài khoản và nhà | Đăng nhập OTP và Google, wizard tạo nhà, lời mời, vai trò, người dùng đồ, danh mục, vị trí |
| M2 Kho | Món, lô, hạn dùng, các hàm kho, hoàn tác, quét mã vạch, ảnh, hàng đợi khi mạng yếu |
| M3 Mua sắm | Danh sách tự động và thủ công, chế độ đi chợ, giá, cửa hàng, hóa đơn, realtime |
| M4 Nhắc nhở và thống kê | Trang Cần chú ý, web push hằng ngày, thống kê chi tiêu |
| M5 Hoàn thiện | Xuất CSV, xóa tài khoản và nhà, chính sách quyền riêng tư, kiểm tra accessibility, test thật trên iPhone và Android, backup, chạy thử nội bộ vài tuần |

## 11. Các điểm đã chốt
1. Tên sản phẩm chính thức là **Kho Nhà** (slug `khonha`), domain `khonha.app` — xem [ADR 0030](./adr/0030-product-name-and-domain.md).
2. Không có món riêng tư trong v1.0; nhà là đơn vị tin cậy, người ở ghép tạo nhà riêng — xem [ADR 0031](./adr/0031-no-private-items-in-v1.md).
