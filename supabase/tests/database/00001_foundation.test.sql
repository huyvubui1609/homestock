BEGIN;

SELECT plan(77);

-- Fixtures (inserted as postgres, bypassing RLS)
INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@example.com'),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'member@example.com'),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'viewer@example.com'),
  ('55555555-5555-5555-5555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'other@example.com'),
  ('66666666-6666-6666-6666-666666666666', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'newuser@example.com'),
  ('77777777-7777-7777-7777-777777777777', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'joiner@example.com'),
  ('88888888-8888-8888-8888-888888888888', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'unused@example.com');

INSERT INTO public.households (id, name, created_by, updated_at, deleted_at) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Household A', '11111111-1111-1111-1111-111111111111', '2020-01-01 00:00:00+00', NULL),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Household B', '55555555-5555-5555-5555-555555555555', '2020-01-01 00:00:00+00', NULL),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Household Deleted', '11111111-1111-1111-1111-111111111111', '2020-01-01 00:00:00+00', now());

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'admin'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'viewer'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '55555555-5555-5555-5555-555555555555', 'owner'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'owner');

INSERT INTO public.profiles (id, display_name, last_household_id, updated_at) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Owner', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2020-01-01 00:00:00+00'),
  ('22222222-2222-2222-2222-222222222222', 'Admin', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2020-01-01 00:00:00+00'),
  ('33333333-3333-3333-3333-333333333333', 'Member', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2020-01-01 00:00:00+00'),
  ('44444444-4444-4444-4444-444444444444', 'Viewer', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2020-01-01 00:00:00+00'),
  ('55555555-5555-5555-5555-555555555555', 'Other', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2020-01-01 00:00:00+00'),
  ('77777777-7777-7777-7777-777777777777', 'Joiner', NULL, '2020-01-01 00:00:00+00');

-- Group 1: Constraints and updated_at triggers (1-7)
-- 1
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'owner')$$,
  '23505',
  NULL,
  'household allows only one owner'
);

-- 2
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'viewer')$$,
  '23505',
  NULL,
  'household member cannot join the same household twice'
);

-- 3
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'superadmin')$$,
  '23514',
  NULL,
  'household member role must be a valid role'
);

-- 4
SELECT throws_ok(
  $$INSERT INTO public.profiles (id, display_name)
    VALUES ('66666666-6666-6666-6666-666666666666', '   ')$$,
  '23514',
  NULL,
  'profile display_name cannot be blank'
);

-- 5
SELECT throws_ok(
  $$INSERT INTO public.households (name) VALUES ('   ')$$,
  '23514',
  NULL,
  'household name cannot be blank'
);

-- 6
UPDATE public.profiles
  SET display_name = 'Owner Initial'
  WHERE id = '11111111-1111-1111-1111-111111111111';
SELECT ok(
  (SELECT updated_at > '2020-01-01 00:00:00+00'::timestamptz
   FROM public.profiles
   WHERE id = '11111111-1111-1111-1111-111111111111'),
  'profiles updated_at trigger refreshes timestamp on update'
);

-- 7
UPDATE public.households
  SET name = 'Household A'
  WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT ok(
  (SELECT updated_at > '2020-01-01 00:00:00+00'::timestamptz
   FROM public.households
   WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'households updated_at trigger refreshes timestamp on update'
);

-- Group 2: private.has_role privileges and hierarchy (8-24)
-- 8
SELECT is(
  has_schema_privilege('anon', 'private', 'USAGE'),
  false,
  'anon has no USAGE privilege on private schema'
);

-- 9
SELECT is(
  has_function_privilege('anon', 'private.has_role(uuid, text)', 'EXECUTE'),
  false,
  'anon has no EXECUTE privilege on private.has_role'
);

-- 10
SELECT is(
  EXISTS (
    SELECT 1
    FROM pg_proc f
    CROSS JOIN aclexplode(f.proacl) p
    WHERE f.oid = 'private.has_role(uuid, text)'::regprocedure
      AND p.grantee = 0
      AND p.privilege_type = 'EXECUTE'
  ),
  false,
  'PUBLIC has no EXECUTE privilege on private.has_role'
);

-- 11
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
SELECT throws_ok(
  $$SELECT private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'viewer')$$,
  '42501',
  NULL,
  'anon cannot execute private.has_role'
);
RESET ROLE;

