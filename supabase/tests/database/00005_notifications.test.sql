BEGIN;

SELECT * FROM no_plan();

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('41000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notifications-owner@example.com'),
  ('42000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notifications-viewer@example.com');

INSERT INTO public.households (id, name, timezone, digest_hour, created_by) VALUES
  ('a4000000-0000-4000-8000-000000000001', 'Notification Household', 'Asia/Ho_Chi_Minh', 8,
   '41000000-0000-4000-8000-000000000001');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('a4000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', 'owner'),
  ('a4000000-0000-4000-8000-000000000001', '42000000-0000-4000-8000-000000000001', 'viewer');

INSERT INTO public.categories (id, household_id, name) VALUES
  ('c4000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'Health');

INSERT INTO public.items (
  id, household_id, category_id, name, unit_label, quantity,
  min_quantity, restock_to, track_expiry, pao_days, created_by
) VALUES
  ('74000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   'c4000000-0000-4000-8000-000000000001', 'Expired medicine', 'bottle',
   2, 1, 3, true, 30, '41000000-0000-4000-8000-000000000001'),
  ('75000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   'c4000000-0000-4000-8000-000000000001', 'Low shampoo', 'bottle',
   1, 2, 4, false, null, '41000000-0000-4000-8000-000000000001'),
  ('76000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   'c4000000-0000-4000-8000-000000000001', 'Empty soap', 'bottle',
   0, 1, 3, false, null, '41000000-0000-4000-8000-000000000001');

INSERT INTO public.stock_lots (
  id, household_id, item_id, quantity, effective_expiry, opened_at
) VALUES
  ('84000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   '74000000-0000-4000-8000-000000000001', 2,
   (CURRENT_DATE - 1), NULL),
  ('85000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   '74000000-0000-4000-8000-000000000001', 1,
   (CURRENT_DATE + 3), '2020-01-01T00:00:00+00');

INSERT INTO public.shopping_list_items (
  id, household_id, item_id, quantity, source, status
) VALUES
  ('94000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   '75000000-0000-4000-8000-000000000001', 3, 'auto', 'open');

INSERT INTO public.notification_prefs (
  user_id, household_id, expiry_soon, expired, low_stock, expiry_days_before
) VALUES
  ('42000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001',
   true, true, true, 7);

SELECT has_table('public', 'push_subscriptions', 'push_subscriptions table exists');
SELECT has_table('public', 'notification_prefs', 'notification_prefs table exists');
SELECT has_table('public', 'notification_log', 'notification_log table exists');

SELECT ok(
  has_table_privilege('authenticated', 'public.push_subscriptions', 'SELECT')
    AND has_table_privilege('authenticated', 'public.push_subscriptions', 'INSERT')
    AND has_table_privilege('authenticated', 'public.push_subscriptions', 'UPDATE')
    AND has_table_privilege('authenticated', 'public.push_subscriptions', 'DELETE'),
  'authenticated can manage own push subscriptions'
);

SELECT set_config('request.jwt.claims', '{"sub":"42000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '42000000-0000-4000-8000-000000000001', true);
SET LOCAL ROLE authenticated;

SELECT is(
  ((public.get_needs_attention(
    'a4000000-0000-4000-8000-000000000001'
  )->>'summary')::json->>'expired')::integer,
  1,
  'viewer receives expired lot count'
);

SELECT is(
  ((public.get_needs_attention(
    'a4000000-0000-4000-8000-000000000001'
  )->>'summary')::json->>'expiring_soon')::integer,
  1,
  'viewer receives expiring soon lot count'
);

SELECT is(
  ((public.get_needs_attention(
    'a4000000-0000-4000-8000-000000000001'
  )->>'summary')::json->>'low_stock')::integer,
  1,
  'viewer receives low stock count'
);

SELECT is(
  ((public.get_needs_attention(
    'a4000000-0000-4000-8000-000000000001'
  )->>'summary')::json->>'out_of_stock')::integer,
  1,
  'viewer receives out of stock count'
);

SELECT is(
  (SELECT count(*)::integer
   FROM public.notification_prefs
   WHERE household_id = 'a4000000-0000-4000-8000-000000000001'
     AND user_id = '42000000-0000-4000-8000-000000000001'),
  1,
  'viewer can select notification preferences'
);

RESET ROLE;

ROLLBACK;
