BEGIN;

SELECT plan(16);

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('90000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'fk-owner@example.com'),
  ('90000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'fk-member@example.com');

INSERT INTO public.households (id, name, created_by) VALUES
  ('91000000-0000-4000-8000-000000000001', 'User Deletion Household', '90000000-0000-4000-8000-000000000001');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('91000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'owner'),
  ('91000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000002', 'member');

INSERT INTO public.categories (id, household_id, name) VALUES
  ('92000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', 'Food');

INSERT INTO public.items (
  id, household_id, category_id, name, unit_label, created_by
) VALUES
  ('93000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001',
   '92000000-0000-4000-8000-000000000001', 'Milk', 'bottle',
   '90000000-0000-4000-8000-000000000002');

SELECT col_is_null('public', 'items', 'created_by', 'items.created_by is nullable');
SELECT col_is_null('public', 'purchases', 'created_by', 'purchases.created_by is nullable');
SELECT col_is_null(
  'public', 'stock_movements', 'created_by', 'stock_movements.created_by is nullable'
);

SELECT is(
  (SELECT confdeltype::text FROM pg_catalog.pg_constraint
   WHERE conname = 'items_created_by_fkey'
     AND conrelid = 'public.items'::regclass),
  'n',
  'items.created_by foreign key uses ON DELETE SET NULL'
);
SELECT is(
  (SELECT confdeltype::text FROM pg_catalog.pg_constraint
   WHERE conname = 'purchases_created_by_fkey'
     AND conrelid = 'public.purchases'::regclass),
  'n',
  'purchases.created_by foreign key uses ON DELETE SET NULL'
);
SELECT is(
  (SELECT confdeltype::text FROM pg_catalog.pg_constraint
   WHERE conname = 'stock_movements_created_by_fkey'
     AND conrelid = 'public.stock_movements'::regclass),
  'n',
  'stock_movements.created_by foreign key uses ON DELETE SET NULL'
);

SET LOCAL role authenticated;
SELECT set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT lives_ok(
  $$SELECT public.stock_purchase(
    p_household_id := '91000000-0000-4000-8000-000000000001',
    p_item_id := '93000000-0000-4000-8000-000000000001',
    p_quantity := 1,
    p_client_op_id := '94000000-0000-4000-8000-000000000001',
    p_purchase_id := '95000000-0000-4000-8000-000000000001'
  )$$,
  'member records a purchase'
);

RESET ROLE;

SELECT is(
  (SELECT created_by FROM public.items
   WHERE id = '93000000-0000-4000-8000-000000000001'),
  '90000000-0000-4000-8000-000000000002'::uuid,
  'item is authored by the member before deletion'
);
SELECT is(
  (SELECT created_by FROM public.purchases
   WHERE id = '95000000-0000-4000-8000-000000000001'),
  '90000000-0000-4000-8000-000000000002'::uuid,
  'purchase is authored by the member before deletion'
);
SELECT is(
  (SELECT created_by FROM public.stock_movements
   WHERE client_op_id = '94000000-0000-4000-8000-000000000001'),
  '90000000-0000-4000-8000-000000000002'::uuid,
  'stock movement is authored by the member before deletion'
);

SELECT lives_ok(
  $$DELETE FROM auth.users WHERE id = '90000000-0000-4000-8000-000000000002'$$,
  'deleting a user who authored inventory history succeeds'
);

-- A missing row yields NULL instead of true, so each check also proves the row survived.
SELECT is(
  (SELECT created_by IS NULL FROM public.items
   WHERE id = '93000000-0000-4000-8000-000000000001'),
  true,
  'item survives user deletion with created_by set to NULL'
);
SELECT is(
  (SELECT created_by IS NULL FROM public.purchases
   WHERE id = '95000000-0000-4000-8000-000000000001'),
  true,
  'purchase survives user deletion with created_by set to NULL'
);
SELECT is(
  (SELECT created_by IS NULL FROM public.stock_movements
   WHERE client_op_id = '94000000-0000-4000-8000-000000000001'),
  true,
  'stock movement survives user deletion with created_by set to NULL'
);

SET LOCAL role authenticated;
SELECT set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_ok(
  $$INSERT INTO public.items (
    id, household_id, category_id, name, unit_label, created_by
  ) VALUES (
    '96000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001',
    '92000000-0000-4000-8000-000000000001', 'Rice', 'bag', NULL
  )$$,
  '42501', NULL, 'client cannot insert an item without an author'
);
SELECT throws_ok(
  $$INSERT INTO public.purchases (id, household_id, created_by) VALUES (
    '97000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', NULL
  )$$,
  '42501', NULL, 'client cannot insert a purchase without an author'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
