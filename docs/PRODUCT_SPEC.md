# Product Specification: Household Inventory App

Status: draft v0.3 (all product and technical decisions confirmed; see [DECISIONS.md](./DECISIONS.md)). The official product name is **Kho Nhà** ([ADR 0030](./adr/0030-product-name-and-domain.md)).

Language: this document is English. App content is Vietnamese; see [ADR 0041](./adr/0041-english-for-developer-artifacts.md).

See also: [ADR index](./adr/README.md) and [Architecture overview](./ARCHITECTURE.md).

## 1. Confirmed scope

| Decision | Choice |
|---|---|
| Audience | Used by our own family first, architected to support sign-ups from other households |
| Release | Build the complete v1.0 before rolling out to family members; no MVP release |
| Quantity counting | Whole-unit packages only (e.g., 2 bottles, 3 packs left) |
| Expiry dates | Included in v1.0, including period after opening (PAO) |
| Network | Full offline mode is not required. Required: open the app on weak networks, view cached data, and queue actions to sync automatically |
| Platform | PWA running in Android, iOS, and desktop browsers |

## 2. Concepts

- **Household:** the unit of data sharing. One account can belong to multiple households, such as your home and grandparents' home.
- **Member:** a signed-in account belonging to a household with one role.
- **Person:** who an item is for. May be linked to a member account or not (baby, grandparents who do not use the app, pets).
- **Item:** a thing the household tracks, e.g., Dad's shampoo ("Dầu gội của Ba"). Default brand and size live on the item, while each purchase can record a different brand without creating a new item.
- **Lot:** a group of packages with the same expiry date and open state. An item's quantity equals the sum of its lot quantities.
- **Stock movement:** every purchase, consume, open, discard, and adjust writes a row. This forms the history and powers statistics.

Items are classified along 3 independent dimensions: **category** (what kind), **location** (where it is stored), and **person** (who it is for; may be multiple people, or empty for the whole household).

## 3. Roles and permissions

| Action | Owner | Admin | Member | Viewer |
|---|:-:|:-:|:-:|:-:|
| View inventory, history, statistics | ✓ | ✓ | ✓ | ✓ |
| Add, edit, archive items; purchase, consume, open, discard stock | ✓ | ✓ | ✓ | |
| Add and check off shopping list entries | ✓ | ✓ | ✓ | |
| Manage categories, locations, persons, stores | ✓ | ✓ | | |
| Create and revoke invites; change roles and remove members (except owner) | ✓ | ✓ | | |
| Rename household, change timezone | ✓ | ✓ | | |
| Transfer ownership, delete household | ✓ | | | |

Rules:
- Each household has exactly one owner. An owner must transfer ownership before leaving, or delete the household.
- Admins cannot change the role of the owner or another admin; only the owner can.
- Anyone can leave a household (except the owner, as noted above).
- Account deletion: if the user owns a household with other members, they must transfer ownership first; solo households are deleted along with the account.

## 4. Onboarding

### Sign-in
- **Email + 6-digit OTP** is the primary method. Do not use magic links: on iOS, an installed Home Screen PWA has separate storage from Safari, so tapping a link in email opens Safari instead of the app.
- **Google** is the secondary option. Verify the redirect flow thoroughly on an installed iOS PWA.
- No Sign in with Apple, because it requires an Apple Developer account.
- Emails are sent via custom SMTP (Resend). Supabase's default email sender allows only 2 emails/hour and only to project team members ([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)).

### First run
1. Enter display name.
2. Choose **Create a new household** (UI: "Tạo nhà mới") or **Join with an invite** (UI: "Tham gia bằng lời mời").
3. Creating a new household is a 5-step wizard where every step can be skipped:
   1. Household name. Timezone is detected automatically (currency is fixed to VND in v1.0; see [ADR 0038](./adr/0038-v1-scope-cuts.md)).
   2. What your home has: check relevant groups (baby, pets, makeup, etc.). The system copies matching category templates into the household.
   3. Locations: pick from templates (Kitchen / "Bếp", Main bathroom / "Phòng tắm chính", Secondary bathroom / "Phòng tắm phụ", Bedroom / "Phòng ngủ", Laundry area / "Khu giặt", Medicine cabinet / "Tủ thuốc", etc.) and add custom ones.
   4. Persons: Dad ("Ba"), Mom ("Mẹ"), Baby ("Bé"), etc., choosing type adult, child, baby, or pet.
   5. Quick add: checklist of common items for the selected groups with immediate quantity entry. Target: a new household starts with about 30 items in 3 minutes.
