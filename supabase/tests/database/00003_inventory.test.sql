BEGIN;

SELECT * FROM no_plan();

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-owner@example.com'),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-admin@example.com'),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-member@example.com'),
  ('44444444-4444-4444-8444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-viewer@example.com'),
  ('55555555-5555-4555-8555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-other@example.com');

INSERT INTO public.households (id, name, created_by) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Inventory Household', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Other Household', '55555555-5555-4555-8555-555555555555');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222', 'admin'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'member'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '44444444-4444-4444-8444-444444444444', 'viewer'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '55555555-5555-4555-8555-555555555555', 'owner');

INSERT INTO public.categories (id, household_id, name) VALUES
  ('c1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Food');

INSERT INTO public.locations (id, household_id, name) VALUES
  ('d1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Kitchen');

INSERT INTO public.persons (id, household_id, name, kind) VALUES
  ('e1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Member', 'adult');

INSERT INTO public.stores (id, household_id, name) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Market');

INSERT INTO public.items (
  id, household_id, category_id, location_id, name, unit_label,
  quantity, min_quantity, restock_to, track_expiry, pao_days, created_by
) VALUES
  ('71000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   'c1000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001',
   'Milk', 'bottle', 0, 1, 3, true, 7, '11111111-1111-4111-8111-111111111111'),
  ('72000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   'c1000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001',
   'Rice', 'bag', 0, 1, 2, false, NULL, '11111111-1111-4111-8111-111111111111');

INSERT INTO public.item_persons (item_id, person_id, household_id) VALUES
  ('71000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

SELECT has_table('public', 'items', 'items table exists');
SELECT has_table('public', 'item_persons', 'item_persons table exists');
SELECT has_table('public', 'purchases', 'purchases table exists');
SELECT has_table('public', 'stock_lots', 'stock_lots table exists');
SELECT has_table('public', 'stock_movements', 'stock_movements table exists');

SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*)::integer FROM public.items), 2, 'owner can select inventory');
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*)::integer FROM public.items), 2, 'admin can select inventory');
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
SET LOCAL ROLE authenticated;

SELECT is((SELECT count(*)::integer FROM public.items), 2, 'viewer can select inventory');
-- RLS hides the row from a viewer UPDATE, so it matches nothing instead of raising.
UPDATE public.items SET name = 'Hacked' WHERE id = '71000000-0000-4000-8000-000000000001';
SELECT is(
  (SELECT name FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  'Milk',
  'viewer cannot update items'
);
SELECT throws_ok(
  $$SELECT public.stock_purchase('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '71000000-0000-4000-8000-000000000001', 1, '81000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'viewer cannot call stock_purchase'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$UPDATE public.items SET quantity = 99 WHERE id = '71000000-0000-4000-8000-000000000001'$$,
  '42501', NULL, 'direct quantity update is denied'
);
SELECT throws_ok(
  $$UPDATE public.items SET version = 99 WHERE id = '71000000-0000-4000-8000-000000000001'$$,
  '42501', NULL, 'direct version update is denied'
);

SELECT is(
  (public.stock_purchase(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '71000000-0000-4000-8000-000000000001',
    2,
    '81000000-0000-4000-8000-000000000001',
    '2027-01-10',
    25000,
    'f1000000-0000-4000-8000-000000000001',
    '82000000-0000-4000-8000-000000000001',
    'Brand A',
    1,
    'bottle',
    now()
  )).delta,
  2,
  'stock_purchase records a purchase movement'
);

SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  2,
  'stock_purchase updates item quantity'
);
SELECT is(
  (SELECT count(*)::integer FROM public.stock_lots
   WHERE household_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     AND item_id = '71000000-0000-4000-8000-000000000001'),
  1,
  'stock_purchase creates a stock lot'
);

SELECT is(
  (public.stock_purchase(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '71000000-0000-4000-8000-000000000001',
    2,
    '81000000-0000-4000-8000-000000000001'
  )).id,
  (SELECT id FROM public.stock_movements
   WHERE client_op_id = '81000000-0000-4000-8000-000000000001'),
  'duplicate client_op_id returns the existing movement'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  2,
  'duplicate purchase does not increment quantity twice'
);

UPDATE public.items
SET name = 'Fresh Milk'
WHERE id = '71000000-0000-4000-8000-000000000001';

-- The purchase above already bumped the version to 2: the trigger counts every UPDATE.
SELECT is(
  (SELECT version::integer FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  3,
  'valid metadata update increments item version'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  2,
  'metadata update preserves item quantity'
);

RESET ROLE;

-- Directly seed FEFO lots for consume and open tests.
INSERT INTO public.stock_lots (
  id, household_id, item_id, quantity, effective_expiry, purchased_at
) VALUES
  ('83000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '72000000-0000-4000-8000-000000000001', 2, '2027-05-01', '2027-01-01 00:00:00+00'),
  ('84000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '72000000-0000-4000-8000-000000000001', 3, '2027-03-01', '2027-01-02 00:00:00+00');
UPDATE public.items
SET quantity = 5
WHERE id = '72000000-0000-4000-8000-000000000001';

SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;

SELECT is(
  (public.stock_consume(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '72000000-0000-4000-8000-000000000001',
    3,
    '85000000-0000-4000-8000-000000000001'
  )).delta,
  -3,
  'stock_consume records an exact negative delta'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '72000000-0000-4000-8000-000000000001'),
  2,
  'stock_consume updates item quantity'
);
SELECT is(
  (SELECT quantity::integer FROM public.stock_lots
   WHERE id = '84000000-0000-4000-8000-000000000002'),
  0,
  'stock_consume drains the lot with the earliest effective expiry first'
);
SELECT is(
  (SELECT quantity::integer FROM public.stock_lots
   WHERE id = '83000000-0000-4000-8000-000000000001'),
  2,
  'stock_consume leaves the later-expiring lot untouched'
);

SELECT is(
  (public.stock_open(
    p_household_id := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    p_item_id := '72000000-0000-4000-8000-000000000001',
    p_client_op_id := '86000000-0000-4000-8000-000000000001',
    p_lot_id := '83000000-0000-4000-8000-000000000001'
  )).delta,
  0,
  'stock_open records a zero-delta movement'
);
SELECT is(
  (SELECT quantity::integer FROM public.stock_lots
   WHERE id = '83000000-0000-4000-8000-000000000001'),
  1,
  'stock_open leaves the remaining unopened lot quantity'
);
SELECT is(
  (SELECT count(*)::integer FROM public.stock_lots
   WHERE household_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     AND item_id = '72000000-0000-4000-8000-000000000001'
     AND opened_at IS NOT NULL),
  1,
  'stock_open creates one opened lot'
);

SELECT is(
  (public.stock_discard(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '72000000-0000-4000-8000-000000000001',
    '83000000-0000-4000-8000-000000000001',
    1,
    '87000000-0000-4000-8000-000000000001',
    'Expired'
  )).delta,
  -1,
  'stock_discard records a negative delta'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '72000000-0000-4000-8000-000000000001'),
  1,
  'stock_discard decreases item quantity'
);

SELECT is(
  (public.stock_adjust(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '72000000-0000-4000-8000-000000000001',
    4,
    '88000000-0000-4000-8000-000000000001',
    'Cycle count'
  )).delta,
  3,
  'stock_adjust records the exact adjustment delta'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '72000000-0000-4000-8000-000000000001'),
  4,
  'stock_adjust sets the exact item quantity'
);

SELECT is(
  (public.stock_undo(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.stock_movements
     WHERE client_op_id = '81000000-0000-4000-8000-000000000001'),
    '89000000-0000-4000-8000-000000000001'
  )).delta,
  -2,
  'stock_undo reverses a purchase delta'
);
SELECT is(
  (SELECT quantity::integer FROM public.items
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  0,
  'stock_undo restores item quantity'
);
SELECT throws_ok(
  $$SELECT public.stock_undo(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.stock_movements
     WHERE client_op_id = '81000000-0000-4000-8000-000000000001'),
    '8a000000-0000-4000-8000-000000000001'
  )$$,
  '23000', NULL, 'stock_undo rejects a double undo'
);