-- 12-17: owner
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
-- 12
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner'), true, 'owner satisfies owner role');
-- 13
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'viewer'), true, 'owner satisfies viewer role');
-- 14
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'invalid_role'), false, 'unknown min role returns false');
-- 15
SELECT is(private.has_role('cccccccc-cccc-cccc-cccc-cccccccccccc', 'viewer'), false, 'soft-deleted household returns false');
-- 16
SELECT is(private.has_role('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'viewer'), false, 'other household returns false');
-- 17
SELECT is(private.has_role(NULL, 'viewer'), false, 'null household returns false');
RESET ROLE;

-- 18-19: admin
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 18
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin'), true, 'admin satisfies admin role');
-- 19
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner'), false, 'admin does not satisfy owner role');
RESET ROLE;

-- 20-21: member
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SET LOCAL ROLE authenticated;
-- 20
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'member'), true, 'member satisfies member role');
-- 21
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin'), false, 'member does not satisfy admin role');
RESET ROLE;

-- 22-23: viewer
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
-- 22
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'viewer'), true, 'viewer satisfies viewer role');
-- 23
SELECT is(private.has_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'member'), false, 'viewer does not satisfy member role');
RESET ROLE;

-- 24
SELECT is(
  has_function_privilege('anon', 'private.can_claim_household_owner(uuid)', 'EXECUTE'),
  false,
  'anon has no EXECUTE privilege on private.can_claim_household_owner'
);

-- Group 3: anon denied everything on all tables (25-36)
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 25
SELECT throws_ok($$SELECT * FROM public.profiles$$, '42501', NULL, 'anon cannot select profiles');
-- 26
SELECT throws_ok(
  $$INSERT INTO public.profiles (id, display_name) VALUES ('66666666-6666-6666-6666-666666666666', 'Anon')$$,
  '42501', NULL, 'anon cannot insert profiles'
);
-- 27
SELECT throws_ok(
  $$UPDATE public.profiles SET display_name = 'Anon'$$,
  '42501', NULL, 'anon cannot update profiles'
);
-- 28
SELECT throws_ok($$DELETE FROM public.profiles$$, '42501', NULL, 'anon cannot delete profiles');
-- 29
SELECT throws_ok($$SELECT * FROM public.households$$, '42501', NULL, 'anon cannot select households');
-- 30
SELECT throws_ok(
  $$INSERT INTO public.households (name) VALUES ('Anon Home')$$,
  '42501', NULL, 'anon cannot insert households'
);
-- 31
SELECT throws_ok(
  $$UPDATE public.households SET name = 'Anon Home'$$,
  '42501', NULL, 'anon cannot update households'
);
-- 32
SELECT throws_ok($$DELETE FROM public.households$$, '42501', NULL, 'anon cannot delete households');
-- 33
SELECT throws_ok($$SELECT * FROM public.household_members$$, '42501', NULL, 'anon cannot select household_members');
-- 34
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'viewer')$$,
  '42501', NULL, 'anon cannot insert household_members'
);
-- 35
SELECT throws_ok(
  $$UPDATE public.household_members SET role = 'owner'$$,
  '42501', NULL, 'anon cannot update household_members'
);
-- 36
SELECT throws_ok($$DELETE FROM public.household_members$$, '42501', NULL, 'anon cannot delete household_members');
RESET ROLE;

-- Group 4: public.profiles RLS (37-44)
-- 37
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
SELECT results_eq(
  $$SELECT id FROM public.profiles ORDER BY id$$,
  $$VALUES
    ('11111111-1111-1111-1111-111111111111'::uuid),
    ('22222222-2222-2222-2222-222222222222'::uuid),
    ('33333333-3333-3333-3333-333333333333'::uuid),
    ('44444444-4444-4444-4444-444444444444'::uuid)
  $$,
  'viewer sees only profiles sharing an active household'
);
RESET ROLE;

-- 38-40: newuser
SELECT set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
SET LOCAL ROLE authenticated;
-- 38
SELECT throws_ok(
  $$INSERT INTO public.profiles (id, display_name)
    VALUES ('88888888-8888-8888-8888-888888888888', 'Spoofed')$$,
  '42501',
  NULL,
  'authenticated user cannot insert a profile for another user'
);
-- 39
SELECT lives_ok(
  $$INSERT INTO public.profiles (id, display_name, last_household_id)
    VALUES ('66666666-6666-6666-6666-666666666666', 'New User', NULL)$$,
  'authenticated user can insert their own profile'
);
-- 40
SELECT throws_ok(
  $$UPDATE public.profiles
    SET last_household_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    WHERE id = '66666666-6666-6666-6666-666666666666'$$,
  '42501',
  NULL,
  'user cannot set last_household_id to a household they do not belong to'
);
RESET ROLE;

