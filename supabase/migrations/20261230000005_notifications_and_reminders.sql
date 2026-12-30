-- Notification schema and needs-attention RPC for homestock (Kho Nhà).
-- Depends on 20261230000004_shopping_schema.sql.

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX push_subscriptions_user_id_idx
  ON public.push_subscriptions (user_id);

CREATE TABLE public.notification_prefs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  expiry_soon boolean NOT NULL DEFAULT true,
  expired boolean NOT NULL DEFAULT true,
  low_stock boolean NOT NULL DEFAULT true,
  expiry_days_before integer NOT NULL DEFAULT 7
    CHECK (expiry_days_before BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, household_id),
  CONSTRAINT notification_prefs_household_user_fk
    FOREIGN KEY (household_id, user_id)
    REFERENCES public.household_members(household_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX notification_prefs_household_user_idx
  ON public.notification_prefs (household_id, user_id);

CREATE TABLE public.notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('expired', 'expiry_soon', 'low_stock')),
  ref_id uuid NOT NULL,
  sent_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notification_log_dedup_key
    UNIQUE (user_id, kind, ref_id),
  CONSTRAINT notification_log_household_user_fk
    FOREIGN KEY (household_id, user_id)
    REFERENCES public.household_members(household_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX notification_log_household_user_idx
  ON public.notification_log (household_id, user_id);

CREATE TRIGGER notification_prefs_set_updated_at
  BEFORE UPDATE ON public.notification_prefs
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notification_prefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_prefs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.push_subscriptions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;

CREATE POLICY push_subscriptions_select ON public.push_subscriptions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY push_subscriptions_insert ON public.push_subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY push_subscriptions_update ON public.push_subscriptions
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY push_subscriptions_delete ON public.push_subscriptions
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.notification_prefs FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notification_prefs TO authenticated;

CREATE POLICY notification_prefs_select ON public.notification_prefs
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND (SELECT private.has_role(household_id, 'viewer'))
  );

CREATE POLICY notification_prefs_insert ON public.notification_prefs
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.has_role(household_id, 'viewer'))
  );

CREATE POLICY notification_prefs_update ON public.notification_prefs
  FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND (SELECT private.has_role(household_id, 'viewer'))
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT private.has_role(household_id, 'viewer'))
  );

REVOKE ALL ON public.notification_log FROM anon, authenticated;
GRANT SELECT ON public.notification_log TO authenticated;

