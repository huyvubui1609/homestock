-- Shopping schema, auto-sync rules, and shopping trip RPC for homestock (Kho Nhà).
-- Depends on 20261230000003_inventory_schema.sql.

CREATE TABLE public.shopping_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  item_id uuid,
  text text,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  source text NOT NULL CHECK (source IN ('auto', 'manual')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'bought', 'dismissed')),
  added_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shopping_list_items_target_check
    CHECK (item_id IS NOT NULL OR (text IS NOT NULL AND pg_catalog.btrim(text) <> '')),
  CONSTRAINT shopping_list_items_household_id_key UNIQUE (household_id, id),
  CONSTRAINT shopping_list_items_household_item_fk
    FOREIGN KEY (household_id, item_id)
    REFERENCES public.items(household_id, id)
    ON DELETE CASCADE
);

CREATE UNIQUE INDEX shopping_list_items_hh_item_open_key
  ON public.shopping_list_items (household_id, item_id)
  WHERE status = 'open' AND item_id IS NOT NULL;

CREATE INDEX idx_shopping_list_items_status
  ON public.shopping_list_items (household_id, status);

CREATE INDEX idx_shopping_list_items_resolved
  ON public.shopping_list_items (household_id, resolved_at)
  WHERE resolved_at IS NOT NULL;

CREATE INDEX idx_shopping_list_items_item
  ON public.shopping_list_items (household_id, item_id);

CREATE TRIGGER shopping_list_items_set_updated_at
  BEFORE UPDATE ON public.shopping_list_items
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_list_items FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.shopping_list_items FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.shopping_list_items TO authenticated;

CREATE POLICY shopping_list_items_select ON public.shopping_list_items
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY shopping_list_items_insert ON public.shopping_list_items
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_role(household_id, 'member')));

CREATE POLICY shopping_list_items_update ON public.shopping_list_items
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'member')))
  WITH CHECK ((SELECT private.has_role(household_id, 'member')));

ALTER PUBLICATION supabase_realtime ADD TABLE public.shopping_list_items;