4. Invite members: generate a link or QR code and choose a role.
5. Prompt to install the app to the Home Screen. Android shows an install button; iOS shows a visual guide (UI: "Chia sẻ → Thêm vào MH chính").
6. Request notification permission. On iOS, ask only after the app is installed, because iOS supports web push only in installed PWAs (iOS 16.4+).

### Invites
- Link format `https://<domain>/join/<token>`, with a 32-byte random token. The database stores only the SHA-256 hash of the token.
- Includes role, expiry (default 7 days), max uses, and revocation support.
- Users without an account sign in first, then join the household automatically.
- Rate-limit invalid token attempts to prevent guessing.

## 5. v1.0 features

### Needs attention home screen
The home screen (UI: "Cần chú ý") surfaces:
- Expired, expiring soon (default within 7 days, configurable), and opened past PAO.
- Low stock (quantity ≤ minimum quantity) and out of stock.
- Quick actions: scan barcode, add item, shopping list.

### Inventory
- Item list grouped by category, location, or person. Accent-insensitive search (e.g., searching `dau goi` matches "Dầu gội").
- Filter by category, location, person, and status (low stock, expiring soon, opened).
- Each row has **−** (consume 1) and **+** (purchase 1) buttons. Each action shows an **Undo** snackbar (UI: "Hoàn tác") for 5 seconds.
- The **−** button draws from lots in order: opened lots first, then earliest expiry, then earliest purchase date.

### Item details
- Fields: name, category, location, persons, brand, size, package unit label, photo, barcode, note.
- Minimum quantity (when to flag low stock) and restock target (how much to buy up to).
- Expiry tracking: toggle on/off and PAO days after opening (e.g., baby formula 21 days, mascara 90 days).
- Lot list: quantity, expiry date, opened state. Actions: **Open one** (UI: "Mở 1 cái"), **Discard** (UI: "Bỏ") (expired, damaged), **Adjust** (UI: "Đếm lại") (set actual count).
- Stock movement history and price history (price per package, and price per size unit when size is set).

### Add item
- Scan a barcode. If the code already exists in the household, open that item to record a purchase.
- Pick from common item templates, pre-filling category, unit label, default minimum quantity, and PAO days.
- Manual entry.
- Captured photos are compressed on-device to WebP (~100 KB) before upload.

### Purchase
- Quantity, expiry date (if expiry tracking is enabled), price per package, store, and purchase date. Only quantity is required.
- Brand and size default from the item and can be overridden for this purchase.

### Shopping list
- Auto-add items when quantity drops to ≤ `min_quantity`, with needed quantity = `restock_to` − current quantity. Auto-remove when stock is sufficient again.
- Manual entry: existing item or free-text line.
- **Shopping mode** (UI: "Chế độ đi chợ"): checking off a row opens the purchase form (quantity, price, expiry). Saving updates stock. Rows checked off in one trip are grouped into one purchase record, with an optional total amount actually paid.
- Realtime updates across devices so two shoppers do not buy duplicates.

### Notifications
- Daily web push digest at the chosen hour (default 8:00 in the household timezone): expiring soon, expired, and low-stock items.
- Each member toggles each notification type independently per household.
- Deduplicated: each lot is reminded once per milestone.

### Statistics
- Spending by month, by category, and by store. Explicitly notes that only purchases with a recorded price are included.
- Most consumed items and most discarded items due to expiry.

### Settings and data
- Household management: members, invites, persons, categories (2-level sortable tree), locations, stores.
- Switch between households.
- Export data to CSV. Delete household, delete account.
- Vietnamese is the primary language. Every user-facing string goes through i18n so English can be added later.
- Privacy policy page (required before opening to outside users).

### Deferred past v1.0
- Shared product catalog across households (scan barcode to auto-fill name and photo); requires moderation.
- Run-out date predictions from usage history. The required data is already recorded starting in v1.0.
- Full multi-day offline editing.
- Paid tier, if any.

## 6. Weak-network behavior

