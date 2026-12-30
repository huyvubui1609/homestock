-- Inventory schema and atomic stock RPCs for homestock (Kho Nhà).
-- Depends on 20261230000002_accounts_and_households.sql.

ALTER TABLE public.households
  ADD COLUMN IF NOT EXISTS digest_hour smallint NOT NULL DEFAULT 8
  CHECK (digest_hour BETWEEN 0 AND 23);

CREATE TABLE public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  name text NOT NULL,
  brand text,
  size_value numeric,
  size_unit text,
  unit_label text NOT NULL,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_quantity integer CHECK (min_quantity IS NULL OR min_quantity >= 0),
  restock_to integer CHECK (restock_to IS NULL OR restock_to >= 0),
  track_expiry boolean NOT NULL DEFAULT false,
  pao_days integer CHECK (pao_days IS NULL OR pao_days > 0),
  barcode text,
  image_path text,
  note text,
  version integer NOT NULL DEFAULT 1,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  CONSTRAINT items_restock_to_greater_than_min_check
    CHECK (restock_to IS NULL OR restock_to > min_quantity),
  CONSTRAINT items_household_id_key UNIQUE (household_id, id),
  CONSTRAINT items_household_category_fk
    FOREIGN KEY (household_id, category_id)
    REFERENCES public.categories(household_id, id),
  CONSTRAINT items_household_location_fk
    FOREIGN KEY (household_id, location_id)
    REFERENCES public.locations(household_id, id)
);

CREATE TABLE public.item_persons (
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.persons(id) ON DELETE CASCADE,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, person_id),
  CONSTRAINT item_persons_household_item_fk
    FOREIGN KEY (household_id, item_id)
    REFERENCES public.items(household_id, id)
    ON DELETE CASCADE,
  CONSTRAINT item_persons_household_person_fk
    FOREIGN KEY (household_id, person_id)
    REFERENCES public.persons(household_id, id)
    ON DELETE CASCADE
);

CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  total_paid bigint CHECK (total_paid IS NULL OR total_paid >= 0),
  purchased_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  CONSTRAINT purchases_household_id_key UNIQUE (household_id, id),
  CONSTRAINT purchases_household_store_fk
    FOREIGN KEY (household_id, store_id)
    REFERENCES public.stores(household_id, id)
);

CREATE TABLE public.stock_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  expiry_date date,
  opened_at timestamptz,
  effective_expiry date,
  brand text,
  size_value numeric,
  size_unit text,
  unit_price bigint CHECK (unit_price IS NULL OR unit_price >= 0),
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE SET NULL,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stock_lots_household_id_key UNIQUE (household_id, id),
  CONSTRAINT stock_lots_household_item_fk
    FOREIGN KEY (household_id, item_id)
    REFERENCES public.items(household_id, id)
    ON DELETE CASCADE,
  CONSTRAINT stock_lots_household_store_fk
    FOREIGN KEY (household_id, store_id)
    REFERENCES public.stores(household_id, id),
  CONSTRAINT stock_lots_household_purchase_fk
    FOREIGN KEY (household_id, purchase_id)
    REFERENCES public.purchases(household_id, id)
);

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  lot_id uuid REFERENCES public.stock_lots(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('purchase', 'consume', 'open', 'discard', 'adjust', 'undo')),
  delta integer NOT NULL,
  reason text,
  reverts_id uuid REFERENCES public.stock_movements(id) ON DELETE SET NULL,
  client_op_id uuid NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stock_movements_household_id_key UNIQUE (household_id, id),
  CONSTRAINT stock_movements_hh_client_op_key
    UNIQUE (household_id, client_op_id),
  CONSTRAINT stock_movements_delta_check CHECK (
    (type = 'purchase' AND delta > 0) OR
    (type = 'consume' AND delta < 0) OR
    (type = 'open' AND delta = 0) OR
    (type = 'discard' AND delta < 0) OR
    (type IN ('adjust', 'undo'))
  ),
  CONSTRAINT stock_movements_household_item_fk
    FOREIGN KEY (household_id, item_id)
    REFERENCES public.items(household_id, id)
    ON DELETE CASCADE,
  CONSTRAINT stock_movements_household_lot_fk
    FOREIGN KEY (household_id, lot_id)
    REFERENCES public.stock_lots(household_id, id)
);

CREATE UNIQUE INDEX items_hh_barcode_active_key
  ON public.items (household_id, barcode)
  WHERE barcode IS NOT NULL AND archived_at IS NULL;