-- 41-44: owner
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
-- 41
SELECT throws_ok(
  $$UPDATE public.profiles
    SET last_household_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
    WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  NULL,
  'user cannot set last_household_id to a soft-deleted household'
);
-- 42
SELECT lives_ok(
  $$UPDATE public.profiles
    SET display_name = 'Owner Updated', last_household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'user can update their own profile with a valid household'
);
-- 43 (attempted update on another user affects 0 rows)
UPDATE public.profiles
  SET display_name = 'Hacked'
  WHERE id = '33333333-3333-3333-3333-333333333333';
-- 44
SELECT throws_ok(
  $$DELETE FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  NULL,
  'authenticated user cannot delete profiles directly'
);
RESET ROLE;
SELECT is(
  (SELECT display_name FROM public.profiles WHERE id = '33333333-3333-3333-3333-333333333333'),
  'Member',
  'user cannot modify another user profile'
);

-- Group 5: public.households RLS and creator flow (45-58)
-- 45
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
SELECT results_eq(
  $$SELECT id FROM public.households ORDER BY id$$,
  $$VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid)$$,
  'owner sees only active households they belong to'
);
RESET ROLE;

-- 46
SELECT set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', true);
SET LOCAL ROLE authenticated;
SELECT results_eq(
  $$SELECT id FROM public.households ORDER BY id$$,
  $$VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid)$$,
  'other household owner cannot see household A'
);
RESET ROLE;

-- 47-50: newuser creates household and claims ownership
SELECT set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
SET LOCAL ROLE authenticated;
-- 47
SELECT throws_ok(
  $$INSERT INTO public.households (id, name, created_by)
    VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Forged Home', '55555555-5555-5555-5555-555555555555')$$,
  '42501',
  NULL,
  'user cannot create household with forged created_by'
);
-- 48
SELECT lives_ok(
  $$INSERT INTO public.households (id, name, created_by)
    VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Household New', '66666666-6666-6666-6666-666666666666')$$,
  'authenticated user can create a household'
);
-- 49
SELECT lives_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd', '66666666-6666-6666-6666-666666666666', 'owner')$$,
  'household creator can join as initial owner'
);
-- 50
SELECT is(
  private.has_role('dddddddd-dddd-dddd-dddd-dddddddddddd', 'owner'),
  true,
  'household creator has owner role after joining'
);
RESET ROLE;

-- 51: viewer cannot update household
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
UPDATE public.households SET name = 'Viewer Hack' WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
RESET ROLE;
SELECT is(
  (SELECT name FROM public.households WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Household A',
  'viewer cannot rename household'
);

-- 52: member cannot update household
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SET LOCAL ROLE authenticated;
UPDATE public.households SET name = 'Member Hack' WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
RESET ROLE;
SELECT is(
  (SELECT name FROM public.households WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Household A',
  'member cannot rename household'
);

-- 53-55: admin can rename household but cannot soft-delete it
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 53
SELECT lives_ok(
  $$UPDATE public.households SET name = 'Household A Renamed' WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'admin can rename household'
);
-- 54
SELECT throws_ok(
  $$UPDATE public.households SET deleted_at = now() WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501',
  NULL,
  'admin cannot soft-delete household'
);
RESET ROLE;
-- 55
SELECT is(
  (SELECT name FROM public.households WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Household A Renamed',
  'admin rename persisted'
);

-- 56: no direct DELETE even for owner
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$DELETE FROM public.households WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501',
  NULL,
  'owner cannot hard-delete household directly'
);
RESET ROLE;

-- 57-58: owner can soft-delete household and immediately loses has_role access
SELECT set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
SET LOCAL ROLE authenticated;
-- 57
SELECT lives_ok(
  $$UPDATE public.households SET deleted_at = now() WHERE id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'$$,
  'owner can soft-delete their household'
);
-- 58
SELECT is(
  private.has_role('dddddddd-dddd-dddd-dddd-dddddddddddd', 'owner'),
  false,
  'owner loses active role after soft-deleting household'
);
RESET ROLE;

-- Group 6: public.household_members RLS (59-77)
-- 59
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
SELECT is(
  (SELECT count(*)::integer FROM public.household_members),
  4,
  'viewer sees only the 4 members of household A'
);
RESET ROLE;

-- 60
SELECT set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', true);
SET LOCAL ROLE authenticated;
SELECT is(
  (SELECT count(*)::integer FROM public.household_members),
  1,
  'other household owner sees only their own household membership'
);
RESET ROLE;

-- 61: viewer cannot insert member
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'member')$$,
  '42501',
  NULL,
  'viewer cannot add household members'
);
RESET ROLE;