| Mechanism | Approach |
|---|---|
| Open app offline | Service worker (Workbox) precaches the full UI shell |
| View cached data | TanStack Query cache persisted to IndexedDB; renders immediately, refreshes in background |
| Prefetch | On app launch, one `get_household_snapshot` RPC fetches the household's working set (items, lots, categories, locations, persons, shopping list). A few hundred items is about 100–200 KB |
| Actions while offline | Optimistic UI update; mutations are persisted to IndexedDB and replayed sequentially when online |
| Permanently rejected queued change | When the server rejects a queued change for good (permission denied, constraint or validation failure, item `version` conflict), the client removes it from the queue, shows a notice (UI: "Có vài thay đổi không gửi được nên đã bỏ qua. Bạn xem lại và làm lại nếu cần nhé."), reloads server data, and continues replaying the rest. Network, timeout, expired-session, and server-side errors keep the change queued and stop the replay until the next attempt. A change the deployed API cannot process (PostgREST request or schema-cache error, SQLSTATE class `42`) is retried on 5 replay attempts and then removed the same way. Replay does not start without a session, because a request sent without one is rejected as `anon` and would be removed |
| Repeated queued changes | A replayed item creation that fails on the item's own key was already applied by an earlier attempt, so the client treats it as done and still links its persons (duplicates ignored). Edits to one item made offline on top of each other are sent with the `version` the previous edit returned, within one replay. An edit queued behind another change to the same item (stock movement, or an edit applied in an earlier replay) is still removed as a `version` conflict |
| Sign-out | The sign-out button ends the session on the current device only. When unsent changes exist it asks for confirmation first, and after a successful sign-out the client clears the mutation queue. A sign-out the user did not start (for example a failed token refresh on a weak network) clears the cached household data but keeps the queue, which replays after the next sign-in ([ADR 0044](./adr/0044-offline-queue-drop-rules-and-local-sign-out.md)) |
| Prevent double deduction | Every operation carries a client-generated UUID `client_op_id`. Server enforces a unique constraint and returns the prior result on retry |
| Concurrent taps | Stock mutations are sent as deltas ("consume 1", "purchase 2") rather than absolute sets ("set quantity = 3"), so both apply |
| Concurrent item edits | Check `version`. On mismatch, show "Someone just updated this item" (UI: "Có người vừa sửa món này") and reload the latest version |
| Offline item creation | IDs are client-generated UUIDs, so creating an item and purchasing stock for it can both be queued |
| Consuming more than available | Caused by delayed operations. Server clamps to 0, records a note in the movement, and notifies the user |
| Status indicator | Compact bar: "Offline · 3 changes pending" (UI: "Đang ngoại tuyến · 3 thay đổi chờ gửi") |

## 7. Database design (PostgreSQL on Supabase)

General conventions:
- Primary keys are UUIDs. Every household-owned table has `household_id` with an index leading with `household_id` (only exceptions after [ADR 0032](./adr/0032-household-scoped-unique-constraints.md): `household_invites.token_hash` and `push_subscriptions.endpoint`).
- Money is stored as `BIGINT` minor units (VND has no minor decimals). Never use floats.
- User-created records are archived with `archived_at` instead of deleted so history stays intact.
- Core tables include `created_at`, `updated_at`, and `created_by`.