CREATE OR REPLACE FUNCTION private.sync_auto_shopping_list(
  p_household_id uuid,
  p_item_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_quantity integer;
  v_min_quantity integer;
  v_restock_to integer;
  v_needed integer;
BEGIN
  SELECT i.quantity, i.min_quantity, i.restock_to
  INTO v_quantity, v_min_quantity, v_restock_to
  FROM public.items i
  WHERE i.household_id = p_household_id
    AND i.id = p_item_id;

  IF NOT FOUND OR v_min_quantity IS NULL THEN
    RETURN;
  END IF;

  IF v_quantity <= v_min_quantity THEN
    v_needed := COALESCE(v_restock_to, v_min_quantity + 1) - v_quantity;
    IF v_needed < 1 THEN
      v_needed := 1;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.shopping_list_items sli
      WHERE sli.household_id = p_household_id
        AND sli.item_id = p_item_id
        AND sli.status = 'open'
    ) THEN
      UPDATE public.shopping_list_items
      SET quantity = v_needed
      WHERE household_id = p_household_id
        AND item_id = p_item_id
        AND status = 'open';
    ELSE
      INSERT INTO public.shopping_list_items (
        household_id, item_id, quantity, source, status
      ) VALUES (
        p_household_id, p_item_id, v_needed, 'auto', 'open'
      );
    END IF;
  ELSE
    UPDATE public.shopping_list_items
    SET status = 'dismissed',
        resolved_at = pg_catalog.now()
    WHERE household_id = p_household_id
      AND item_id = p_item_id
      AND source = 'auto'
      AND status = 'open';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_auto_shopping_list(uuid, uuid)
  FROM PUBLIC, anon, authenticated;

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
    'shopping_list', COALESCE((
      SELECT json_agg(to_jsonb(sli))
      FROM public.shopping_list_items sli
      WHERE sli.household_id = p_household_id
        AND sli.status = 'open'
    ), '[]'::json)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_household_snapshot(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_household_snapshot(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.complete_shopping_trip(
  p_household_id uuid,
  p_purchase_id uuid,
  p_store_id uuid DEFAULT NULL,
  p_total_paid bigint DEFAULT NULL,
  p_purchased_at timestamptz DEFAULT now(),
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_purchased_at timestamptz := coalesce(p_purchased_at, pg_catalog.now());
  v_elem jsonb;
  v_item_id uuid;
  v_shopping_item_id uuid;
  v_client_op_id uuid;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'member')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_total_paid IS NOT NULL AND p_total_paid < 0 THEN
    RAISE EXCEPTION 'p_total_paid must be non-negative' USING ERRCODE = '22023';
  END IF;
  IF p_purchase_id IS NULL THEN
    RAISE EXCEPTION 'p_purchase_id is required' USING ERRCODE = '22023';
  END IF;
  IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'p_items must be a JSON array' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.purchases p
    WHERE p.id = p_purchase_id
      AND p.household_id <> p_household_id
  ) THEN
    RAISE EXCEPTION 'purchase_id belongs to another household'
      USING ERRCODE = '23000';
  END IF;

  IF p_store_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.stores s
      WHERE s.household_id = p_household_id
        AND s.id = p_store_id
    ) THEN
      RAISE EXCEPTION 'store not found in household' USING ERRCODE = 'P0002';
    END IF;
  END IF;

  INSERT INTO public.purchases (
    id, household_id, store_id, total_paid, purchased_at, created_by
  ) VALUES (
    p_purchase_id, p_household_id, p_store_id, p_total_paid,
    v_purchased_at, v_uid
  )
  ON CONFLICT (household_id, id) DO UPDATE
  SET store_id = COALESCE(EXCLUDED.store_id, public.purchases.store_id),
      total_paid = COALESCE(EXCLUDED.total_paid, public.purchases.total_paid),
      purchased_at = EXCLUDED.purchased_at;

  FOR v_elem IN
    SELECT elem
    FROM pg_catalog.jsonb_array_elements(p_items) AS elements(elem)
    WHERE elem->>'item_id' IS NOT NULL
    ORDER BY (elem->>'item_id')::uuid
  LOOP
    v_item_id := (v_elem->>'item_id')::uuid;
    v_shopping_item_id :=
      CASE WHEN v_elem->>'shopping_item_id' IS NULL
        THEN NULL
        ELSE (v_elem->>'shopping_item_id')::uuid
      END;
    IF v_elem->>'client_op_id' IS NULL THEN
      RAISE EXCEPTION 'client_op_id is required for each shopping item'
        USING ERRCODE = '22023';
    END IF;
    v_client_op_id := (v_elem->>'client_op_id')::uuid;

    -- Resolve the row before the purchase: restocking fires the items trigger,
    -- which would otherwise dismiss an open auto row before it is marked bought.
    IF v_shopping_item_id IS NOT NULL THEN
      UPDATE public.shopping_list_items
      SET status = 'bought',
          resolved_at = v_purchased_at,
          resolved_by = v_uid
      WHERE household_id = p_household_id
        AND id = v_shopping_item_id
        AND status = 'open';
    END IF;

    PERFORM public.stock_purchase(
      p_household_id,
      v_item_id,
      (v_elem->>'quantity')::integer,
      v_client_op_id,
      CASE WHEN v_elem->>'expiry_date' IS NULL
        THEN NULL
        ELSE (v_elem->>'expiry_date')::date
      END,
      CASE WHEN v_elem->>'unit_price' IS NULL
        THEN NULL
        ELSE (v_elem->>'unit_price')::bigint
      END,
      p_store_id,
      p_purchase_id,
      v_elem->>'brand',
      CASE WHEN v_elem->>'size_value' IS NULL
        THEN NULL
        ELSE (v_elem->>'size_value')::numeric
      END,
      v_elem->>'size_unit',
      v_purchased_at
    );
  END LOOP;

  RETURN json_build_object(
    'ok', true,
    'purchase_id', p_purchase_id,
    'items_count', pg_catalog.jsonb_array_length(p_items)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_shopping_trip(
  uuid, uuid, uuid, bigint, timestamptz, jsonb
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.complete_shopping_trip(
  uuid, uuid, uuid, bigint, timestamptz, jsonb
) TO authenticated;


-- =============================================================================
-- Automatic shopping sync trigger on items
-- =============================================================================

CREATE OR REPLACE FUNCTION private.on_item_quantity_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.min_quantity IS NOT NULL AND NEW.quantity <= NEW.min_quantity THEN
      PERFORM private.sync_auto_shopping_list(NEW.household_id, NEW.id);
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.quantity IS DISTINCT FROM OLD.quantity
       OR NEW.min_quantity IS DISTINCT FROM OLD.min_quantity
       OR NEW.restock_to IS DISTINCT FROM OLD.restock_to THEN
      PERFORM private.sync_auto_shopping_list(NEW.household_id, NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.on_item_quantity_change() FROM PUBLIC, anon;

CREATE TRIGGER items_sync_auto_shopping
  AFTER INSERT OR UPDATE OF quantity, min_quantity, restock_to ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION private.on_item_quantity_change();