SELECT ok(
  json_typeof(public.get_household_snapshot('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')) = 'object',
  'get_household_snapshot returns a JSON object'
);
SELECT ok(
  public.get_household_snapshot('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')::jsonb
    ?& ARRAY['items', 'lots', 'shopping_list'],
  'snapshot contains inventory, lots, and shopping list keys'
);
SELECT is(
  (public.get_household_snapshot('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')->>'caller_role'),
  'member',
  'snapshot identifies the caller role'
);

RESET ROLE;

SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
SELECT throws_ok(
  $$SELECT public.get_household_snapshot('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,
  '42501', NULL, 'anon cannot execute get_household_snapshot'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$INSERT INTO public.items (
    id, household_id, category_id, name, unit_label, created_by
  ) VALUES (
    '73000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'c1000000-0000-4000-8000-000000000001', 'Eggs', 'box',
    '33333333-3333-4333-8333-333333333333'
  )$$,
  'member can insert an item with granted columns only'
);
SELECT throws_ok(
  $$INSERT INTO public.items (
    id, household_id, category_id, name, unit_label, created_by, quantity
  ) VALUES (
    '74000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'c1000000-0000-4000-8000-000000000001', 'Salt', 'bag',
    '33333333-3333-4333-8333-333333333333', 0
  )$$,
  '42501', NULL, 'item insert with quantity is denied'
);
SELECT throws_ok(
  $$INSERT INTO public.items (
    id, household_id, category_id, name, unit_label, created_by, created_at
  ) VALUES (
    '75000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'c1000000-0000-4000-8000-000000000001', 'Sugar', 'bag',
    '33333333-3333-4333-8333-333333333333', now()
  )$$,
  '42501', NULL, 'item insert with created_at is denied'
);

-- Queue replay relies on both results below when it re-sends an item_create.
SELECT throws_matching(
  $$INSERT INTO public.items (
    id, household_id, category_id, name, unit_label, created_by
  ) VALUES (
    '73000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'c1000000-0000-4000-8000-000000000001', 'Eggs', 'box',
    '33333333-3333-4333-8333-333333333333'
  )$$,
  '"items_(pkey|household_id_key)"',
  'repeated item insert fails on the item key'
);
SELECT lives_ok(
  $$INSERT INTO public.item_persons (item_id, person_id, household_id) VALUES
    ('71000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001',
     'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
    ('73000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001',
     'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  ON CONFLICT (item_id, person_id) DO NOTHING$$,
  'member can re-send person links with duplicates ignored'
);
SELECT is(
  (SELECT count(*)::integer FROM public.item_persons
   WHERE household_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  2,
  're-sent person links keep the existing link and add the new one'
);
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
