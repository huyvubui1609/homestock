# 0017. Client-side WebP image compression and private bucket storage

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Users photograph items directly from their phones; original photos are often several MB. Supabase Storage's free plan provides only 1 GB total. At the same time, photos of household items are private to each household and must not be publicly accessible via guessable URLs.

## Decision

Process and store images with these rules:

- **Client-side compression:** before uploading, compress images on the device to **WebP**, targeting about **100 KB/image**. With the 1 GB free Storage quota, the system can hold roughly 10,000 images.
- **Private bucket:** do not enable public access on the image bucket.
- **Path convention:** `{household_id}/{item_id}.webp`.
- **Storage permissions:** write `storage.objects` policies that check membership (and the required role for writes/deletes) using the path's `household_id` prefix.

## Considered options

### Option A: Client-side WebP compression + private bucket + path-prefix policies (selected)
- **Pros:** saves mobile bandwidth on weak networks, maximizes the 1 GB free quota, needs no image-processing server, and enforces per-household isolation.
- **Cons:** compression on older phones can take a moment; images must use signed URLs or authenticated SDK fetches instead of public `<img src="https://...">` URLs.

### Option B: Upload originals and compress via server/Edge Function or Image Transformation
- **Pros:** less image-processing logic on the client.
- **Cons:** wastes mobile upload bandwidth, quickly consumes storage/transformation quotas, and raises operating costs.

### Option C: Public bucket with UUID filenames
- **Pros:** browsers cache and display URLs directly without signing.
- **Cons:** anyone with the URL can view images without signing in, violating multi-household privacy.

## Consequences

- **Positive:** zero storage cost for a long time, fast image loads while browsing inventory, and image protection aligned with database isolation.
- **Negative:** offline photo uploads/retries must be handled when users take photos without signal, plus a fallback for older browsers that cannot encode WebP.
- **Risks:** overwriting the same `{household_id}/{item_id}.webp` path can hit stale browser caches unless paired with a version/`updated_at` query parameter or proper `cache-control`.

## Related

- Product specification: [PRODUCT_SPEC.md](../PRODUCT_SPEC.md) (sections 5, 7)
- Multi-tenancy and RLS: [0004-multi-household-tenancy-and-rls.md](./0004-multi-household-tenancy-and-rls.md)
- Supplemented by: [ADR 0036](./0036-backup-scope.md), [ADR 0037](./0037-account-and-household-deletion.md)

## Implementation notes

Added from [review 2026-12-30](../reviews/2026-12-30-supabase-security-review.md):
- Configure limits on `storage.buckets`: `file_size_limit` (for example `524288` bytes = 512 KB) and `allowed_mime_types = ARRAY['image/webp']` so clients cannot bypass compression ([SEC-04](../reviews/2026-12-30-supabase-security-review.md#sec-04)).
- In `storage.objects` policies, validate `name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'` before casting `::uuid` (prevents `22P02` errors and path traversal). Overwriting images (`upsert: true`) requires all 3 policies: `SELECT`, `INSERT`, and `UPDATE` (`USING` + `WITH CHECK`).