```text
-- Identity and households
profiles             id (= auth.users.id), display_name, locale, last_household_id   -- avatar_path removed in v1.0 (ADR 0038)
households           id, name, currency CHAR(3) default 'VND', timezone default 'Asia/Ho_Chi_Minh',
                     digest_hour SMALLINT default 8, created_by, deleted_at
household_members    household_id, user_id, role (owner|admin|member|viewer), joined_at
                     PK (household_id, user_id); unique index enforcing one owner per household
household_invites    id, household_id, role, token_hash UNIQUE, expires_at, max_uses, use_count,
                     created_by, revoked_at
persons              id, household_id, name, kind (adult|child|baby|pet), color,
                     linked_user_id NULL, archived_at

-- Shared templates (read-only for clients, seeded by migrations)
category_templates   id, parent_id NULL, key, name_vi, name_en, icon, group_tag, sort_order
location_templates   id, key, name_vi, name_en, icon
item_templates       id, category_template_id, name_vi, name_en, unit_label, default_min,
                     track_expiry, pao_days, group_tag

-- Per-household taxonomy (copied from templates on household creation, freely editable)
categories           id, household_id, parent_id NULL, template_id NULL, name, icon, sort_order, archived_at
locations            id, household_id, template_id NULL, name, icon, sort_order, archived_at
stores               id, household_id, name, archived_at

-- Inventory
items                id, household_id, category_id, location_id NULL, name,
                     brand NULL, size_value NUMERIC NULL, size_unit NULL,   -- 650, 'ml'
                     unit_label,                                            -- 'chai' (bottle), 'gói' (pack)
                     quantity INT >= 0,                                     -- = sum of lots, written only by RPCs
                     min_quantity INT NULL, restock_to INT NULL,
                     check: restock_to is null or restock_to > min_quantity  -- ADR 0035
                     track_expiry BOOL, pao_days INT NULL,
                     barcode NULL, image_path NULL, note,
                     version INT, archived_at
                     unique (household_id, barcode) where barcode is not null and archived_at is null  -- ADR 0032
item_persons         item_id, person_id, household_id          -- no rows = whole household
stock_lots           id, household_id, item_id, quantity INT >= 0,
                     expiry_date NULL, opened_at NULL,
                     effective_expiry NULL,                     -- min(printed expiry date, opened_at + pao_days)
                     brand NULL, size_value NULL, size_unit NULL,  -- overrides item defaults
                     unit_price BIGINT NULL, store_id NULL, purchase_id NULL, purchased_at
                     index (household_id, effective_expiry) where quantity > 0
stock_movements      id, household_id, item_id, lot_id NULL,
                     type (purchase|consume|open|discard|adjust|undo),
                     delta INT, reason NULL, reverts_id NULL,
                     client_op_id UUID, occurred_at, created_by
                     unique (household_id, client_op_id)  -- ADR 0032
                     index (household_id, item_id, occurred_at desc)
purchases            id, household_id, store_id NULL, total_paid BIGINT NULL, purchased_at, created_by

-- Shopping
shopping_list_items  id, household_id, item_id NULL, text NULL, quantity INT,
                     source (auto|manual), status (open|bought|dismissed),
                     added_by, resolved_by, resolved_at
                     check: item_id or text is required
                     unique (household_id, item_id) where status = 'open'  -- ADR 0032

-- Notifications
push_subscriptions   id, user_id, endpoint UNIQUE, p256dh, auth, user_agent, last_used_at
notification_prefs   user_id, household_id, expiry_soon BOOL, expired BOOL, low_stock BOOL,
                     expiry_days_before INT default 7
                     PK (user_id, household_id)
notification_log     id, household_id, user_id, kind, ref_id, sent_on
                     unique (user_id, kind, ref_id)  -- ADR 0035; sent_on is informational only
```

### Rationale for key choices

- **Always use lots**, even for items without expiry tracking (their lot has a NULL expiry). Stock logic has a single code path. The UI hides lot details when expiry tracking is off.
- **"Open one"** splits a lot: a lot of 3 unopened bottles becomes 2 unopened bottles and 1 bottle with `opened_at`, and `effective_expiry` is recalculated.
- **`items.quantity` is a cached total** for fast reads. Clients cannot UPDATE this column. Every change goes through Postgres functions `stock_purchase`, `stock_consume`, `stock_open`, `stock_discard`, `stock_adjust`, and `stock_undo`. Each function locks the item row (`FOR UPDATE`), modifies lots, inserts a movement, updates the cached quantity, and syncs the auto shopping list in a single transaction.
- **Price lives on the lot**, because price belongs to each purchase. Price history and spending statistics derive from it.
- **Categories are copied from templates** into each household instead of shared. Renaming or deleting a category never affects other households, and RLS stays simpler. `template_id` is retained for future cross-household statistics.
- **Undo** appends a reversing movement (`type = undo`, `reverts_id`) instead of deleting the original row, preserving full history.