-- 62: member cannot insert member
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'member')$$,
  '42501',
  NULL,
  'member cannot add household members'
);
RESET ROLE;

-- 63-69: admin membership management boundaries
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 63
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'admin')$$,
  '42501',
  NULL,
  'admin cannot add another admin'
);
-- 64
SELECT throws_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'owner')$$,
  '42501',
  NULL,
  'admin cannot add an owner'
);
-- 65
SELECT lives_ok(
  $$INSERT INTO public.household_members (household_id, user_id, role)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'viewer')$$,
  'admin can add a viewer'
);
-- 66
SELECT throws_ok(
  $$UPDATE public.household_members
    SET role = 'admin'
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '77777777-7777-7777-7777-777777777777'$$,
  '42501',
  NULL,
  'admin cannot promote a member to admin'
);
-- 67
SELECT lives_ok(
  $$UPDATE public.household_members
    SET role = 'member'
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '77777777-7777-7777-7777-777777777777'$$,
  'admin can change a viewer to member'
);
-- 68
SELECT throws_ok(
  $$UPDATE public.household_members
    SET household_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '77777777-7777-7777-7777-777777777777'$$,
  '42501',
  NULL,
  'authenticated cannot reassign household_id on household_members'
);
-- 69 (attempted update on owner affects 0 rows)
UPDATE public.household_members
  SET role = 'viewer'
  WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    AND user_id = '11111111-1111-1111-1111-111111111111';
RESET ROLE;
SELECT is(
  (SELECT role FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '11111111-1111-1111-1111-111111111111'),
  'owner',
  'admin cannot change owner role'
);

-- 70: owner promotes joiner to admin
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
SELECT lives_ok(
  $$UPDATE public.household_members
    SET role = 'admin'
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '77777777-7777-7777-7777-777777777777'$$,
  'owner can promote a member to admin'
);
RESET ROLE;

-- 71-72: admin cannot remove owner or another admin
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.household_members
  WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    AND user_id = '11111111-1111-1111-1111-111111111111';
DELETE FROM public.household_members
  WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    AND user_id = '77777777-7777-7777-7777-777777777777';
RESET ROLE;
-- 71
SELECT is(
  (SELECT count(*)::integer FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'admin cannot remove owner'
);
-- 72
SELECT is(
  (SELECT count(*)::integer FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '77777777-7777-7777-7777-777777777777'),
  1,
  'admin cannot remove another admin'
);

-- 73-75: owner cannot leave without transfer, can remove an admin
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.household_members
  WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    AND user_id = '11111111-1111-1111-1111-111111111111';
-- 74
SELECT lives_ok(
  $$DELETE FROM public.household_members
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '77777777-7777-7777-7777-777777777777'$$,
  'owner can remove an admin'
);
RESET ROLE;
-- 73
SELECT is(
  (SELECT count(*)::integer FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'owner cannot leave household without transferring ownership'
);
-- 75
SELECT is(
  (SELECT count(*)::integer FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '77777777-7777-7777-7777-777777777777'),
  0,
  'admin removed by owner is gone'
);

-- 76-77: viewer can leave household voluntarily
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
SET LOCAL ROLE authenticated;
-- 76
SELECT lives_ok(
  $$DELETE FROM public.household_members
    WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      AND user_id = '44444444-4444-4444-4444-444444444444'$$,
  'viewer can leave household'
);
RESET ROLE;
-- 77
SELECT is(
  (SELECT count(*)::integer FROM public.household_members
   WHERE household_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     AND user_id = '44444444-4444-4444-4444-444444444444'),
  0,
  'viewer who left is removed from household'
);

SELECT * FROM finish();

ROLLBACK;
