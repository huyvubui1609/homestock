-- Spending and usage statistics RPC for homestock.
-- Depends on 20261230000005_notifications_and_reminders.sql.

CREATE OR REPLACE FUNCTION public.get_household_statistics(
  p_household_id uuid,
  p_months_back integer DEFAULT 6
)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_currency text;
  v_months_back integer;
BEGIN
  IF NOT (SELECT private.has_role(p_household_id, 'viewer')) THEN
    RAISE EXCEPTION 'insufficient role' USING ERRCODE = '42501';
  END IF;

  IF p_months_back IS NULL OR p_months_back < 1 OR p_months_back > 24 THEN
    RAISE EXCEPTION 'p_months_back must be between 1 and 24'
      USING ERRCODE = '22023';
  END IF;
  v_months_back := p_months_back;

  SELECT h.currency
  INTO v_currency
  FROM public.households h
  WHERE h.id = p_household_id
    AND h.deleted_at IS NULL;

  IF v_currency IS NULL THEN
    RAISE EXCEPTION 'household not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN (
    WITH
    household_months AS (
      SELECT pg_catalog.generate_series(
        pg_catalog.date_trunc(
          'month',
          pg_catalog.now() AT TIME ZONE h.timezone
        )::timestamp - ((v_months_back - 1) * pg_catalog.interval '1 month'),
        pg_catalog.date_trunc(
          'month',
          pg_catalog.now() AT TIME ZONE h.timezone
        )::timestamp,
        pg_catalog.interval '1 month'
      ) AS month_start
      FROM public.households h
      WHERE h.id = p_household_id
        AND h.deleted_at IS NULL
    ),
    purchase_fallback AS (
      SELECT
        p.id,
        p.store_id,
        p.purchased_at,
        p.total_paid,
        COALESCE(
          SUM(sl.unit_price * sl.quantity)
            FILTER (WHERE sl.unit_price IS NOT NULL),
          0
        )::bigint AS fallback_total
      FROM public.purchases p
      LEFT JOIN public.stock_lots sl
        ON sl.household_id = p.household_id
        AND sl.purchase_id = p.id
      WHERE p.household_id = p_household_id
      GROUP BY p.id, p.store_id, p.purchased_at, p.total_paid
    ),
    purchase_spending AS (
      SELECT
        pf.id,
        pg_catalog.date_trunc(
          'month',
          pf.purchased_at AT TIME ZONE h.timezone
        )::timestamp AS month_start,
        COALESCE(pf.total_paid, pf.fallback_total, 0)::bigint AS total,
        pf.store_id
      FROM purchase_fallback pf
      CROSS JOIN public.households h
      WHERE h.id = p_household_id
        AND h.deleted_at IS NULL
      UNION ALL
      SELECT
        sl.id,
        pg_catalog.date_trunc(
          'month',
          sl.purchased_at AT TIME ZONE h.timezone
        )::timestamp AS month_start,
        (sl.unit_price * sl.quantity)::bigint AS total,
        sl.store_id
      FROM public.stock_lots sl
      CROSS JOIN public.households h
      WHERE sl.household_id = p_household_id
        AND sl.purchase_id IS NULL
        AND sl.unit_price IS NOT NULL
        AND sl.quantity > 0
        AND h.id = p_household_id
        AND h.deleted_at IS NULL
    ),
    monthly AS (
      SELECT
        hm.month_start,
        COALESCE(SUM(ps.total) FILTER (WHERE ps.total > 0), 0)::bigint AS total,
        COUNT(*) FILTER (WHERE ps.total > 0)::integer AS purchases_count
      FROM household_months hm
      LEFT JOIN purchase_spending ps
        ON ps.month_start = hm.month_start
      GROUP BY hm.month_start
      ORDER BY hm.month_start
    ),
    lot_spending AS (
      SELECT
        sl.id AS lot_id,
        sl.household_id,
        sl.purchase_id,
        sl.store_id,
        i.category_id,
        (sl.unit_price * sl.quantity)::bigint AS fallback_total
      FROM public.stock_lots sl
      JOIN public.items i
        ON i.household_id = sl.household_id
        AND i.id = sl.item_id
      WHERE sl.household_id = p_household_id
        AND sl.unit_price IS NOT NULL
        AND sl.quantity > 0
    ),
    purchase_lot_totals AS (
      SELECT
        ls.purchase_id,
        SUM(ls.fallback_total)::bigint AS fallback_total
      FROM lot_spending ls
      WHERE ls.purchase_id IS NOT NULL
      GROUP BY ls.purchase_id
    ),
    category_spending_raw AS (
      SELECT
        c.id AS category_id,
        c.name AS category_name,
        SUM(
          CASE
            WHEN pf.total_paid IS NOT NULL
              AND COALESCE(plt.fallback_total, 0) > 0
            THEN (pf.total_paid * ls.fallback_total)
              / plt.fallback_total
            ELSE ls.fallback_total
          END
        )::bigint AS total
      FROM lot_spending ls
      JOIN public.categories c
        ON c.household_id = ls.household_id
        AND c.id = ls.category_id
      LEFT JOIN public.purchases pf
        ON pf.household_id = ls.household_id
        AND pf.id = ls.purchase_id
      LEFT JOIN purchase_lot_totals plt
        ON plt.purchase_id = ls.purchase_id
      WHERE ls.purchase_id IS NOT NULL
      GROUP BY c.id, c.name

      UNION ALL

      SELECT
        c.id AS category_id,
        c.name AS category_name,
        SUM(ls.fallback_total)::bigint AS total
      FROM lot_spending ls
      JOIN public.categories c
        ON c.household_id = ls.household_id
        AND c.id = ls.category_id
      WHERE ls.purchase_id IS NULL
      GROUP BY c.id, c.name
    ),
    category_spending AS (
      SELECT
        csr.category_id,
        csr.category_name,
        SUM(csr.total)::bigint AS total
      FROM category_spending_raw csr
      GROUP BY csr.category_id, csr.category_name
      HAVING SUM(csr.total) > 0
    ),
    category_totals AS (
      SELECT COALESCE(SUM(total), 0)::numeric AS grand_total
      FROM category_spending
    ),
    store_spending_raw AS (
      SELECT
        s.id AS store_id,
        s.name AS store_name,
        SUM(
          CASE
            WHEN pf.total_paid IS NOT NULL
              AND COALESCE(plt.fallback_total, 0) > 0
            THEN (pf.total_paid * ls.fallback_total)
              / plt.fallback_total
            ELSE ls.fallback_total
          END
        )::bigint AS total
      FROM lot_spending ls
      JOIN public.purchases pf
        ON pf.household_id = ls.household_id
        AND pf.id = ls.purchase_id
      JOIN public.stores s
        ON s.household_id = ls.household_id
        AND s.id = COALESCE(ls.store_id, pf.store_id)
      LEFT JOIN purchase_lot_totals plt
        ON plt.purchase_id = ls.purchase_id
      WHERE ls.purchase_id IS NOT NULL
      GROUP BY s.id, s.name

      UNION ALL

      SELECT
        s.id AS store_id,
        s.name AS store_name,
        p.total_paid AS total
      FROM public.purchases p
      JOIN public.stores s
        ON s.household_id = p.household_id
        AND s.id = p.store_id
      WHERE p.household_id = p_household_id
        AND p.total_paid IS NOT NULL
        AND NOT EXISTS (
          SELECT 1
          FROM public.stock_lots sl
          WHERE sl.household_id = p.household_id
            AND sl.purchase_id = p.id
        )

      UNION ALL

      SELECT
        s.id AS store_id,
        s.name AS store_name,
        SUM(ls.fallback_total)::bigint AS total
      FROM lot_spending ls
      JOIN public.stores s
        ON s.household_id = ls.household_id
        AND s.id = ls.store_id
      WHERE ls.purchase_id IS NULL
      GROUP BY s.id, s.name
    ),
    store_spending AS (
      SELECT
        ssr.store_id,
        ssr.store_name,
        SUM(ssr.total)::bigint AS total
      FROM store_spending_raw ssr
      GROUP BY ssr.store_id, ssr.store_name
      HAVING SUM(ssr.total) > 0
    ),
    store_totals AS (
      SELECT COALESCE(SUM(total), 0)::numeric AS grand_total
      FROM store_spending
    ),
    consumed AS (
      SELECT
        i.id AS item_id,
        i.name AS item_name,
        i.unit_label,
        SUM(ABS(sm.delta))::integer AS total_quantity
      FROM public.stock_movements sm
      JOIN public.items i
        ON i.household_id = sm.household_id
        AND i.id = sm.item_id
      WHERE sm.household_id = p_household_id
        AND sm.type = 'consume'
      GROUP BY i.id, i.name, i.unit_label
      HAVING SUM(ABS(sm.delta)) > 0
    ),
    discarded AS (
      SELECT
        i.id AS item_id,
        i.name AS item_name,
        i.unit_label,
        SUM(ABS(sm.delta))::integer AS total_quantity
      FROM public.stock_movements sm
      JOIN public.items i
        ON i.household_id = sm.household_id
        AND i.id = sm.item_id
      WHERE sm.household_id = p_household_id
        AND sm.type = 'discard'
      GROUP BY i.id, i.name, i.unit_label
      HAVING SUM(ABS(sm.delta)) > 0
    )
    SELECT pg_catalog.json_build_object(
      'monthly_spending',
      COALESCE((
        SELECT pg_catalog.json_agg(
          pg_catalog.json_build_object(
            'month', pg_catalog.to_char(month_start, 'YYYY-MM'),
            'total', total,
            'purchases_count', purchases_count
          )
          ORDER BY month_start
        )
        FROM monthly
      ), '[]'::json),
      'category_spending',
      COALESCE((
        SELECT pg_catalog.json_agg(
          pg_catalog.json_build_object(
            'category_id', cs.category_id,
            'category_name', cs.category_name,
            'total', cs.total,
            'percentage',
              CASE
                WHEN ct.grand_total > 0
                THEN pg_catalog.round(
                  (cs.total::numeric * 100) / ct.grand_total,
                  2
                )
                ELSE 0::numeric
              END
          )
          ORDER BY cs.total DESC, cs.category_name ASC
        )
        FROM category_spending cs
        CROSS JOIN category_totals ct
      ), '[]'::json),
      'store_spending',
      COALESCE((
        SELECT pg_catalog.json_agg(
          pg_catalog.json_build_object(
            'store_id', ss.store_id,
            'store_name', ss.store_name,
            'total', ss.total,
            'percentage',
              CASE
                WHEN st.grand_total > 0
                THEN pg_catalog.round(
                  (ss.total::numeric * 100) / st.grand_total,
                  2
                )
                ELSE 0::numeric
              END
          )
          ORDER BY ss.total DESC, ss.store_name ASC
        )
        FROM store_spending ss
        CROSS JOIN store_totals st
      ), '[]'::json),
      'top_consumed',
      COALESCE((
        SELECT pg_catalog.json_agg(
          pg_catalog.json_build_object(
            'item_id', c.item_id,
            'item_name', c.item_name,
            'unit_label', c.unit_label,
            'total_quantity', c.total_quantity
          )
          ORDER BY c.total_quantity DESC, c.item_name ASC
        )
        FROM consumed c
      ), '[]'::json),
      'top_discarded',
      COALESCE((
        SELECT pg_catalog.json_agg(
          pg_catalog.json_build_object(
            'item_id', d.item_id,
            'item_name', d.item_name,
            'unit_label', d.unit_label,
            'total_quantity', d.total_quantity
          )
          ORDER BY d.total_quantity DESC, d.item_name ASC
        )
        FROM discarded d
      ), '[]'::json),
      'currency', v_currency
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_household_statistics(uuid, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_household_statistics(uuid, integer)
  TO authenticated;