### Security
- Enable Row Level Security on every table. `has_role(household_id, min_role)` is `SECURITY DEFINER` with an empty `search_path`, used in every policy.
- Stock functions verify the caller's role at the top of the function.
- Photos live in a private bucket under `{household_id}/{item_id}.webp`. Storage policies check membership using the leading path segment.
- Every `(role × table × operation)` tuple has a pgTAP test. This is the primary safeguard before opening to multiple households.
- Security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`) are set in Cloudflare Pages `_headers`.

### Storage and scale
- One household with about 300 items and a few thousand movements per year uses roughly 1–2 MB/year. Supabase's 500 MB free tier covers our family and several hundred households for years.
- The 1 GB free Storage tier holds about 10,000 WebP images at 100 KB each.
- Beyond free limits: upgrade to Supabase Pro (~$25/month). The static frontend needs no changes. If `stock_movements` reaches hundreds of millions of rows, partition by time.

## 8. Tech stack

| Layer | Choice |
|---|---|
| Language | TypeScript strict |
| UI | React, Vite, Tailwind CSS, shadcn/ui (Radix, built-in accessibility) |
| Routing and data | TanStack Router, TanStack Query (persisted to IndexedDB) |
| Forms | React Hook Form + Zod, shared Zod schemas for validation |
| PWA | `vite-plugin-pwa` in `injectManifest` mode (custom service worker needed for push) |
| Barcode scanning | `barcode-detector` polyfill: native Chrome API on Android, ZXing WebAssembly on iOS |
| i18n | i18next, Vietnamese default |
| Backend | Supabase: Postgres, Auth, RLS, Storage, Realtime, Edge Functions, `pg_cron` |
| Email | Resend via SMTP (free tier: 100 emails/day, 3,000/month, [Resend docs](https://resend.com/docs/knowledge-base/account-quotas-and-limits)) |
| Runtime errors | Sentry free tier |
| Testing | Vitest + Testing Library; Playwright on Chromium and WebKit at phone viewport; pgTAP for database |
| Migrations | Supabase CLI, migrations in repo, TypeScript types generated from schema |

## 9. Infrastructure and deployment

### GitHub Pages vs Cloudflare Pages
GitHub Pages is free and can host this PWA, since the app is static and the backend is Supabase. Cloudflare Pages is still a better fit:

| | GitHub Pages | Cloudflare Pages |
|---|---|---|
| Cost | Free | Free |
| Reloading routes like `/items/123` | Requires `404.html` hack or hash router | Native support |
| Security and cache headers | Not configurable | `_headers` file |
| PR preview deployments | No | Yes |
| Bandwidth | Soft limit 100 GB/month | Unlimited for static assets |
| Terms | Prohibits commercial SaaS ([GitHub docs](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | No such restriction |

Plan: keep source code in a **private GitHub repo** (GitHub Pro via Student Pack), run CI on **GitHub Actions**, and deploy the frontend to **Cloudflare Pages** connected to the repo.

### Supabase
- Two free projects: `staging` and `production`.
- Free projects pause after 1 week of inactivity ([Supabase pricing](https://supabase.com/pricing)). Production has daily family use so it stays awake; staging can be resumed when needed.
- The free tier **has no backups**. Add a nightly GitHub Action: dump 3 files (`roles`, `schema`, `data` with `--data-only --use-copy`, including `auth` schema data), encrypt with `age`, and store only in **Cloudflare R2** (retain 30 daily and 12 monthly backups; artifact option dropped). Storage image files are not backed up in v1.0; test restore into local Supabase at M5 and quarterly thereafter (see [ADR 0036](./adr/0036-backup-scope.md), which supersedes ADR 0022).

### Domain
- GitHub Student Pack provides a free `.me` domain for the **first year** through Namecheap. Year 2 bills at standard rates, so check renewal pricing before choosing.
- A custom domain is required for two reasons. Resend sends sign-in emails only from a verified domain. A PWA is bound to its origin: changing domains after family members install forces everyone to reinstall, sign in again, re-enable notifications, and lose queued offline operations.
- Therefore **finalize the domain before family rollout**. DNS can be moved to Cloudflare (free) to manage everything in one place. Decision: purchase `homestock.app` via Cloudflare Registrar (fallback `homestock.me` if year-2 renewal pricing is acceptable, then another English name recorded in a new ADR); see [ADR 0042](./adr/0042-english-technical-name-homestock.md).

### CI/CD workflow
1. PR: lint, typecheck, Vitest, pgTAP on local Supabase, Playwright, Cloudflare preview deploy.
2. Merge to `main`: run migrations on staging, deploy staging.
3. Release tag: run migrations on production (manual approval), deploy production.

## 10. Build plan

The milestones below define the implementation order. Family rollout happens only after the final milestone.

| Milestone | Scope |
|---|---|
| M0 Foundation | Repo, CI, local Supabase, migration and RLS test scaffolding, design system, PWA shell, staging deploy |
| M1 Accounts and households | OTP and Google sign-in, household creation wizard, invites, roles, persons, categories, locations |
| M2 Inventory | Items, lots, expiry tracking, stock RPCs, undo, barcode scanning, photos, weak-network queue |
| M3 Shopping | Auto and manual lists, shopping mode, prices, stores, purchases, realtime |
| M4 Reminders and statistics | Needs attention screen, daily web push digest, spending statistics |
| M5 Hardening | CSV export, account and household deletion, privacy policy, accessibility audit, real iPhone and Android testing, backups, multi-week internal dogfooding |

## 11. Resolved decisions
1. The user-facing display name is **Kho Nhà**; the technical name is `homestock`, domain `homestock.app` — see [ADR 0042](./adr/0042-english-technical-name-homestock.md) (supersedes slug and domain parts of [ADR 0030](./adr/0030-product-name-and-domain.md)).
2. No private items in v1.0; the household is the trust boundary, and roommates create separate households — see [ADR 0031](./adr/0031-no-private-items-in-v1.md).
