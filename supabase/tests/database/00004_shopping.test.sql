BEGIN;

SELECT * FROM no_plan();

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'shopping-owner@example.com'),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'shopping-member@example.com'),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'shopping-viewer@example.com');

INSERT INTO public.households (id, name, created_by) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'Shopping Household', '11111111-1111-4111-8111-111111111111');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('a1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('a1000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'member'),
  ('a1000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'viewer');

INSERT INTO public.categories (id, household_id, name) VALUES
  ('c2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Food');

INSERT INTO public.stores (id, household_id, name) VALUES
  ('f2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Market');

INSERT INTO public.items (
  id, household_id, category_id, name, unit_label,
  quantity, min_quantity, restock_to, track_expiry, created_by
) VALUES
  ('71000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001',
   'c2000000-0000-4000-8000-000000000001', 'Milk', 'bottle',
   2, 1, 3, false, '11111111-1111-4111-8111-111111111111'),
  ('72000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001',
   'c2000000-0000-4000-8000-000000000001', 'Rice', 'bag',
   2, 1, 2, false, '11111111-1111-4111-8111-111111111111'),
  ('73000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001',
   'c2000000-0000-4000-8000-000000000001', 'Oil', 'bottle',
   0, 1, 2, false, '11111111-1111-4111-8111-111111111111');

INSERT INTO public.stock_lots (
  id, household_id, item_id, quantity, purchased_at
) VALUES
  ('83000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001',
   '71000000-0000-4000-8000-000000000002', 2, now()),
  ('84000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001',
   '72000000-0000-4000-8000-000000000002', 2, now());

SELECT has_table('public', 'shopping_list_items', 'shopping_list_items table exists');
SELECT ok(
  has_table_privilege('authenticated', 'public.shopping_list_items', 'SELECT')
    AND has_table_privilege('authenticated', 'public.shopping_list_items', 'INSERT')
    AND has_table_privilege('authenticated', 'public.shopping_list_items', 'UPDATE'),
  'authenticated has shopping list read and status mutation privileges'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.shopping_list_items', 'DELETE'),
  'authenticated cannot directly delete shopping list rows'
);
SELECT is(
  (SELECT count(*)::integer
   FROM pg_indexes
   WHERE schemaname = 'public'
     AND tablename = 'shopping_list_items'
     AND indexname = 'shopping_list_items_hh_item_open_key'),
  1,
  'partial household-scoped open item index exists'
);

SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;
SELECT is(
  (SELECT count(*)::integer FROM public.shopping_list_items),
  0,
  'viewer can select shopping list items'
);
SELECT throws_ok(
  $$INSERT INTO public.shopping_list_items (
      household_id, item_id, quantity, source, status
    ) VALUES (
      'a1000000-0000-4000-8000-000000000001',
      '71000000-0000-4000-8000-000000000002',
      1, 'manual', 'open'
    )$$,
  '42501', NULL, 'viewer cannot insert shopping list items'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;

INSERT INTO public.shopping_list_items (
  household_id, item_id, quantity, source, status
) VALUES (
  'a1000000-0000-4000-8000-000000000001',
  '71000000-0000-4000-8000-000000000002',
  1, 'manual', 'open'
);

SELECT throws_ok(
  $$INSERT INTO public.shopping_list_items (
      household_id, item_id, quantity, source, status
    ) VALUES (
      'a1000000-0000-4000-8000-000000000001',
      '71000000-0000-4000-8000-000000000002',
      2, 'auto', 'open'
    )$$,
  '23505', NULL, 'partial unique index prevents duplicate open item rows'
);

SELECT is(
  (SELECT public.stock_consume(
    'a1000000-0000-4000-8000-000000000001',
    '72000000-0000-4000-8000-000000000002',
    2,
    '85000000-0000-4000-8000-000000000002'
  )->>'delta')::integer,
  -2,
  'stock_consume creates a stock movement below minimum'
);

SELECT is(
  (SELECT quantity::integer
   FROM public.shopping_list_items
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '72000000-0000-4000-8000-000000000002'
     AND source = 'auto'
     AND status = 'open'),
  2,
  'quantity drop below minimum creates or updates an auto shopping row'
);

SELECT is(
  (SELECT public.stock_purchase(
    'a1000000-0000-4000-8000-000000000001',
    '72000000-0000-4000-8000-000000000002',
    2,
    '86000000-0000-4000-8000-000000000002'
  )->>'delta')::integer,
  2,
  'stock_purchase replenishes the item'
);

SELECT is(
  (SELECT status
   FROM public.shopping_list_items
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '72000000-0000-4000-8000-000000000002'
     AND source = 'auto'),
  'dismissed',
  'replenished stock dismisses an auto shopping row'
);

SELECT public.stock_purchase(
  'a1000000-0000-4000-8000-000000000001',
  '71000000-0000-4000-8000-000000000002',
  1,
  '87000000-0000-4000-8000-000000000002'
);

SELECT is(
  (SELECT status
   FROM public.shopping_list_items
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '71000000-0000-4000-8000-000000000002'
     AND source = 'manual'),
  'open',
  'replenished stock does not dismiss a manual shopping row'
);

INSERT INTO public.shopping_list_items (
  household_id, item_id, quantity, source, status
) VALUES (
  'a1000000-0000-4000-8000-000000000001',
  '73000000-0000-4000-8000-000000000002',
  1, 'manual', 'open'
);

SELECT is(
  ((public.complete_shopping_trip(
    'a1000000-0000-4000-8000-000000000001',
    '82000000-0000-4000-8000-000000000002',
    'f2000000-0000-4000-8000-000000000001',
    25000,
    now(),
    jsonb_build_array(jsonb_build_object(
      'item_id', '73000000-0000-4000-8000-000000000002',
      'shopping_item_id', (SELECT id FROM public.shopping_list_items
                           WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
                             AND item_id = '73000000-0000-4000-8000-000000000002'),
      'quantity', 2,
      'expiry_date', '2027-01-10',
      'unit_price', 12500,
      'brand', 'Test Brand',
      'size_unit', 'bottle',
      'client_op_id', '88000000-0000-4000-8000-000000000002'
    ))
  ))->>'ok')::boolean,
  true,
  'complete_shopping_trip succeeds'
);

SELECT is(
  (SELECT count(*)::integer
   FROM public.purchases
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND id = '82000000-0000-4000-8000-000000000002'),
  1,
  'complete_shopping_trip creates a purchase'
);
SELECT is(
  (SELECT count(*)::integer
   FROM public.stock_lots
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '73000000-0000-4000-8000-000000000002'
     AND purchase_id = '82000000-0000-4000-8000-000000000002'),
  1,
  'complete_shopping_trip creates a lot'
);
SELECT is(
  (SELECT count(*)::integer
   FROM public.stock_movements
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '73000000-0000-4000-8000-000000000002'
     AND type = 'purchase'),
  1,
  'complete_shopping_trip creates a purchase movement'
);
SELECT is(
  (SELECT status
   FROM public.shopping_list_items
   WHERE household_id = 'a1000000-0000-4000-8000-000000000001'
     AND item_id = '73000000-0000-4000-8000-000000000002'),
  'bought',
  'complete_shopping_trip marks the shopping item as bought'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
