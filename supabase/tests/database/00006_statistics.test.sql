BEGIN;

SELECT * FROM no_plan();

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('51000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'statistics-owner@example.com'),
  ('52000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'statistics-viewer@example.com'),
  ('53000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'statistics-outsider@example.com');

INSERT INTO public.households (id, name, currency, timezone, created_by) VALUES
  ('b4000000-0000-4000-8000-000000000001', 'Statistics Household', 'VND', 'Asia/Ho_Chi_Minh',
   '51000000-0000-4000-8000-000000000001');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('b4000000-0000-4000-8000-000000000001', '51000000-0000-4000-8000-000000000001', 'owner'),
  ('b4000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000001', 'viewer');

INSERT INTO public.categories (id, household_id, name) VALUES
  ('d4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001', 'Household care'),
  ('d4000000-0000-4000-8000-000000000002', 'b4000000-0000-4000-8000-000000000001', 'Food');

INSERT INTO public.stores (id, household_id, name) VALUES
  ('e4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001', 'Central Market');

INSERT INTO public.items (
  id, household_id, category_id, name, unit_label, quantity, created_by
) VALUES
  ('64000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001',
   'd4000000-0000-4000-8000-000000000001', 'Shampoo', 'bottle',
   3, '51000000-0000-4000-8000-000000000001'),
  ('64000000-0000-4000-8000-000000000002', 'b4000000-0000-4000-8000-000000000001',
   'd4000000-0000-4000-8000-000000000002', 'Rice', 'bag',
   2, '51000000-0000-4000-8000-000000000001');

INSERT INTO public.purchases (
  id, household_id, store_id, total_paid, purchased_at, created_by
) VALUES
  ('f4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001',
   'e4000000-0000-4000-8000-000000000001', 60000,
   pg_catalog.now(), '51000000-0000-4000-8000-000000000001');

INSERT INTO public.stock_lots (
  id, household_id, item_id, quantity, unit_price, store_id, purchase_id, purchased_at
) VALUES
  ('74000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001',
   '64000000-0000-4000-8000-000000000001', 2, 20000,
   'e4000000-0000-4000-8000-000000000001',
   'f4000000-0000-4000-8000-000000000001', pg_catalog.now()),
  ('74000000-0000-4000-8000-000000000002', 'b4000000-0000-4000-8000-000000000001',
   '64000000-0000-4000-8000-000000000002', 1, 30000,
   'e4000000-0000-4000-8000-000000000001',
   'f4000000-0000-4000-8000-000000000001', pg_catalog.now());

INSERT INTO public.stock_movements (
  id, household_id, item_id, lot_id, type, delta, client_op_id, occurred_at, created_by
) VALUES
  ('84000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001',
   '64000000-0000-4000-8000-000000000001',
   '74000000-0000-4000-8000-000000000001', 'consume', -2,
   '94000000-0000-4000-8000-000000000001', pg_catalog.now(),
   '51000000-0000-4000-8000-000000000001'),
  ('84000000-0000-4000-8000-000000000002', 'b4000000-0000-4000-8000-000000000001',
   '64000000-0000-4000-8000-000000000002',
   '74000000-0000-4000-8000-000000000002', 'discard', -1,
   '94000000-0000-4000-8000-000000000002', pg_catalog.now(),
   '51000000-0000-4000-8000-000000000001');

SELECT ok(
  has_function_privilege('authenticated', 'public.get_household_statistics(uuid, integer)', 'EXECUTE'),
  'authenticated can execute the statistics RPC'
);

SELECT set_config('request.jwt.claims', '{"sub":"52000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '52000000-0000-4000-8000-000000000001', true);
SET LOCAL ROLE authenticated;

WITH result AS (
  SELECT public.get_household_statistics(
    'b4000000-0000-4000-8000-000000000001',
    6
  ) AS data
)
SELECT is(
  (
    SELECT SUM(
      (month_row->>'total')::bigint
    )::integer
    FROM result,
      pg_catalog.json_array_elements(result.data->'monthly_spending') AS month_row
  ),
  60000,
  'viewer receives monthly spending using purchase total_paid'
);

WITH result AS (
  SELECT public.get_household_statistics(
    'b4000000-0000-4000-8000-000000000001',
    6
  ) AS data
)
SELECT is(
  (result.data->>'currency'),
  'VND',
  'statistics RPC returns household currency'
)
FROM result;

WITH result AS (
  SELECT public.get_household_statistics(
    'b4000000-0000-4000-8000-000000000001',
    6
  ) AS data
)
SELECT is(
  (
    SELECT (consumed->>'total_quantity')::integer
    FROM result,
      pg_catalog.json_array_elements(result.data->'top_consumed') AS consumed
    LIMIT 1
  ),
  2,
  'consumed usage insight aggregates absolute movement deltas'
);

WITH result AS (
  SELECT public.get_household_statistics(
    'b4000000-0000-4000-8000-000000000001',
    6
  ) AS data
)
SELECT is(
  (
    SELECT (discarded->>'total_quantity')::integer
    FROM result,
      pg_catalog.json_array_elements(result.data->'top_discarded') AS discarded
    LIMIT 1
  ),
  1,
  'discarded usage insight aggregates absolute movement deltas'
)
FROM result;

RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"53000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '53000000-0000-4000-8000-000000000001', true);
SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$SELECT public.get_household_statistics(
      'b4000000-0000-4000-8000-000000000001',
      6
    )$$,
  '42501',
  'insufficient role',
  'non-member cannot execute the statistics RPC'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