CREATE INDEX idx_stock_lots_effective_expiry
  ON public.stock_lots (household_id, effective_expiry)
  WHERE quantity > 0 AND effective_expiry IS NOT NULL;

CREATE INDEX stock_movements_household_item_occurred_idx
  ON public.stock_movements (household_id, item_id, occurred_at DESC);

CREATE INDEX items_household_category_idx
  ON public.items (household_id, category_id);

CREATE INDEX items_household_location_idx
  ON public.items (household_id, location_id);

CREATE INDEX item_persons_household_person_idx
  ON public.item_persons (household_id, person_id);

CREATE INDEX stock_lots_household_item_idx
  ON public.stock_lots (household_id, item_id);

CREATE INDEX stock_lots_household_store_idx
  ON public.stock_lots (household_id, store_id)
  WHERE store_id IS NOT NULL;

CREATE INDEX purchases_household_store_idx
  ON public.purchases (household_id, store_id)
  WHERE store_id IS NOT NULL;

CREATE UNIQUE INDEX stock_movements_hh_reverts_key
  ON public.stock_movements (household_id, reverts_id)
  WHERE reverts_id IS NOT NULL;

-- =============================================================================
-- 2. Update triggers
-- =============================================================================

CREATE OR REPLACE FUNCTION private.update_item_version()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.version := OLD.version + 1;
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.update_item_version() FROM PUBLIC, anon;

CREATE TRIGGER items_update_version
  BEFORE UPDATE ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION private.update_item_version();

CREATE TRIGGER stock_lots_set_updated_at
  BEFORE UPDATE ON public.stock_lots
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- =============================================================================
-- 3. Privileges and RLS
-- =============================================================================

ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.item_persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_persons FORCE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_lots FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements FORCE ROW LEVEL SECURITY;

GRANT UPDATE (digest_hour) ON public.households TO authenticated;

REVOKE ALL ON public.items FROM anon, authenticated;
GRANT SELECT ON public.items TO authenticated;
GRANT INSERT (
  id, household_id, category_id, location_id, name, brand, size_value, size_unit,
  unit_label, min_quantity, restock_to, track_expiry, pao_days, barcode, image_path,
  note, archived_at, created_by
) ON public.items TO authenticated;
REVOKE UPDATE ON public.items FROM authenticated;
GRANT UPDATE (
  name, brand, size_value, size_unit, unit_label, category_id, location_id,
  min_quantity, restock_to, track_expiry, pao_days, barcode, image_path, note, archived_at
) ON public.items TO authenticated;

REVOKE ALL ON public.item_persons FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.item_persons TO authenticated;

REVOKE ALL ON public.purchases FROM anon, authenticated;
GRANT SELECT ON public.purchases TO authenticated;
GRANT INSERT (
  id, household_id, store_id, total_paid, purchased_at, created_by
) ON public.purchases TO authenticated;
GRANT UPDATE (store_id, total_paid, purchased_at) ON public.purchases TO authenticated;

REVOKE ALL ON public.stock_lots FROM anon, authenticated;
GRANT SELECT ON public.stock_lots TO authenticated;

REVOKE ALL ON public.stock_movements FROM anon, authenticated;
GRANT SELECT ON public.stock_movements TO authenticated;

CREATE POLICY items_select ON public.items
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY items_insert ON public.items
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'member'))
    AND created_by = (SELECT auth.uid())
  );

CREATE POLICY items_update ON public.items
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'member')))
  WITH CHECK ((SELECT private.has_role(household_id, 'member')));

CREATE POLICY item_persons_select ON public.item_persons
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY item_persons_insert ON public.item_persons
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_role(household_id, 'member')));

CREATE POLICY item_persons_delete ON public.item_persons
  FOR DELETE TO authenticated
  USING ((SELECT private.has_role(household_id, 'member')));

CREATE POLICY purchases_select ON public.purchases
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY purchases_insert ON public.purchases
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'member'))
    AND created_by = (SELECT auth.uid())
  );

CREATE POLICY purchases_update ON public.purchases
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'member')))
  WITH CHECK ((SELECT private.has_role(household_id, 'member')));

CREATE POLICY stock_lots_select ON public.stock_lots
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY stock_movements_select ON public.stock_movements
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

-- =============================================================================
-- 4. Private item images bucket
-- =============================================================================

INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
) VALUES (
  'item-images',
  'item-images',
  false,
  524288,
  ARRAY['image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY item_images_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'viewer'))
  );

CREATE POLICY item_images_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'member'))
  );

CREATE POLICY item_images_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'member'))
  )
  WITH CHECK (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'member'))
  );

CREATE POLICY item_images_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'item-images'
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    AND (SELECT private.has_role((storage.foldername(name))[1]::uuid, 'member'))
  );

-- =============================================================================
-- 5. Atomic stock RPCs
-- =============================================================================

CREATE OR REPLACE FUNCTION public.stock_purchase(
  p_household_id uuid,
  p_item_id uuid,
  p_quantity integer,
  p_client_op_id uuid,
  p_expiry_date date DEFAULT NULL,
  p_unit_price bigint DEFAULT NULL,
  p_store_id uuid DEFAULT NULL,
  p_purchase_id uuid DEFAULT NULL,
  p_brand text DEFAULT NULL,
  p_size_value numeric DEFAULT NULL,
  p_size_unit text DEFAULT NULL,
  p_purchased_at timestamptz DEFAULT now()
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item public.items%ROWTYPE;
  v_movement public.stock_movements%ROWTYPE;
  v_lot_id uuid;
  v_uid uuid := (SELECT auth.uid());
  v_purchased_at timestamptz := coalesce(p_purchased_at, pg_catalog.now());
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'p_quantity must be positive' USING ERRCODE = '22023';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  IF p_store_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.household_id = p_household_id AND s.id = p_store_id
    ) THEN
      RAISE EXCEPTION 'store not found in household' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  IF p_purchase_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.purchases p
      WHERE p.household_id = p_household_id AND p.id = p_purchase_id
    ) THEN
      INSERT INTO public.purchases (
        id, household_id, store_id, purchased_at, created_by
      ) VALUES (
        p_purchase_id, p_household_id, p_store_id, v_purchased_at, v_uid
      );
    END IF;
  END IF;

  INSERT INTO public.stock_lots (
    household_id, item_id, quantity, expiry_date, effective_expiry,
    brand, size_value, size_unit, unit_price, store_id, purchase_id, purchased_at
  ) VALUES (
    p_household_id, p_item_id, p_quantity, p_expiry_date, p_expiry_date,
    coalesce(p_brand, v_item.brand),
    coalesce(p_size_value, v_item.size_value),
    coalesce(p_size_unit, v_item.size_unit),
    p_unit_price, p_store_id, p_purchase_id, v_purchased_at
  )
  RETURNING id INTO v_lot_id;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, client_op_id,
    occurred_at, created_by
  ) VALUES (
    p_household_id, p_item_id, v_lot_id, 'purchase', p_quantity,
    p_client_op_id, v_purchased_at, v_uid
  )
  RETURNING * INTO v_movement;

  UPDATE public.items
  SET quantity = quantity + p_quantity
  WHERE household_id = p_household_id AND id = p_item_id;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.stock_consume(
  p_household_id uuid,
  p_item_id uuid,
  p_quantity integer,
  p_client_op_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item public.items%ROWTYPE;
  v_movement public.stock_movements%ROWTYPE;
  v_lot public.stock_lots%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
  v_remaining integer;
  v_actual integer := 0;
  v_deduct integer;
  v_lot_id uuid;
  v_reason text;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'p_quantity must be positive' USING ERRCODE = '22023';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  v_remaining := p_quantity;
  FOR v_lot IN
    SELECT sl.*
    FROM public.stock_lots sl
    WHERE sl.household_id = p_household_id
      AND sl.item_id = p_item_id
      AND sl.quantity > 0
    ORDER BY
      CASE WHEN sl.opened_at IS NOT NULL THEN 0 ELSE 1 END,
      sl.effective_expiry ASC NULLS LAST,
      sl.purchased_at ASC,
      sl.id ASC
    FOR UPDATE OF sl
  LOOP
    EXIT WHEN v_remaining = 0;
    v_deduct := LEAST(v_lot.quantity, v_remaining);
    UPDATE public.stock_lots
    SET quantity = quantity - v_deduct
    WHERE id = v_lot.id;
    v_actual := v_actual + v_deduct;
    v_remaining := v_remaining - v_deduct;
    IF v_lot_id IS NULL THEN
      v_lot_id := v_lot.id;
    END IF;
  END LOOP;

  IF v_actual = 0 THEN
    RAISE EXCEPTION 'no available stock to consume' USING ERRCODE = 'P0002';
  END IF;

  IF v_remaining > 0 THEN
    v_reason := format(
      'Requested %s units; available stock was %s, so consumption was clamped.',
      p_quantity,
      v_actual
    );
  ELSE
    v_reason := p_reason;
  END IF;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, reason,
    client_op_id, created_by
  ) VALUES (
    p_household_id, p_item_id, v_lot_id, 'consume', -v_actual,
    v_reason, p_client_op_id, v_uid
  )
  RETURNING * INTO v_movement;

  UPDATE public.items
  SET quantity = GREATEST(quantity - v_actual, 0)
  WHERE household_id = p_household_id AND id = p_item_id;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.stock_open(
  p_household_id uuid,
  p_item_id uuid,
  p_client_op_id uuid,
  p_lot_id uuid DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item public.items%ROWTYPE;
  v_lot public.stock_lots%ROWTYPE;
  v_movement public.stock_movements%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
  v_timezone text;
  v_opened_expiry date;
  v_effective_expiry date;
  v_new_lot_id uuid;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF p_client_op_id IS NULL THEN
    RAISE EXCEPTION 'p_client_op_id is required' USING ERRCODE = '22023';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  IF p_lot_id IS NULL THEN
    SELECT sl.*
    INTO v_lot
    FROM public.stock_lots sl
    WHERE sl.household_id = p_household_id
      AND sl.item_id = p_item_id
      AND sl.quantity > 0
      AND sl.opened_at IS NULL
    ORDER BY sl.purchased_at ASC, sl.created_at ASC, sl.id ASC
    FOR UPDATE;
  ELSE
    SELECT sl.*
    INTO v_lot
    FROM public.stock_lots sl
    WHERE sl.household_id = p_household_id
      AND sl.item_id = p_item_id
      AND sl.id = p_lot_id
      AND sl.quantity > 0
      AND sl.opened_at IS NULL
    FOR UPDATE;
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'unopened lot not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT h.timezone
  INTO v_timezone
  FROM public.households h
  WHERE h.id = p_household_id;

  IF v_item.pao_days IS NOT NULL THEN
    v_opened_expiry :=
      ((pg_catalog.now() AT TIME ZONE v_timezone)::date + v_item.pao_days);
  END IF;

  IF v_lot.expiry_date IS NOT NULL AND v_opened_expiry IS NOT NULL THEN
    v_effective_expiry := LEAST(v_lot.expiry_date, v_opened_expiry);
  ELSE
    v_effective_expiry := coalesce(v_lot.expiry_date, v_opened_expiry);
  END IF;

  IF v_lot.quantity > 1 THEN
    UPDATE public.stock_lots
    SET quantity = quantity - 1
    WHERE id = v_lot.id;

    INSERT INTO public.stock_lots (
      household_id, item_id, quantity, expiry_date, opened_at, effective_expiry,
      brand, size_value, size_unit, unit_price, store_id, purchase_id, purchased_at
    ) VALUES (
      v_lot.household_id, v_lot.item_id, 1, v_lot.expiry_date,
      pg_catalog.now(), v_effective_expiry,
      v_lot.brand, v_lot.size_value, v_lot.size_unit, v_lot.unit_price,
      v_lot.store_id, v_lot.purchase_id, v_lot.purchased_at
    )
    RETURNING id INTO v_new_lot_id;
  ELSE
    UPDATE public.stock_lots
    SET opened_at = pg_catalog.now(), effective_expiry = v_effective_expiry
    WHERE id = v_lot.id;
    v_new_lot_id := v_lot.id;
  END IF;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, client_op_id, created_by
  ) VALUES (
    p_household_id, p_item_id, v_new_lot_id, 'open', 0,
    p_client_op_id, v_uid
  )
  RETURNING * INTO v_movement;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.stock_discard(
  p_household_id uuid,
  p_item_id uuid,
  p_lot_id uuid,
  p_quantity integer,
  p_client_op_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item public.items%ROWTYPE;
  v_lot public.stock_lots%ROWTYPE;
  v_movement public.stock_movements%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'p_quantity must be positive' USING ERRCODE = '22023';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT sl.*
  INTO v_lot
  FROM public.stock_lots sl
  WHERE sl.household_id = p_household_id
    AND sl.item_id = p_item_id
    AND sl.id = p_lot_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'lot not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_lot.quantity < p_quantity THEN
    RAISE EXCEPTION 'discard quantity exceeds lot quantity' USING ERRCODE = '22023';
  END IF;

  UPDATE public.stock_lots
  SET quantity = quantity - p_quantity
  WHERE id = p_lot_id;

  UPDATE public.items
  SET quantity = GREATEST(quantity - p_quantity, 0)
  WHERE household_id = p_household_id AND id = p_item_id;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, reason,
    client_op_id, created_by
  ) VALUES (
    p_household_id, p_item_id, p_lot_id, 'discard', -p_quantity,
    p_reason, p_client_op_id, v_uid
  )
  RETURNING * INTO v_movement;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.stock_adjust(
  p_household_id uuid,
  p_item_id uuid,
  p_new_quantity integer,
  p_client_op_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item public.items%ROWTYPE;
  v_lot public.stock_lots%ROWTYPE;
  v_movement public.stock_movements%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
  v_delta integer;
  v_remaining integer;
  v_deduct integer;
  v_lot_id uuid;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF p_new_quantity < 0 THEN
    RAISE EXCEPTION 'p_new_quantity must be non-negative' USING ERRCODE = '22023';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  v_delta := p_new_quantity - v_item.quantity;

  IF v_delta > 0 THEN
    SELECT sl.*
    INTO v_lot
    FROM public.stock_lots sl
    WHERE sl.household_id = p_household_id
      AND sl.item_id = p_item_id
    ORDER BY sl.purchased_at DESC, sl.created_at DESC, sl.id DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.stock_lots
      SET quantity = quantity + v_delta
      WHERE id = v_lot.id;
      v_lot_id := v_lot.id;
    ELSE
      INSERT INTO public.stock_lots (
        household_id, item_id, quantity, purchased_at
      ) VALUES (
        p_household_id, p_item_id, v_delta, pg_catalog.now()
      )
      RETURNING id INTO v_lot_id;
    END IF;
  ELSIF v_delta < 0 THEN
    v_remaining := -v_delta;
    FOR v_lot IN
      SELECT sl.*
      FROM public.stock_lots sl
      WHERE sl.household_id = p_household_id
        AND sl.item_id = p_item_id
        AND sl.quantity > 0
      ORDER BY
        CASE WHEN sl.opened_at IS NOT NULL THEN 0 ELSE 1 END,
        sl.effective_expiry ASC NULLS LAST,
        sl.purchased_at ASC,
        sl.id ASC
      FOR UPDATE OF sl
    LOOP
      EXIT WHEN v_remaining = 0;
      v_deduct := LEAST(v_lot.quantity, v_remaining);
      UPDATE public.stock_lots
      SET quantity = quantity - v_deduct
      WHERE id = v_lot.id;
      v_remaining := v_remaining - v_deduct;
      IF v_lot_id IS NULL THEN
        v_lot_id := v_lot.id;
      END IF;
    END LOOP;
  ELSE
    v_lot_id := NULL;
  END IF;

  UPDATE public.items
  SET quantity = p_new_quantity
  WHERE household_id = p_household_id AND id = p_item_id;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, reason,
    client_op_id, created_by
  ) VALUES (
    p_household_id, p_item_id, v_lot_id, 'adjust', v_delta,
    p_reason, p_client_op_id, v_uid
  )
  RETURNING * INTO v_movement;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.stock_undo(
  p_household_id uuid,
  p_movement_id uuid,
  p_client_op_id uuid
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_movement public.stock_movements%ROWTYPE;
  v_original public.stock_movements%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_lot public.stock_lots%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
  v_reverse_delta integer;
  v_previous_quantity integer;
  v_lot_id uuid;
  v_remaining integer;
  v_deduct integer;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT sm.*
  INTO v_movement
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.client_op_id = p_client_op_id;
  IF FOUND THEN
    RETURN v_movement;
  END IF;

  SELECT sm.*
  INTO v_original
  FROM public.stock_movements sm
  WHERE sm.household_id = p_household_id
    AND sm.id = p_movement_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'movement not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_original.type = 'undo' OR v_original.reverts_id IS NOT NULL THEN
    RAISE EXCEPTION 'undo movement cannot be reversed' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM public.stock_movements sm
    WHERE sm.household_id = p_household_id
      AND sm.reverts_id = p_movement_id
  ) THEN
    RAISE EXCEPTION 'movement has already been reversed' USING ERRCODE = '23000';
  END IF;

  SELECT i.*
  INTO v_item
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = v_original.item_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'item not found' USING ERRCODE = 'P0002';
  END IF;

  v_reverse_delta := -v_original.delta;
  v_lot_id := v_original.lot_id;

  IF v_original.type = 'purchase' THEN
    IF v_original.lot_id IS NULL THEN
      RAISE EXCEPTION 'purchase lot not found' USING ERRCODE = 'P0002';
    END IF;
    SELECT sl.*
    INTO v_lot
    FROM public.stock_lots sl
    WHERE sl.household_id = p_household_id
      AND sl.id = v_original.lot_id
    FOR UPDATE;
    IF NOT FOUND OR v_lot.quantity < v_original.delta THEN
      RAISE EXCEPTION 'lot does not have enough quantity to undo purchase'
        USING ERRCODE = '22023';
    END IF;
    UPDATE public.stock_lots
    SET quantity = quantity - v_original.delta
    WHERE id = v_lot.id;
  ELSIF v_original.type IN ('consume', 'discard') THEN
    IF v_reverse_delta <= 0 THEN
      RAISE EXCEPTION 'invalid reverse delta' USING ERRCODE = '22023';
    END IF;
    IF v_original.lot_id IS NULL THEN
      SELECT sl.*
      INTO v_lot
      FROM public.stock_lots sl
      WHERE sl.household_id = p_household_id
        AND sl.item_id = v_original.item_id
      ORDER BY sl.purchased_at DESC, sl.created_at DESC, sl.id DESC
      LIMIT 1
      FOR UPDATE;
      IF FOUND THEN
        v_lot_id := v_lot.id;
      END IF;
    ELSE
      SELECT sl.*
      INTO v_lot
      FROM public.stock_lots sl
      WHERE sl.household_id = p_household_id
        AND sl.id = v_original.lot_id
      FOR UPDATE;
    END IF;
    IF FOUND THEN
      UPDATE public.stock_lots
      SET quantity = quantity + v_reverse_delta
      WHERE id = v_lot.id;
    ELSE
      INSERT INTO public.stock_lots (
        household_id, item_id, quantity, purchased_at
      ) VALUES (
        p_household_id, v_original.item_id, v_reverse_delta, pg_catalog.now()
      )
      RETURNING id INTO v_lot_id;
    END IF;
  ELSIF v_original.type = 'open' THEN
    IF v_original.lot_id IS NOT NULL THEN
      UPDATE public.stock_lots
      SET opened_at = NULL, effective_expiry = expiry_date
      WHERE household_id = p_household_id
        AND id = v_original.lot_id;
    END IF;
  ELSIF v_original.type = 'adjust' THEN
    v_previous_quantity := v_item.quantity - v_original.delta;
    IF v_previous_quantity < 0 THEN
      RAISE EXCEPTION 'cannot restore a negative quantity' USING ERRCODE = '22023';
    END IF;
    IF v_reverse_delta > 0 THEN
      SELECT sl.*
      INTO v_lot
      FROM public.stock_lots sl
      WHERE sl.household_id = p_household_id
        AND sl.item_id = v_original.item_id
      ORDER BY sl.purchased_at DESC, sl.created_at DESC, sl.id DESC
      LIMIT 1
      FOR UPDATE;
      IF FOUND THEN
        UPDATE public.stock_lots
        SET quantity = quantity + v_reverse_delta
        WHERE id = v_lot.id;
        v_lot_id := v_lot.id;
      ELSE
        INSERT INTO public.stock_lots (
          household_id, item_id, quantity, purchased_at
        ) VALUES (
          p_household_id, v_original.item_id, v_reverse_delta, pg_catalog.now()
        )
        RETURNING id INTO v_lot_id;
      END IF;
    ELSIF v_reverse_delta < 0 THEN
      v_remaining := -v_reverse_delta;
      FOR v_lot IN
        SELECT sl.*
        FROM public.stock_lots sl
        WHERE sl.household_id = p_household_id
          AND sl.item_id = v_original.item_id
          AND sl.quantity > 0
        ORDER BY
          CASE WHEN sl.opened_at IS NOT NULL THEN 0 ELSE 1 END,
          sl.effective_expiry ASC NULLS LAST,
          sl.purchased_at ASC,
          sl.id ASC
        FOR UPDATE OF sl
      LOOP
        EXIT WHEN v_remaining = 0;
        v_deduct := LEAST(v_lot.quantity, v_remaining);
        UPDATE public.stock_lots
        SET quantity = quantity - v_deduct
        WHERE id = v_lot.id;
        v_remaining := v_remaining - v_deduct;
      END LOOP;
      IF v_remaining > 0 THEN
        RAISE EXCEPTION 'lots do not have enough quantity to undo adjustment'
          USING ERRCODE = '22023';
      END IF;
    END IF;
  END IF;

  UPDATE public.items
  SET quantity = GREATEST(quantity + v_reverse_delta, 0)
  WHERE household_id = p_household_id
    AND id = v_original.item_id;

  IF v_original.type = 'adjust' THEN
    UPDATE public.items
    SET quantity = v_previous_quantity
    WHERE household_id = p_household_id
      AND id = v_original.item_id;
  END IF;

  INSERT INTO public.stock_movements (
    household_id, item_id, lot_id, type, delta, reason,
    reverts_id, client_op_id, created_by
  ) VALUES (
    p_household_id, v_original.item_id, v_lot_id, 'undo', v_reverse_delta,
    'Undo of movement ' || v_original.id::text,
    p_movement_id, p_client_op_id, v_uid
  )
  RETURNING * INTO v_movement;

  RETURN v_movement;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_household_snapshot(
  p_household_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'viewer')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;

  IF (SELECT private.has_role(p_household_id, 'owner')) THEN
    v_role := 'owner';
  ELSIF (SELECT private.has_role(p_household_id, 'admin')) THEN
    v_role := 'admin';
  ELSIF (SELECT private.has_role(p_household_id, 'member')) THEN
    v_role := 'member';
  ELSE
    v_role := 'viewer';
  END IF;

  RETURN json_build_object(
    'household', (
      SELECT json_build_object(
        'id', h.id,
        'name', h.name,
        'currency', h.currency,
        'timezone', h.timezone,
        'digest_hour', h.digest_hour
      )
      FROM public.households h
      WHERE h.id = p_household_id
        AND h.deleted_at IS NULL
    ),
    'caller_role', v_role,
    'items', COALESCE((
      SELECT json_agg(to_jsonb(i) - 'household_id' - 'created_by')
      FROM public.items i
      WHERE i.household_id = p_household_id
        AND i.archived_at IS NULL
    ), '[]'::json),
    'item_persons', COALESCE((
      SELECT json_agg(to_jsonb(ip))
      FROM public.item_persons ip
      JOIN public.items i ON i.id = ip.item_id
      WHERE ip.household_id = p_household_id
        AND i.household_id = p_household_id
        AND i.archived_at IS NULL
    ), '[]'::json),
    'lots', COALESCE((
      SELECT json_agg(to_jsonb(sl) - 'household_id')
      FROM public.stock_lots sl
      WHERE sl.household_id = p_household_id
        AND sl.quantity > 0
    ), '[]'::json),
    'categories', COALESCE((
      SELECT json_agg(to_jsonb(c) - 'household_id')
      FROM public.categories c
      WHERE c.household_id = p_household_id
    ), '[]'::json),
    'locations', COALESCE((
      SELECT json_agg(to_jsonb(l) - 'household_id')
      FROM public.locations l
      WHERE l.household_id = p_household_id
    ), '[]'::json),
    'persons', COALESCE((
      SELECT json_agg(to_jsonb(p) - 'household_id')
      FROM public.persons p
      WHERE p.household_id = p_household_id
    ), '[]'::json),
    'stores', COALESCE((
      SELECT json_agg(to_jsonb(s) - 'household_id')
      FROM public.stores s
      WHERE s.household_id = p_household_id
    ), '[]'::json),
    'shopping_list', '[]'::json
  );
END;
$$;

REVOKE ALL ON FUNCTION public.stock_purchase(uuid, uuid, integer, uuid, date, bigint, uuid, uuid, text, numeric, text, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_consume(uuid, uuid, integer, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_open(uuid, uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_discard(uuid, uuid, uuid, integer, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_adjust(uuid, uuid, integer, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_undo(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_household_snapshot(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.stock_purchase(uuid, uuid, integer, uuid, date, bigint, uuid, uuid, text, numeric, text, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stock_consume(uuid, uuid, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stock_open(uuid, uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stock_discard(uuid, uuid, uuid, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stock_adjust(uuid, uuid, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stock_undo(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_household_snapshot(uuid) TO authenticated;
