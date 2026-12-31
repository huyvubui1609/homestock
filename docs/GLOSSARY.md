# Domain glossary

Convention: developer docs, code, SQL, and APIs use the English identifiers below; end-user app content uses the corresponding Vietnamese UI terms.

| English term (code/DB) | Vietnamese UI term (app content) | Definition (English) |
|---|---|---|
| `household` (`households`) | Nhà | Top-level data-sharing and isolation unit. One account can belong to multiple households. |
| `member` (`household_members`) | Thành viên | A signed-in account belonging to a household with one of four roles: `owner`, `admin`, `member`, `viewer`. |
| `person` (`persons`) | Người dùng đồ | Who an item is for (adult, child, baby, pet). May optionally link to a user account via `linked_user_id`. |
| `item` (`items`) | Món | A product the household tracks (e.g., Dad's shampoo / "Dầu gội của Ba"). Stores defaults, minimum quantity, and expiry-tracking settings. |
| `lot` (`stock_lots`) | Lô | A group of packages sharing the same expiry date and open state. At least one lot exists while in stock, even when expiry tracking is off. |
| `stock movement` (`stock_movements`) | Lịch sử đồ | Ledger row recording each `purchase`, `consume`, `open`, `discard`, `adjust`, or `undo`. |
| `category` (`categories`) | Danh mục | "What kind" classification as a 2-level tree (`parent_id`), copied from `category_templates` on household creation. |
| `location` (`locations`) | Vị trí | "Where stored" classification (e.g., Kitchen / "Bếp", Main bathroom / "Phòng tắm chính", Medicine cabinet / "Tủ thuốc"), copied from `location_templates`. |
| `store` (`stores`) | Cửa hàng | Where items are bought, linked to lots (`stock_lots.store_id`) and purchases (`purchases.store_id`) for spending statistics. |
| `purchase` (`purchases`) | Hóa đơn / Lần mua | Groups lots received during one shopping trip; stores `store_id`, `purchased_at`, and actual total paid (`total_paid`). |
| `shopping list` (`shopping_list_items`) | Danh sách mua sắm | Items to buy, combining auto-added entries (`source = 'auto'`) when stock hits minimum and manual entries (`source = 'manual'`). Synced via Realtime. |
| PAO / `pao_days` | Hạn dùng sau khi mở (PAO) | Period After Opening: safe-use days after opening a package (e.g., baby formula 21 days, mascara 90 days). |
| `effective_expiry` | Hạn hiệu lực | Effective expiry `date` of a lot: `min(expiry_date, (opened_at in household timezone)::date + pao_days)` (ignoring `NULL` values). |
| `min_quantity` | Ngưỡng tối thiểu | Stock level that flags low stock and auto-adds the item to the shopping list when `quantity <= min_quantity`. |
| `restock_to` | Mức mua bù | Target quantity when restocking (`restock_to IS NULL OR restock_to > min_quantity`). Defaults to `min_quantity + 1` when null. |
| `client_op_id` | Mã thao tác phía máy khách | Client-generated UUID sent with every stock operation; `UNIQUE (household_id, client_op_id)` on `stock_movements` prevents duplicate execution on retry. |
| `snapshot` (`get_household_snapshot`) | Bản chụp dữ liệu nhà | Single RPC fetching a household's active working set (items, lots, categories, locations, persons, shopping list) on launch (~100–200 KB). |
| `unit_label` | Đóng gói / Hộp / Chai | Whole-unit counting label for an item (e.g., bottle / "chai", pack / "gói", box / "hộp", tube / "tuýp"). |
| `size_value`, `size_unit` | Dung tích / Quy cách | Volume or weight of one package (e.g., `650`, `'ml'`), used for display and unit-price calculations, not fractional stock deduction. |
| `version` | Phiên bản món | Optimistic concurrency counter checked when two members edit an item simultaneously. |
| `archived_at` (or `deleted_at` for households) | Lưu trữ mềm | Soft-delete timestamp used instead of hard deletes to preserve movement history and statistics. |
| `digest` (`digest_hour`, `notification_log`) | Bản tin thông báo | Daily consolidated web push notification sent at the household's local hour. |
| `invite` (`household_invites`) | Lời mời | Link `https://<domain>/join/<token>` (or QR code) where only the SHA-256 `token_hash` is stored in the database. |
