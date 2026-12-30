BEGIN;

SELECT plan(12);

INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'deletion-owner@example.com'),
  ('70000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'deletion-member@example.com'),
  ('70000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'deletion-admin@example.com');

INSERT INTO public.households (id, name, created_by) VALUES
  ('71000000-0000-4000-8000-000000000001', 'Deletion Household', '70000000-0000-4000-8000-000000000001');

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', 'owner'),
  ('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000002', 'member'),
  ('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000003', 'admin');

INSERT INTO public.profiles (id, display_name) VALUES
  ('70000000-0000-4000-8000-000000000001', 'Deletion Owner'),
  ('70000000-0000-4000-8000-000000000002', 'Deletion Member'),
  ('70000000-0000-4000-8000-000000000003', 'Deletion Admin');

SELECT ok(
  has_function_privilege('authenticated', 'public.delete_household(uuid)', 'EXECUTE'),
  'authenticated can execute delete_household'
);

SELECT ok(
  has_function_privilege('authenticated', 'public.restore_household(uuid)', 'EXECUTE'),
  'authenticated can execute restore_household'
);

SELECT ok(
  has_function_privilege(
    'authenticated', 'public.transfer_household_ownership(uuid, uuid)', 'EXECUTE'
  ),
  'authenticated can execute transfer_household_ownership'
);

SET LOCAL role authenticated;
SELECT set_config('request.jwt.claim.sub', '70000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT lives_ok(
  $$SELECT public.delete_household('71000000-0000-4000-8000-000000000001')$$,
  'owner can soft-delete household'
);

-- RLS hides a soft-deleted household from its members, so read it as the table owner.
RESET ROLE;
SELECT is(
  (SELECT deleted_at IS NOT NULL FROM public.households
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  true,
  'soft delete sets deleted_at'
);
SET LOCAL role authenticated;

SELECT is(
  private.has_role('71000000-0000-4000-8000-000000000001', 'owner'),
  false,
  'soft-deleted household hides owner role'
);

SELECT lives_ok(
  $$SELECT public.restore_household('71000000-0000-4000-8000-000000000001')$$,
  'owner can restore household within 30 days'
);

SELECT is(
  (SELECT deleted_at IS NULL FROM public.households
   WHERE id = '71000000-0000-4000-8000-000000000001'),
  true,
  'restore clears deleted_at'
);

SELECT lives_ok(
  $$SELECT public.transfer_household_ownership(
    '71000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002'
  )$$,
  'owner can transfer ownership'
);

SELECT is(
  (SELECT role FROM public.household_members
   WHERE household_id = '71000000-0000-4000-8000-000000000001'
     AND user_id = '70000000-0000-4000-8000-000000000001'),
  'admin',
  'former owner becomes admin'
);

SELECT is(
  (SELECT role FROM public.household_members
   WHERE household_id = '71000000-0000-4000-8000-000000000001'
     AND user_id = '70000000-0000-4000-8000-000000000002'),
  'owner',
  'new owner receives owner role'
);

RESET ROLE;
SET LOCAL role authenticated;
SELECT set_config('request.jwt.claim.sub', '70000000-0000-4000-8000-000000000003', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_ok(
  $$SELECT public.transfer_household_ownership(
    '71000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002'
  )$$,
  '42501',
  NULL,
  'non-owner cannot transfer ownership'
);

SELECT * FROM finish();
ROLLBACK;
