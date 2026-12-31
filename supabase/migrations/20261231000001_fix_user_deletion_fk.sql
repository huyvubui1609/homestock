-- Let account deletion succeed when the user authored items, purchases, or stock
-- movements (ADR 0037 decision 2, review finding DB-02).
-- created_by was NOT NULL with the default NO ACTION rule, which blocked DELETE on
-- auth.users. SET NULL needs a nullable column, so NOT NULL is dropped as well.
-- Accepted side effect: SET NULL is an UPDATE, so items_update_version raises
-- version and updated_at on every item the deleted user created. Another
-- member's edit that still carries the older version then gets one conflict.
-- Depends on 20261230000003_inventory_schema.sql.

ALTER TABLE public.items
  ALTER COLUMN created_by DROP NOT NULL,
  DROP CONSTRAINT items_created_by_fkey,
  ADD CONSTRAINT items_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.purchases
  ALTER COLUMN created_by DROP NOT NULL,
  DROP CONSTRAINT purchases_created_by_fkey,
  ADD CONSTRAINT purchases_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.stock_movements
  ALTER COLUMN created_by DROP NOT NULL,
  DROP CONSTRAINT stock_movements_created_by_fkey,
  ADD CONSTRAINT stock_movements_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX items_created_by_idx
  ON public.items (created_by)
  WHERE created_by IS NOT NULL;

CREATE INDEX purchases_created_by_idx
  ON public.purchases (created_by)
  WHERE created_by IS NOT NULL;

CREATE INDEX stock_movements_created_by_idx
  ON public.stock_movements (created_by)
  WHERE created_by IS NOT NULL;