CREATE POLICY notification_log_select ON public.notification_log
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.get_needs_attention(
  p_household_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_today date;
  v_expiry_days integer;
  v_expired json;
  v_expiring_soon json;
  v_opened_past_pao json;
  v_low_stock json;
  v_out_of_stock json;
BEGIN
  IF (
    COALESCE(pg_catalog.current_setting('request.jwt.claim.role', true), '') IS DISTINCT FROM 'service_role'
    AND NOT (SELECT private.has_role(p_household_id, 'viewer'))
  ) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;

  SELECT (pg_catalog.now() AT TIME ZONE h.timezone)::date
  INTO v_today
  FROM public.households h
  WHERE h.id = p_household_id
    AND h.deleted_at IS NULL;

  IF v_today IS NULL THEN
    RAISE EXCEPTION 'household not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(np.expiry_days_before, 7)
  INTO v_expiry_days
  FROM public.notification_prefs np
  WHERE np.household_id = p_household_id
    AND np.user_id = (SELECT auth.uid());

  IF v_expiry_days IS NULL THEN
    v_expiry_days := 7;
  END IF;

  SELECT COALESCE(json_agg(row_data), '[]'::json)
  INTO v_expired
  FROM (
    SELECT
      sl.id AS lot_id,
      sl.item_id,
      i.name AS item_name,
      i.unit_label,
      sl.quantity,
      sl.effective_expiry,
      sl.opened_at
    FROM public.stock_lots sl
    JOIN public.items i
      ON i.household_id = sl.household_id
      AND i.id = sl.item_id
    WHERE sl.household_id = p_household_id
      AND sl.quantity > 0
      AND sl.effective_expiry IS NOT NULL
      AND sl.effective_expiry < v_today
    ORDER BY sl.effective_expiry, i.name, sl.id
  ) row_data;

  SELECT COALESCE(json_agg(row_data), '[]'::json)
  INTO v_expiring_soon
  FROM (
    SELECT
      sl.id AS lot_id,
      sl.item_id,
      i.name AS item_name,
      i.unit_label,
      sl.quantity,
      sl.effective_expiry,
      sl.opened_at
    FROM public.stock_lots sl
    JOIN public.items i
      ON i.household_id = sl.household_id
      AND i.id = sl.item_id
    WHERE sl.household_id = p_household_id
      AND sl.quantity > 0
      AND sl.effective_expiry IS NOT NULL
      AND sl.effective_expiry >= v_today
      AND sl.effective_expiry <= v_today + v_expiry_days
    ORDER BY sl.effective_expiry, i.name, sl.id
  ) row_data;

  SELECT COALESCE(json_agg(row_data), '[]'::json)
  INTO v_opened_past_pao
  FROM (
    SELECT
      sl.id AS lot_id,
      sl.item_id,
      i.name AS item_name,
      i.unit_label,
      i.pao_days,
      sl.quantity,
      sl.opened_at,
      ((sl.opened_at AT TIME ZONE h.timezone)::date + i.pao_days) AS past_pao_date,
      sl.effective_expiry
    FROM public.stock_lots sl
    JOIN public.items i
      ON i.household_id = sl.household_id
      AND i.id = sl.item_id
    JOIN public.households h
      ON h.id = sl.household_id
    WHERE sl.household_id = p_household_id
      AND sl.quantity > 0
      AND sl.opened_at IS NOT NULL
      AND i.pao_days IS NOT NULL
      AND ((sl.opened_at AT TIME ZONE h.timezone)::date + i.pao_days) < v_today
    ORDER BY past_pao_date, i.name, sl.id
  ) row_data;

  SELECT COALESCE(json_agg(row_data), '[]'::json)
  INTO v_low_stock
  FROM (
    SELECT
      i.id AS item_id,
      i.name AS item_name,
      i.unit_label,
      i.quantity,
      i.min_quantity,
      i.restock_to,
      sli.id AS shopping_list_item_id
    FROM public.items i
    LEFT JOIN public.shopping_list_items sli
      ON sli.household_id = i.household_id
      AND sli.item_id = i.id
      AND sli.source = 'auto'
      AND sli.status = 'open'
    WHERE i.household_id = p_household_id
      AND i.archived_at IS NULL
      AND i.quantity > 0
      AND i.min_quantity IS NOT NULL
      AND i.quantity <= i.min_quantity
    ORDER BY i.quantity, i.name, i.id
  ) row_data;

  SELECT COALESCE(json_agg(row_data), '[]'::json)
  INTO v_out_of_stock
  FROM (
    SELECT
      i.id AS item_id,
      i.name AS item_name,
      i.unit_label,
      i.quantity,
      i.min_quantity,
      i.restock_to
    FROM public.items i
    WHERE i.household_id = p_household_id
      AND i.archived_at IS NULL
      AND i.quantity = 0
      AND i.min_quantity IS NOT NULL
    ORDER BY i.name, i.id
  ) row_data;

  RETURN json_build_object(
    'expired', v_expired,
    'expiring_soon', v_expiring_soon,
    'opened_past_pao', v_opened_past_pao,
    'low_stock', v_low_stock,
    'out_of_stock', v_out_of_stock,
    'summary', json_build_object(
      'expired', json_array_length(v_expired),
      'expiring_soon', json_array_length(v_expiring_soon),
      'opened_past_pao', json_array_length(v_opened_past_pao),
      'low_stock', json_array_length(v_low_stock),
      'out_of_stock', json_array_length(v_out_of_stock)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_needs_attention(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_needs_attention(uuid) TO authenticated;
