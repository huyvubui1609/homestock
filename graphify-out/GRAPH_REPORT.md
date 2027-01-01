# Graph Report - homestock  (2027-01-01)

## Corpus Check
- 201 files · ~137,316 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: (none) 10, .woff2 10, .example 1)

## Summary
- 1688 nodes · 3204 edges · 111 communities (109 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a784a01e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- adr/README.md
- offline-sync-context.tsx
- with
- item-detail-dialog.tsx
- App.tsx
- env
- package.json
- login-view.tsx
- Product Specification: Household Inventory App
- getErrorMessageKey
- use-shopping-mutations.ts
- steps
- auth-context.tsx
- use-stock-mutations.ts
- steps
- Must fix
- category-manager.tsx
- compilerOptions
- inventory-validation.ts
- taxonomy-validation.ts
- with
- devDependencies
- react
- cn
- use-item-mutations.ts
- database.ts
- compilerOptions
- invite-crypto.ts
- Kho Nhà Project Decision Log
- use-taxonomy.ts
- compilerOptions
- barcode-scanner.ts
- person-manager.tsx
- Kho Nhà
- AGENTS.md — Kho Nhà
- 📱 Cẩm Nang Sử Dụng "Kho Nhà" (Dành Cho Cả Gia Đình)
- steps
- App
- NativeDialog
- 2. Component State Matrices
- 0012. Authentication with 6-digit email OTP and Google via Resend SMTP
- 0040. Roles of the 5 UI skills and v1.0 design principles
- vite.config.ts
- service-worker.ts
- statistics-view.tsx
- 0004. Multi-household tenancy and RLS authorization
- 0005. Database design conventions
- 0009. Manage lots and expiry dates (including period after opening)
- 0010. Change stock only through atomic Postgres functions
- 0011. Weak-network strategy (mutation queue, not full offline)
- 0013. Invite mechanism with random tokens stored only as SHA-256 hashes
- 0017. Client-side WebP image compression and private bucket storage
- 0018. Use Supabase Realtime for the shopping list
- 0019. Daily web push digest via `pg_cron` and Edge Function
- 0021. Separate staging/production environments and CI/CD workflow
- 0022. Nightly database backups with `supabase db dump` and `age` encryption
- 0042. Adopt English technical name `homestock`
- 0044. Offline queue drop rules and device-local sign-out
- send-daily-digest/index.ts
- 0001. Record architecture decisions with ADRs
- 0002. Build the app as a PWA instead of a native app
- 0003. Use Supabase as the backend instead of a custom API server
- 0006. Classify items along 3 independent dimensions
- 0014. Frontend tech stack
- 0015. PWA bundling with `vite-plugin-pwa` in `injectManifest` mode
- 0016. Barcode scanning with the `barcode-detector` polyfill
- 0023. Multi-layer testing strategy (Vitest, Playwright, pgTAP)
- 0024. Runtime error monitoring with Sentry free tier
- 0026. Choose JavaScript package manager (`pnpm`)
- 0028. Choose lint and format tooling (ESLint + Prettier)
- 0029. Pin Node.js LTS version for development and CI
- 0030. Finalize product name Kho Nhà and domain `khonha.app`
- 0031. Do not support private items in v1.0
- 0033. `admin` permissions, concurrency locking, and invite rate limits in Postgres
- 0036. Nightly database backup scope to Cloudflare R2
- 0037. Household and account deletion mechanism
- 0039. Persistent browser storage for the pending-operations queue
- 0041. Use English for developer artifacts
- 0043. Cloud-only development and verification
- 3. Main data flows
- BrowserStack Real-Device Smoke Test Protocol & Results
- scripts
- 0045. Upgrade Vitest to 5.1.2 for secure unit testing
- NNNN. Short title of the decision
- 0007. Copy template sets into each household instead of sharing them
- 0008. Count stock quantities as integer packages
- 0020. Host frontend on Cloudflare Pages instead of GitHub Pages
- 0025. Require a custom domain before family rollout
- 0027. Single-app repository layout instead of a monorepo
- 0032. Scope `UNIQUE` constraints by household
- 0034. Protect sensitive `items` columns with column-level GRANTs
- 0035. Detailed rules for stock, shopping, snapshot, and notifications
- 0038. v1.0 scope cuts (`avatar_path` and multi-currency)
- 0046. Self-hosted typography and layout-matched loading skeletons
- Cloudflare Pages Deployment Guide
- image-picker.tsx
- Product Context: Kho Nhà
- auth-validation.ts
- 2. Still open
- vitest
- tsconfig.json
- @playwright/test
- vite-env.d.ts
- eslint.config.js
- needs-attention-view.tsx
- use-shopping-list.ts
- 0047. Lighthouse CI gate for production builds
- 0048. Native dialog element for modal views
- taxonomy-icons.tsx
- useAuth
- privacy-policy-view.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 45 edges
2. `react` - 45 edges
3. `getErrorMessageKey()` - 37 edges
4. `react-i18next` - 35 edges
5. `NativeDialog()` - 34 edges
6. `lucide-react` - 33 edges
7. `useHousehold()` - 30 edges
8. `LoadingSkeleton()` - 26 edges
9. `vitest` - 26 edges
10. `CategoryManager()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Decision` --references--> `NativeDialog()`  [INFERRED]
  docs/adr/0048-native-dialog-for-modals.md → src/components/native-dialog.tsx
- `Decision` --references--> `handleCancel()`  [INFERRED]
  docs/adr/0048-native-dialog-for-modals.md → src/components/native-dialog.tsx
- `Decision` --references--> `handleClose()`  [INFERRED]
  docs/adr/0048-native-dialog-for-modals.md → src/components/native-dialog.tsx
- `6. Frontend and UI` --references--> `Household`  [INFERRED]
  docs/DECISIONS.md → src/types/database.ts
- `5. Navigation, Layout & Feedback Conventions` --references--> `Household`  [INFERRED]
  docs/design/research/design-system-research.md → src/types/database.ts

## Import Cycles
- None detected.

## Communities (111 total, 2 thin omitted)

### Community 0 - "adr/README.md"
Cohesion: 0.14
Nodes (7): ADR List, Architecture Decision Records (ADR) Index, How to add a new ADR, Domain glossary, Document index, Kho Nhà project documentation, Reading order for newcomers

### Community 1 - "offline-sync-context.tsx"
Cohesion: 0.08
Nodes (39): AppliedItemVersions, EnqueueMutationInput, executeMutation(), isTransientError(), ItemInsert, LEGACY_ITEM_KEYS, OfflineSyncContext, OfflineSyncContextValue (+31 more)

### Community 2 - "with"
Cohesion: 0.05
Nodes (55): runs-on, steps, outputs, permissions, runs-on, steps, concurrency, cancel-in-progress (+47 more)

### Community 3 - "item-detail-dialog.tsx"
Cohesion: 0.18
Nodes (19): BarcodeScannerDialog(), BarcodeScannerDialogProps, ItemDetailDialogProps, LotAction, ItemFormDialogProps, ItemFormInput, ItemFormOutput, InventoryItemRowProps (+11 more)

### Community 4 - "App.tsx"
Cohesion: 0.09
Nodes (22): householdRoute, HouseholdSubTab, inventoryRoute, InventoryScreen(), joinRoute, loginRoute, LoginScreen(), needsAttentionRoute (+14 more)

### Community 5 - "env"
Cohesion: 0.05
Nodes (42): 1. Download the encrypted archive, 2. Decrypt the archive, 3. Extract the SQL dumps, 4. Restore in order, 5. Verify the restore, Backup architecture, Database Backup and Restore, Disaster recovery and restore drill (+34 more)

### Community 6 - "package.json"
Cohesion: 0.06
Nodes (41): dependencies, barcode-detector@^3.0.3, clsx@^2.1.1, @hookform/resolvers@^5.2.0, i18next@^24.2.3, i18next-browser-languagedetector@^8.0.4, idb-keyval@^6.2.1, lucide-react@^0.475.0 (+33 more)

### Community 7 - "login-view.tsx"
Cohesion: 0.17
Nodes (17): ADR-0012, GoogleIcon(), LoginView(), handleEmailSubmit(), handleGoogleSignIn(), handleInstall(), handleOtpSubmit(), handleResendOtp() (+9 more)

### Community 8 - "Product Specification: Household Inventory App"
Cohesion: 0.06
Nodes (32): 10. Build plan, 11. Resolved decisions, 1. Confirmed scope, 2. Concepts, 3. Roles and permissions, 4. Onboarding, 5. v1.0 features, 6. Weak-network behavior (+24 more)

### Community 9 - "getErrorMessageKey"
Cohesion: 0.12
Nodes (15): handleRevoke(), handleSubmit(), MemberList(), handleRemoveMember(), handleSaveRole(), savePrefs(), HouseholdSettingsView(), handleShoppingExport() (+7 more)

### Community 10 - "use-shopping-mutations.ts"
Cohesion: 0.13
Nodes (18): AddShoppingItemMutationInput, ResolveShoppingItemMutationInput, ShoppingListInsert, ShoppingListRow, UpdateShoppingQuantityMutationInput, AddShoppingItemInput, addShoppingItemSchema, CompleteShoppingTripInput (+10 more)

### Community 11 - "steps"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD, SUPABASE_PROJECT_REF, jobs, push-migrations (+20 more)

### Community 12 - "auth-context.tsx"
Cohesion: 0.16
Nodes (13): DB-02. Deleting an account (`auth.users`) can fail FK checks or wipe household stock history, AuthContext, AuthContextValue, AuthProvider(), AuthProviderProps, ADR-0044, AuthCallback, clearQueue (+5 more)

### Community 13 - "use-stock-mutations.ts"
Cohesion: 0.17
Nodes (24): UndoSnackbar(), UndoSnackbarProps, UndoContext, UndoContextValue, UndoProviderProps, useOfflineSync(), invalidateStockQueries(), isTransientNetworkError() (+16 more)

### Community 14 - "steps"
Cohesion: 0.07
Nodes (29): runs-on, steps, concurrency, cancel-in-progress, group, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_KEY, CLOUDFLARE_EMAIL (+21 more)

### Community 15 - "Must fix"
Cohesion: 0.07
Nodes (27): Appendix: Suggested permissions & RLS matrix for section 7 tables, Database and Security Design Review (Supabase), DB-01. `stock_movements.reverts_id` lacks a `UNIQUE` constraint to prevent double undo, DB-03. Adding `pao_days` to `opened_at` can shift `effective_expiry` by 1 day due to UTC, DB-04. Deadlock-free lock order for multi-item ops, `notification_prefs` PK, and index exceptions, DB-05. UUIDv4 vs UUIDv7 if the history table grows large, DB-06. Sign constraints for `stock_movements.delta`, non-negative prices, and `FORCE ROW LEVEL SECURITY`, Findings summary (+19 more)

### Community 16 - "category-manager.tsx"
Cohesion: 0.16
Nodes (11): CategoryManager(), CategoryManagerProps, CategoryModalState, useArchiveCategory(), useCategories(), useCreateCategory(), useRestoreCategory(), useUpdateCategory() (+3 more)

### Community 17 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+14 more)

### Community 18 - "inventory-validation.ts"
Cohesion: 0.05
Nodes (41): vitest, handleTagToggle(), resources, householdNameSchema, householdWizardFormSchema, HouseholdWizardFormValues, PRESET_GROUP_TAGS, PresetGroupTag (+33 more)

### Community 19 - "taxonomy-validation.ts"
Cohesion: 0.16
Nodes (18): categoryFormSchema, CategoryFormValues, categoryIconSchema, categoryNameSchema, HEX_COLOR_REGEX, locationFormSchema, LocationFormValues, locationIconSchema (+10 more)

### Community 20 - "with"
Cohesion: 0.10
Nodes (19): runs-on, steps, jobs, format, name, on, workflow_dispatch, permissions (+11 more)

### Community 21 - "devDependencies"
Cohesion: 0.10
Nodes (20): devDependencies, eslint@^9.21.0, jsdom@^26.0.0, prettier@^3.5.2, prettier-plugin-tailwindcss@^0.6.11, tailwindcss@^4.0.9, @types/node@^22.13.4, @types/react@^19.0.10 (+12 more)

### Community 22 - "react"
Cohesion: 0.11
Nodes (33): lucide-react, react, react-i18next, @tanstack/react-router, ActiveInvitesListProps, CreateInviteDialogProps, HouseholdSwitcherProps, HouseholdWizardProps (+25 more)

### Community 23 - "cn"
Cohesion: 0.13
Nodes (25): HouseholdScreen(), ActiveInvitesList(), CreateInviteDialog(), HouseholdSwitcher(), HouseholdWizard(), InventoryGrouping, InventoryView(), InventoryItemRow() (+17 more)

### Community 24 - "use-item-mutations.ts"
Cohesion: 0.20
Nodes (14): ItemFormDialog(), ConcurrencyConflictError, CreateItemInput, invalidateItemQueries(), isTransientNetworkError(), ItemInsert, ItemRow, ItemUpdate (+6 more)

### Community 25 - "database.ts"
Cohesion: 0.08
Nodes (37): HouseholdContext, HouseholdContextValue, HouseholdProviderProps, CsvShoppingPurchase, CsvShoppingTrip, downloadCsv(), escapeCsvField(), exportInventoryCsv() (+29 more)

### Community 26 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 27 - "invite-crypto.ts"
Cohesion: 0.43
Nodes (6): ADR-0013, handleSubmit(), buildInviteUrl(), generateInviteToken(), hashInviteToken(), ADR-0033

### Community 28 - "Kho Nhà Project Decision Log"
Cohesion: 0.11
Nodes (18): 1. Product scope, 2. Architecture and platform, 3. Database, 4. Security and authorization, 5. Weak network, 6. Frontend and UI, 7. Infrastructure, deploy, backups, 8. Testing and monitoring (+10 more)

### Community 29 - "use-taxonomy.ts"
Cohesion: 0.20
Nodes (12): LocationManager(), closeModal(), handleModalSubmit(), LocationManagerProps, IconPicker(), taxonomyKeys, useArchiveLocation(), useCreateLocation() (+4 more)

### Community 30 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 31 - "barcode-scanner.ts"
Cohesion: 0.14
Nodes (9): BARCODE_FORMATS, BarcodeDetectorConstructor, BarcodeFormat, BarcodeScanner, createBarcodeScanner(), isBarcodeDetectorSupported(), isBarcodeFormat(), NativeBarcodeDetector (+1 more)

### Community 32 - "person-manager.tsx"
Cohesion: 0.14
Nodes (12): HouseholdMemberOption, PersonManager(), closeModal(), handleModalSubmit(), PersonManagerProps, useArchivePerson(), useCreatePerson(), usePersons() (+4 more)

### Community 33 - "Kho Nhà"
Cohesion: 0.29
Nodes (7): Codebase intelligence, Documentation, Kho Nhà, Milestone summary, Quick links, Status, Tech stack

### Community 34 - "AGENTS.md — Kho Nhà"
Cohesion: 0.12
Nodes (16): AGENTS.md — Kho Nhà, Codebase Intelligence & Graph Navigation, Commands, Decision Records (ADRs), Git Conventions, Language Conventions, Project Invariants, Quality and Security (+8 more)

### Community 35 - "📱 Cẩm Nang Sử Dụng "Kho Nhà" (Dành Cho Cả Gia Đình)"
Cohesion: 0.14
Nodes (14): 1. Cài đặt ứng dụng lên màn hình chính (Dùng như Zalo, Facebook), 2. Đăng nhập lần đầu (Không cần nhớ mật khẩu!), 3. Làm quen với 5 mục chính ở dưới đáy màn hình, 💡 3 Mẹo Nhỏ Giúp Dễ Dùng Hơn, 4. Các việc bạn làm hàng ngày (Chỉ cần 1 chạm), 5. Hướng dẫn mời người thân trong nhà vào dùng chung, 📱 Cẩm Nang Sử Dụng "Kho Nhà" (Dành Cho Cả Gia Đình), 👉 Dành cho iPhone / iPad (Trình duyệt Safari) (+6 more)

### Community 36 - "steps"
Cohesion: 0.13
Nodes (14): runs-on, steps, jobs, generate-lockfile, name, on, workflow_dispatch, permissions (+6 more)

### Community 37 - "App"
Cohesion: 0.25
Nodes (6): App(), UndoRoot(), HouseholdProvider(), UndoProvider(), requestPersistentStorage(), rootElement

### Community 38 - "NativeDialog"
Cohesion: 0.20
Nodes (13): Decision, NativeDialog(), handleCancel(), handleClose(), ShoppingItemPurchaseDialog(), ShoppingItemPurchaseDialogProps, ShoppingPurchaseEntry, ShoppingModeProgress (+5 more)

### Community 39 - "2. Component State Matrices"
Cohesion: 0.15
Nodes (13): 1. Three-Layer Token Architecture, 2. Component State Matrices, 3. Responsive Breakpoints, Core Component & Ergonomic Tokens, Design System — Kho Nhà, Direction, Key Semantic Color Tokens & Verified Contrast (WCAG 2.2 AA), Navigation Item (5-Tab Bottom Bar & Desktop Sidebar) (+5 more)

### Community 40 - "0012. Authentication with 6-digit email OTP and Google via Resend SMTP"
Cohesion: 0.18
Nodes (11): 0012. Authentication with 6-digit email OTP and Google via Resend SMTP, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Email + 6-digit OTP (primary) and Google (secondary), sent via Resend (selected), Option B: Email magic links (+3 more)

### Community 41 - "0040. Roles of the 5 UI skills and v1.0 design principles"
Cohesion: 0.18
Nodes (11): 0040. Roles of the 5 UI skills and v1.0 design principles, 1. Roles of the 5 UI skills (use all five together for their strengths), 2. `DESIGN.md` ownership and workflow order, 3. Kho Nhà v1.0 design principles, Consequences, Considered options, Context, Decision (+3 more)

### Community 42 - "vite.config.ts"
Cohesion: 0.18
Nodes (9): ADR-0045, @tailwindcss/vite@^4.0.9, vite@^6.2.0, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^4.3.4, @tailwindcss/vite, vite, vite-plugin-pwa (+1 more)

### Community 43 - "service-worker.ts"
Cohesion: 0.20
Nodes (9): workbox-core@^7.4.1, workbox-precaching@^7.4.1, workbox-routing@^7.4.1, workbox-core, workbox-precaching, workbox-routing, getSafeTargetUrl(), parsePushPayload() (+1 more)

### Community 44 - "statistics-view.tsx"
Cohesion: 0.33
Nodes (9): StatsScreen(), StatisticsRange, StatisticsView(), useStatistics(), calculateAverageMonthlySpending(), calculatePercentage(), formatMonthLabel(), formatVnd() (+1 more)

### Community 45 - "0004. Multi-household tenancy and RLS authorization"
Cohesion: 0.20
Nodes (10): 0004. Multi-household tenancy and RLS authorization, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Shared tables with `household_id` + RLS + `has_role()` (selected), Option B: Separate schema or database per household (+2 more)

### Community 46 - "0005. Database design conventions"
Cohesion: 0.20
Nodes (10): 0005. Database design conventions, Consequences, Considered options, Context, Decision, Option A: UUID + audit columns + `archived_at` + `BIGINT` (selected), Option B: Auto-incrementing `BIGSERIAL` / `INTEGER` PKs, Option C: Hard delete (`DELETE ... CASCADE`) (+2 more)

### Community 47 - "0009. Manage lots and expiry dates (including period after opening)"
Cohesion: 0.20
Nodes (10): 0009. Manage lots and expiry dates (including period after opening), Consequences, Considered options, Context, Decision, Implementation notes, Option A: Always use `stock_lots` for every item (selected), Option B: Create lots only when `track_expiry = true` (+2 more)

### Community 48 - "0010. Change stock only through atomic Postgres functions"
Cohesion: 0.20
Nodes (10): 0010. Change stock only through atomic Postgres functions, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Atomic Postgres functions + `stock_movements` ledger (selected), Option B: Direct client writes via PostgREST / Supabase JS (+2 more)

### Community 49 - "0011. Weak-network strategy (mutation queue, not full offline)"
Cohesion: 0.20
Nodes (10): 0011. Weak-network strategy (mutation queue, not full offline), Consequences, Considered options, Context, Decision, Implementation notes, Option A: IndexedDB cache + snapshot RPC + delta queue with `client_op_id` (selected), Option B: Full offline sync engine / CRDT (e.g., PowerSync, ElectricSQL, Automerge) (+2 more)

### Community 50 - "0013. Invite mechanism with random tokens stored only as SHA-256 hashes"
Cohesion: 0.20
Nodes (10): 0013. Invite mechanism with random tokens stored only as SHA-256 hashes, Consequences, Considered options, Context, Decision, Implementation notes, Option A: 32-byte token, SHA-256 hash only + expiry + max_uses + rate limit (selected), Option B: Store plaintext tokens directly in the database (+2 more)

### Community 51 - "0017. Client-side WebP image compression and private bucket storage"
Cohesion: 0.20
Nodes (10): 0017. Client-side WebP image compression and private bucket storage, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Client-side WebP compression + private bucket + path-prefix policies (selected), Option B: Upload originals and compress via server/Edge Function or Image Transformation (+2 more)

### Community 52 - "0018. Use Supabase Realtime for the shopping list"
Cohesion: 0.20
Nodes (10): 0018. Use Supabase Realtime for the shopping list, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Supabase Realtime scoped to `shopping_list_items` (selected), Option B: Periodic polling (e.g., every 5–10 seconds) (+2 more)

### Community 53 - "0019. Daily web push digest via `pg_cron` and Edge Function"
Cohesion: 0.20
Nodes (10): 0019. Daily web push digest via `pg_cron` and Edge Function, Consequences, Considered options, Context, Decision, Implementation notes, Option A: Daily web push digest via `pg_cron` + Edge Function (selected), Option B: Immediate push on every event (+2 more)

### Community 54 - "0021. Separate staging/production environments and CI/CD workflow"
Cohesion: 0.20
Nodes (10): 0021. Separate staging/production environments and CI/CD workflow, Consequences, Considered options, Context, Decision, Implementation notes, Option A: `staging` + `production` + migrations in repo + manual approval for prod (selected), Option B: Use a single Supabase project (+2 more)

### Community 55 - "0022. Nightly database backups with `supabase db dump` and `age` encryption"
Cohesion: 0.20
Nodes (10): 0022. Nightly database backups with `supabase db dump` and `age` encryption, Consequences, Considered options, Context, Decision, Implementation notes, Option A: `supabase db dump` + `age` encryption + Cloudflare R2/artifacts (selected), Option B: Upgrade to Supabase Pro upfront (~$25/month) for built-in backups (+2 more)

### Community 56 - "0042. Adopt English technical name `homestock`"
Cohesion: 0.20
Nodes (10): 0042. Adopt English technical name `homestock`, Consequences, Considered options, Context, Decision, Option A: `homestock` (selected), Option B: Keep `khonha` (rejected), Option C: `kho-nha` (rejected) (+2 more)

### Community 57 - "0044. Offline queue drop rules and device-local sign-out"
Cohesion: 0.20
Nodes (10): 0044. Offline queue drop rules and device-local sign-out, Consequences, Considered options, Context, Decision, Option A: Local scope, queue cleared only by a user-initiated sign-out (selected), Option B: Clear the queue on every `SIGNED_OUT` event, Option C: Global sign-out scope (+2 more)

### Community 59 - "0001. Record architecture decisions with ADRs"
Cohesion: 0.22
Nodes (9): 0001. Record architecture decisions with ADRs, Consequences, Considered options, Context, Decision, Option A: Dedicated ADR folder in the repo (selected), Option B: Put all rationale in `PRODUCT_SPEC.md`, Option C: Store on a wiki or external notes (+1 more)

### Community 60 - "0002. Build the app as a PWA instead of a native app"
Cohesion: 0.22
Nodes (9): 0002. Build the app as a PWA instead of a native app, Consequences, Considered options, Context, Decision, Option A: PWA (selected), Option B: Native apps (Swift/Kotlin), Option C: Cross-platform wrapper (Capacitor / React Native) (+1 more)

### Community 61 - "0003. Use Supabase as the backend instead of a custom API server"
Cohesion: 0.22
Nodes (9): 0003. Use Supabase as the backend instead of a custom API server, Consequences, Considered options, Context, Decision, Option A: Supabase (selected), Option B: Custom API server (Node.js/Go + Postgres), Option C: Firebase (Firestore) (+1 more)

### Community 62 - "0006. Classify items along 3 independent dimensions"
Cohesion: 0.22
Nodes (9): 0006. Classify items along 3 independent dimensions, Consequences, Considered options, Context, Decision, Option A: 3 independent dimensions (selected), Option B: A single classification tree (mixing rooms and item types), Option C: Free-form tag system (+1 more)

### Community 63 - "0014. Frontend tech stack"
Cohesion: 0.22
Nodes (9): 0014. Frontend tech stack, Consequences, Considered options, Context, Decision, Option A: React + Vite + TanStack + shadcn/ui + RHF/Zod + i18next (selected), Option B: Next.js / SSR meta-framework, Option C: Less common UI framework or heavy component suite (MUI/Ant Design) (+1 more)

### Community 64 - "0015. PWA bundling with `vite-plugin-pwa` in `injectManifest` mode"
Cohesion: 0.22
Nodes (9): 0015. PWA bundling with `vite-plugin-pwa` in `injectManifest` mode, Consequences, Considered options, Context, Decision, Option A: `vite-plugin-pwa` in `injectManifest` mode (selected), Option B: `vite-plugin-pwa` in `generateSW` mode, Option C: Hand-written service worker without Workbox (+1 more)

### Community 65 - "0016. Barcode scanning with the `barcode-detector` polyfill"
Cohesion: 0.22
Nodes (9): 0016. Barcode scanning with the `barcode-detector` polyfill, Consequences, Considered options, Context, Decision, Option A: `barcode-detector` polyfill (selected), Option B: Pure-JS scanner on all browsers (ignoring the native API), Option C: Skip barcode scanning on iOS (+1 more)

### Community 66 - "0023. Multi-layer testing strategy (Vitest, Playwright, pgTAP)"
Cohesion: 0.22
Nodes (9): 0023. Multi-layer testing strategy (Vitest, Playwright, pgTAP), Consequences, Considered options, Context, Decision, Option A: Vitest + Testing Library + Playwright (Chromium & WebKit) + pgTAP (selected), Option B: UI / E2E tests on Chromium only, Option C: Manual testing on staging before releases (+1 more)

### Community 67 - "0024. Runtime error monitoring with Sentry free tier"
Cohesion: 0.22
Nodes (9): 0024. Runtime error monitoring with Sentry free tier, Consequences, Considered options, Context, Decision, Option A: Sentry free tier (selected), Option B: Rely only on manual family feedback or console logs, Option C: Self-hosted error tracking (self-hosted Sentry / GlitchTip) (+1 more)

### Community 68 - "0026. Choose JavaScript package manager (`pnpm`)"
Cohesion: 0.22
Nodes (9): 0026. Choose JavaScript package manager (`pnpm`), Consequences, Considered options, Context, Decision, Option A: `pnpm` (chosen), Option B: `npm`, Option C: `bun` (+1 more)

### Community 69 - "0028. Choose lint and format tooling (ESLint + Prettier)"
Cohesion: 0.22
Nodes (9): 0028. Choose lint and format tooling (ESLint + Prettier), Consequences, Considered options, Context, Decision, Option A: ESLint + Prettier (chosen), Option B: Biome, Option C: Oxlint + Prettier (+1 more)

### Community 70 - "0029. Pin Node.js LTS version for development and CI"
Cohesion: 0.22
Nodes (9): 0029. Pin Node.js LTS version for development and CI, Consequences, Considered options, Context, Decision, Option A: Pin a single Node.js LTS via `.nvmrc` + `engines` (chosen), Option B: Always use the latest Current release, Option C: Do not pin a version (use each environment's default) (+1 more)

### Community 71 - "0030. Finalize product name Kho Nhà and domain `khonha.app`"
Cohesion: 0.22
Nodes (9): 0030. Finalize product name Kho Nhà and domain `khonha.app`, Consequences, Considered options, Context, Decision, Option A: `khonha.app` via Cloudflare Registrar (selected), Option B: `khonha.me` via GitHub Student Pack, Option C: Keep using a temporary name and `*.pages.dev` (+1 more)

### Community 72 - "0031. Do not support private items in v1.0"
Cohesion: 0.22
Nodes (9): 0031. Do not support private items in v1.0, Consequences, Considered options, Context, Decision, Option A: Keep household as the trust boundary, no placeholder columns (selected), Option B: Add a private scope/owner column in v1.0, Option C: Add an unused `visibility` column ahead of time (+1 more)

### Community 73 - "0033. `admin` permissions, concurrency locking, and invite rate limits in Postgres"
Cohesion: 0.22
Nodes (9): 0033. `admin` permissions, concurrency locking, and invite rate limits in Postgres, Consequences, Considered options, Context, Decision, Option A: Rate limit in Postgres (`invite_attempts`) + `FOR UPDATE` (selected), Option B: Rate limit in an Edge Function or Cloudflare rule, Option C: Let `admin` create `admin` invites and remove other `admin`s (+1 more)

### Community 74 - "0036. Nightly database backup scope to Cloudflare R2"
Cohesion: 0.22
Nodes (9): 0036. Nightly database backup scope to Cloudflare R2, Consequences, Considered options, Context, Decision, Option A: Cloudflare R2 + 3-file dump with `auth` + `age` encryption + skip images (selected), Option B: Store backups in GitHub Actions artifacts, Option C: Sync the Storage image bucket to R2 in v1.0 (+1 more)

### Community 75 - "0037. Household and account deletion mechanism"
Cohesion: 0.22
Nodes (9): 0037. Household and account deletion mechanism, Consequences, Considered options, Context, Decision, Option A: 30-day soft-delete for households + `SET NULL` for history on account deletion (selected), Option B: Hard-delete households immediately, Option C: `ON DELETE CASCADE` or `RESTRICT` on audit columns (+1 more)

### Community 76 - "0039. Persistent browser storage for the pending-operations queue"
Cohesion: 0.22
Nodes (9): 0039. Persistent browser storage for the pending-operations queue, Consequences, Considered options, Context, Decision, Option A: Call `storage.persist()` + always show pending count + warn past 24 hours (selected), Option B: Build local push reminders or an advanced background sync engine, Option C: Hide the count of long-pending operations (+1 more)

### Community 77 - "0041. Use English for developer artifacts"
Cohesion: 0.22
Nodes (9): 0041. Use English for developer artifacts, Consequences, Considered options, Context, Decision, Option A: English for developer artifacts, Vietnamese for app content (selected), Option B: Keep Vietnamese docs (rejected), Option C: Maintain bilingual docs (rejected) (+1 more)

### Community 78 - "0043. Cloud-only development and verification"
Cohesion: 0.22
Nodes (9): 0043. Cloud-only development and verification, Consequences, Considered options, Context, Decision, Option A: Cloud-only verification via GitHub Actions, BrowserStack, and Cloudflare Pages (selected), Option B: Local Docker and headless testing, Option C: Develop entirely inside GitHub Codespaces (+1 more)

### Community 79 - "3. Main data flows"
Cohesion: 0.22
Nodes (9): 1. Core components, 2. Architecture diagram, 3.1. Stock mutations via RPC, 3.2. App launch and queue replay on weak networks, 3.3. Daily web push digest, 3.4. Joining a household via invite, 3. Main data flows, 4. Trust boundaries (+1 more)

### Community 80 - "BrowserStack Real-Device Smoke Test Protocol & Results"
Cohesion: 0.22
Nodes (9): Automated checks (`browserstack-smoke.spec.ts`), BrowserStack Capabilities, BrowserStack Real-Device Smoke Test Protocol & Results, Known Caveats Before First Run, Manual real-device checks (BrowserStack Live), Required Environment Variables, Results Log, Target Platforms (+1 more)

### Community 81 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, format, format:check, lint, test:e2e, test:unit (+1 more)

### Community 82 - "0045. Upgrade Vitest to 5.1.2 for secure unit testing"
Cohesion: 0.22
Nodes (9): 0045. Upgrade Vitest to 5.1.2 for secure unit testing, Consequences, Considered options, Context, Decision, Option A: Vitest 5.1.2 (selected), Option B: Minimum secure Vitest 4.1.11, Option C: Upgrade Vite and adjacent tooling speculatively (+1 more)

### Community 83 - "NNNN. Short title of the decision"
Cohesion: 0.25
Nodes (8): Consequences, Considered options, Context, Decision, NNNN. Short title of the decision, Option A: <Selected option name>, Option B: <Rejected option name>, Related

### Community 84 - "0007. Copy template sets into each household instead of sharing them"
Cohesion: 0.25
Nodes (8): 0007. Copy template sets into each household instead of sharing them, Consequences, Considered options, Context, Decision, Option A: Copy templates per household (selected), Option B: Share one global set of `categories` / `locations`, Related

### Community 85 - "0008. Count stock quantities as integer packages"
Cohesion: 0.25
Nodes (8): 0008. Count stock quantities as integer packages, Consequences, Considered options, Context, Decision, Option A: Integer package counts (selected), Option B: Floating-point / continuous weight or volume tracking (ml, g, %), Related

### Community 86 - "0020. Host frontend on Cloudflare Pages instead of GitHub Pages"
Cohesion: 0.25
Nodes (8): 0020. Host frontend on Cloudflare Pages instead of GitHub Pages, Consequences, Considered options, Context, Decision, Option A: Cloudflare Pages (selected), Option B: GitHub Pages, Related

### Community 87 - "0025. Require a custom domain before family rollout"
Cohesion: 0.25
Nodes (8): 0025. Require a custom domain before family rollout, Consequences, Considered options, Context, Decision, Option A: Finalize a stable custom domain before family rollout (selected), Option B: Start on Cloudflare's temporary `*.pages.dev` domain and switch later, Related

### Community 88 - "0027. Single-app repository layout instead of a monorepo"
Cohesion: 0.25
Nodes (8): 0027. Single-app repository layout instead of a monorepo, Consequences, Considered options, Context, Decision, Option A: Single app (`src/` + `supabase/`) (chosen), Option B: Monorepo (workspaces + Turborepo), Related

### Community 89 - "0032. Scope `UNIQUE` constraints by household"
Cohesion: 0.25
Nodes (8): 0032. Scope `UNIQUE` constraints by household, Consequences, Considered options, Context, Decision, Option A: Lead with `household_id` and filter `archived_at IS NULL` for barcodes (selected), Option B: Keep global `UNIQUE (client_op_id)` and `UNIQUE (item_id)`, Related

### Community 90 - "0034. Protect sensitive `items` columns with column-level GRANTs"
Cohesion: 0.25
Nodes (8): 0034. Protect sensitive `items` columns with column-level GRANTs, Consequences, Considered options, Context, Decision, Option A: Column-level `GRANT UPDATE` + `version` trigger (selected), Option B: Block all direct `UPDATE` on `items` and force RPCs, Related

### Community 91 - "0035. Detailed rules for stock, shopping, snapshot, and notifications"
Cohesion: 0.25
Nodes (8): 0035. Detailed rules for stock, shopping, snapshot, and notifications, Consequences, Considered options, Context, Decision, Option A: Simple edge-case rules with immutable historical data (selected), Option B: Recompute open lots, clear `manual` rows, or include `sent_on` in `notification_log` unique key, Related

### Community 92 - "0038. v1.0 scope cuts (`avatar_path` and multi-currency)"
Cohesion: 0.25
Nodes (8): 0038. v1.0 scope cuts (`avatar_path` and multi-currency), Consequences, Considered options, Context, Decision, Option A: Drop `avatar_path`, keep `currency = 'VND'` column but lock it in UI (selected), Option B: Keep `profiles.avatar_path` and support currency selection in v1.0, Related

### Community 93 - "0046. Self-hosted typography and layout-matched loading skeletons"
Cohesion: 0.25
Nodes (8): 0046. Self-hosted typography and layout-matched loading skeletons, Consequences, Considered options, Context, Decision, Option A: Bundle local font assets and shared skeleton components (selected), Option B: Keep platform fallbacks and centered spinners, Related

### Community 94 - "Cloudflare Pages Deployment Guide"
Cohesion: 0.29
Nodes (7): Branch Rules, Build Configuration, Cloudflare Pages Deployment Guide, Environment Variables, Post-deploy checklist, Related, Security and Cache Headers Verification

### Community 95 - "image-picker.tsx"
Cohesion: 0.32
Nodes (4): ImagePicker(), ImagePickerProps, signedUrlCache, useItemImage()

### Community 96 - "Product Context: Kho Nhà"
Cohesion: 0.33
Nodes (6): Core Jobs To Be Done, Out of Scope for v1.0, Product Context: Kho Nhà, Summary, Surface Mode & Principles, Target Users

### Community 97 - "auth-validation.ts"
Cohesion: 0.23
Nodes (13): AuthAction, authReducer(), AuthStage, AuthState, emailFormSchema, EmailFormValues, emailSchema, initialAuthState (+5 more)

### Community 98 - "2. Still open"
Cohesion: 0.40
Nodes (5): 1. Resolved, 2. Still open, Milestone verification checks (Completed), Open questions and pending decisions, User actions

### Community 99 - "vitest"
Cohesion: 0.40
Nodes (4): @testing-library/jest-dom@^6.6.3, @testing-library/react@^16.2.0, @testing-library/jest-dom, @testing-library/react

### Community 100 - "tsconfig.json"
Cohesion: 0.40
Nodes (4): compilerOptions, paths, files, references

### Community 101 - "@playwright/test"
Cohesion: 0.29
Nodes (4): @playwright/test@^1.50.1, @playwright/test, NAV_TABS, WebAppManifest

### Community 103 - "eslint.config.js"
Cohesion: 0.15
Nodes (12): @eslint/js@^9.21.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^5.2.0, eslint-plugin-react-refresh@^0.4.19, @tanstack/eslint-plugin-query@^5.66.0, typescript-eslint@^8.25.0, @eslint/js, eslint-plugin-jsx-a11y (+4 more)

### Community 104 - "needs-attention-view.tsx"
Cohesion: 0.27
Nodes (9): NeedsAttentionView(), formatDate(), ItemDetailDialog(), useNeedsAttention(), invalidateShoppingCaches(), shoppingListKey(), useAddShoppingItem(), useResolveShoppingItem() (+1 more)

### Community 105 - "use-shopping-list.ts"
Cohesion: 0.31
Nodes (8): ShoppingItemRowProps, getItemMetadata(), ItemRow, mergeItemMetadata(), ShoppingListItem, ShoppingListRow, useShoppingList(), Database

### Community 106 - "0047. Lighthouse CI gate for production builds"
Cohesion: 0.22
Nodes (9): 0047. Lighthouse CI gate for production builds, Consequences, Considered options, Context, Decision, Option A: Pinned `@lhci/cli` via `pnpm dlx` in the build job (selected), Option B: Add `@lhci/cli` to `devDependencies`, Option C: Separate GitHub Actions workflow or job for Lighthouse (+1 more)

### Community 107 - "0048. Native dialog element for modal views"
Cohesion: 0.25
Nodes (8): 0048. Native dialog element for modal views, Consequences, Considered options, Context, Option A: Native `<dialog>` via shared `NativeDialog` wrapper (selected), Option B: Third-party headless dialog library (Radix UI / Headless UI), Option C: Retain custom `div` overlays with manual `z-index` stacking, Related

### Community 108 - "taxonomy-icons.tsx"
Cohesion: 0.25
Nodes (7): CATEGORY_ICON_OPTIONS, ICON_MAP, IconOption, IconPickerProps, LOCATION_ICON_OPTIONS, TaxonomyIcon(), TaxonomyIconProps

### Community 109 - "useAuth"
Cohesion: 0.33
Nodes (4): JoinScreen(), JoinInviteView(), mapErrorCodeToKey(), useAuth()

### Community 110 - "privacy-policy-view.tsx"
Cohesion: 0.40
Nodes (3): PrivacyPolicyScreen(), PrivacyPolicyView(), PrivacyPolicyViewProps

## Knowledge Gaps
- **8 isolated node(s):** `ADR-0012`, `ADR-0033`, `ADR-0013`, `ADR-0033`, `ADR-0033` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 897 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0048. Native dialog element for modal views` connect `0048. Native dialog element for modal views` to `adr/README.md`, `NativeDialog`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **What connects `ADR-0012`, `ADR-0033`, `ADR-0013` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `adr/README.md` be split into smaller, more focused modules?**
  _Cohesion score 0.142018779342723 - nodes in this community are weakly interconnected._
- **Why does `NativeDialog()` connect `NativeDialog` to `person-manager.tsx`, `item-detail-dialog.tsx`, `needs-attention-view.tsx`, `getErrorMessageKey`, `category-manager.tsx`, `react`, `cn`, `use-item-mutations.ts`, `use-taxonomy.ts`?**
  _High betweenness centrality (0.166) - this node is a cross-community bridge._
- **Should `offline-sync-context.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08326530612244898 - nodes in this community are weakly interconnected._
- **Why does `Decision` connect `NativeDialog` to `0048. Native dialog element for modal views`?**
  _High betweenness centrality (0.161) - this node is a cross-community bridge._
- **Should `with` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._