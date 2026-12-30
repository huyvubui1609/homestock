BEGIN;

SELECT plan(107);

-- Fixtures (inserted as postgres, bypassing RLS)
INSERT INTO auth.users (id, instance_id, aud, role, email) VALUES
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-owner@example.com'),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-admin@example.com'),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-member@example.com'),
  ('44444444-4444-4444-8444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-viewer@example.com'),
  ('55555555-5555-4555-8555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-other@example.com'),
  ('66666666-6666-4666-8666-666666666666', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-wizard@example.com'),
  ('77777777-7777-4777-8777-777777777777', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-joiner1@example.com'),
  ('88888888-8888-4888-8888-888888888888', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-joiner2@example.com'),
  ('99999999-9999-4999-8999-999999999999', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-ratelimit@example.com'),
  ('00000000-0000-4000-8000-999999999991', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-window@example.com');

INSERT INTO public.households (id, name, created_by, deleted_at) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Household A', '11111111-1111-4111-8111-111111111111', NULL),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Household B', '55555555-5555-4555-8555-555555555555', NULL),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Household Deleted', '11111111-1111-4111-8111-111111111111', now());

INSERT INTO public.household_members (household_id, user_id, role) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222', 'admin'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'member'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '44444444-4444-4444-8444-444444444444', 'viewer'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '55555555-5555-4555-8555-555555555555', 'owner'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111', 'owner');

INSERT INTO public.profiles (id, display_name, last_household_id) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Owner', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('22222222-2222-4222-8222-222222222222', 'Admin', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('33333333-3333-4333-8333-333333333333', 'Member', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('44444444-4444-4444-8444-444444444444', 'Viewer', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('55555555-5555-4555-8555-555555555555', 'Other', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  ('66666666-6666-4666-8666-666666666666', 'Wizard User', NULL),
  ('77777777-7777-4777-8777-777777777777', 'Joiner One', NULL),
  ('88888888-8888-4888-8888-888888888888', 'Joiner Two', NULL),
  ('99999999-9999-4999-8999-999999999999', 'Rate Limited', NULL),
  ('00000000-0000-4000-8000-999999999991', 'Old Fails', NULL);

-- Seed one taxonomy row per table in Household A and B
INSERT INTO public.categories (id, household_id, parent_id, name, updated_at) VALUES
  ('c1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', NULL, 'Root A', '2020-01-01 00:00:00+00'),
  ('c1000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000001', 'Child A', '2020-01-01 00:00:00+00'),
  ('c2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', NULL, 'Root B', '2020-01-01 00:00:00+00');

INSERT INTO public.locations (id, household_id, name) VALUES
  ('d1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Kitchen A'),
  ('d2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Kitchen B');

INSERT INTO public.persons (id, household_id, name, kind, color, linked_user_id) VALUES
  ('e1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Viewer Person', 'adult', '#2563eb', '44444444-4444-4444-8444-444444444444'),
  ('e2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Other Person', 'adult', '#16a34a', '55555555-5555-4555-8555-555555555555');

INSERT INTO public.stores (id, household_id, name, updated_at) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Market A', '2020-01-01 00:00:00+00'),
  ('f2000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Market B', '2020-01-01 00:00:00+00');

-- Pre-seeded invites for edge cases
INSERT INTO public.household_invites (id, household_id, role, token_hash, expires_at, max_uses, use_count, created_by) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('expired-token'::bytea), 'hex'), now() - interval '1 day', 5, 0, '11111111-1111-4111-8111-111111111111'),
  ('a1000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'member', encode(sha256('deleted-hh-token'::bytea), 'hex'), now() + interval '7 days', 5, 0, '11111111-1111-4111-8111-111111111111');

-- =============================================================================
-- Group 1: Shared templates privileges and seed counts (1-14)
-- =============================================================================
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 1
SELECT throws_ok($$SELECT * FROM public.category_templates$$, '42501', NULL, 'anon cannot select category_templates');
-- 2
SELECT throws_ok($$SELECT * FROM public.location_templates$$, '42501', NULL, 'anon cannot select location_templates');
-- 3
SELECT throws_ok($$SELECT * FROM public.item_templates$$, '42501', NULL, 'anon cannot select item_templates');
-- 4
SELECT throws_ok(
  $$INSERT INTO public.category_templates (key, name_vi, name_en) VALUES ('x', 'X', 'X')$$,
  '42501', NULL, 'anon cannot insert category_templates'
);
-- 5
SELECT throws_ok(
  $$UPDATE public.location_templates SET name_en = 'X'$$,
  '42501', NULL, 'anon cannot update location_templates'
);
-- 6
SELECT throws_ok(
  $$DELETE FROM public.item_templates$$,
  '42501', NULL, 'anon cannot delete item_templates'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
SET LOCAL ROLE authenticated;
-- 7
SELECT is((SELECT count(*)::integer FROM public.category_templates), 28, 'authenticated reads all 28 seeded category_templates');
-- 8
SELECT is((SELECT count(*)::integer FROM public.location_templates), 9, 'authenticated reads all 9 seeded location_templates');
-- 9
SELECT is((SELECT count(*)::integer FROM public.item_templates), 36, 'authenticated reads all 36 seeded item_templates');
-- 10
SELECT throws_ok(
  $$INSERT INTO public.category_templates (key, name_vi, name_en) VALUES ('bad', 'Bad', 'Bad')$$,
  '42501', NULL, 'authenticated cannot insert category_templates'
);
-- 11
SELECT throws_ok(
  $$UPDATE public.category_templates SET name_en = 'Hacked'$$,
  '42501', NULL, 'authenticated cannot update category_templates'
);
-- 12
SELECT throws_ok(
  $$DELETE FROM public.category_templates$$,
  '42501', NULL, 'authenticated cannot delete category_templates'
);
-- 13
SELECT throws_ok(
  $$INSERT INTO public.location_templates (key, name_vi, name_en) VALUES ('bad', 'Bad', 'Bad')$$,
  '42501', NULL, 'authenticated cannot insert location_templates'
);
-- 14
SELECT throws_ok(
  $$INSERT INTO public.item_templates (category_template_id, name_vi, name_en, unit_label)
    VALUES ('10000000-0000-4000-8000-000000000011', 'Bad', 'Bad', 'chai')$$,
  '42501', NULL, 'authenticated cannot insert item_templates'
);
RESET ROLE;

-- =============================================================================
-- Group 2: create_household_wizard and get_my_households (15-27)
-- =============================================================================
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 15
SELECT throws_ok(
  $$SELECT public.create_household_wizard('Anon Home', 'VND', 'Asia/Ho_Chi_Minh', ARRAY['core'])$$,
  '42501', NULL, 'anon cannot execute create_household_wizard'
);
-- 16
SELECT throws_ok(
  $$SELECT * FROM public.get_my_households()$$,
  '42501', NULL, 'anon cannot execute get_my_households'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '66666666-6666-4666-8666-666666666666', true);
SET LOCAL ROLE authenticated;
-- 17
SELECT throws_ok(
  $$SELECT public.create_household_wizard('   ', 'VND', 'Asia/Ho_Chi_Minh', ARRAY['core'])$$,
  '22023', NULL, 'create_household_wizard rejects blank household name'
);
-- 18
SELECT throws_ok(
  $$SELECT public.create_household_wizard('Bad Currency', 'vn', 'Asia/Ho_Chi_Minh', ARRAY['core'])$$,
  '22023', NULL, 'create_household_wizard rejects invalid currency code'
);
-- 19
SELECT is(
  (public.create_household_wizard('Wizard Home', 'VND', 'Asia/Ho_Chi_Minh', ARRAY['baby', 'pets'])->>'categories_count')::integer,
  25,
  'create_household_wizard copies core + selected group category templates (19 + 3 + 3)'
);
-- 20
SELECT is(
  (SELECT count(*)::integer
   FROM public.categories c
   JOIN public.profiles p ON p.last_household_id = c.household_id
   WHERE p.id = '66666666-6666-4666-8666-666666666666'),
  25,
  'wizard updates profile last_household_id and household owner sees copied categories'
);
-- 21
SELECT is(
  (SELECT count(*)::integer
   FROM public.locations l
   JOIN public.profiles p ON p.last_household_id = l.household_id
   WHERE p.id = '66666666-6666-4666-8666-666666666666'),
  9,
  'create_household_wizard copies all 9 location templates'
);
-- 22
SELECT is(
  (SELECT count(*)::integer
   FROM public.categories c
   JOIN public.category_templates ct ON ct.id = c.template_id
   JOIN public.profiles p ON p.last_household_id = c.household_id
   WHERE p.id = '66666666-6666-4666-8666-666666666666'
     AND ct.group_tag = 'cosmetics'),
  0,
  'create_household_wizard does not copy unselected cosmetics templates'
);
-- 23
SELECT is(
  (SELECT count(*)::integer
   FROM public.categories child_cat
   JOIN public.category_templates child_tpl ON child_tpl.id = child_cat.template_id
   JOIN public.categories parent_cat
     ON parent_cat.household_id = child_cat.household_id
    AND parent_cat.id = child_cat.parent_id
   JOIN public.profiles p ON p.last_household_id = child_cat.household_id
   WHERE p.id = '66666666-6666-4666-8666-666666666666'
     AND child_tpl.parent_id IS NOT NULL
     AND parent_cat.template_id = child_tpl.parent_id),
  19,
  'create_household_wizard preserves 2-level category parent_id mapping (15 core + 2 baby + 2 pets)'
);
-- 24
SELECT is(
  (SELECT count(*)::integer
   FROM public.persons pe
   JOIN public.profiles p ON p.last_household_id = pe.household_id
   WHERE p.id = '66666666-6666-4666-8666-666666666666'
     AND pe.linked_user_id = '66666666-6666-4666-8666-666666666666'
     AND pe.kind = 'adult'
     AND pe.name = 'Wizard User'),
  1,
  'create_household_wizard creates default adult person linked to caller'
);
-- 25
SELECT is(
  (SELECT role FROM public.get_my_households()),
  'owner',
  'get_my_households returns owner role for newly created household'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
SET LOCAL ROLE authenticated;
-- 26
SELECT is(
  (SELECT count(*)::integer FROM public.get_my_households()),
  1,
  'get_my_households excludes soft-deleted and foreign households'
);
-- 27
SELECT is(
  (SELECT member_count FROM public.get_my_households()),
  4::bigint,
  'get_my_households returns accurate member_count for household A'
);
RESET ROLE;

-- =============================================================================
-- Group 3: Taxonomy constraints, composite FKs, triggers, and RLS (28-56)
-- =============================================================================
-- 28
SELECT throws_ok(
  $$INSERT INTO public.categories (household_id, parent_id, name)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c2000000-0000-4000-8000-000000000001', 'Cross Household')$$,
  '23503', NULL, 'categories composite FK blocks cross-household parent_id'
);
-- 29
SELECT throws_ok(
  $$INSERT INTO public.categories (household_id, parent_id, name)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000002', 'Level 3')$$,
  '23514', NULL, 'categories trigger blocks 3-level nesting'
);
-- 30
SELECT throws_ok(
  $$UPDATE public.categories
    SET parent_id = 'c1000000-0000-4000-8000-000000000002'
    WHERE id = 'c1000000-0000-4000-8000-000000000001'$$,
  '23514', NULL, 'categories trigger blocks reparenting a root category that has children'
);
-- 31
SELECT throws_ok(
  $$INSERT INTO public.categories (id, household_id, parent_id, name)
    VALUES ('c1000000-0000-4000-8000-000000000099', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'c1000000-0000-4000-8000-000000000099', 'Self')$$,
  '23514', NULL, 'categories check constraint blocks self-parenting'
);
-- 32
SELECT throws_ok(
  $$INSERT INTO public.persons (household_id, name, kind, linked_user_id)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Outsider', 'adult', '55555555-5555-4555-8555-555555555555')$$,
  '23503', NULL, 'persons composite FK blocks linking a user from another household'
);
-- 33
SELECT throws_ok(
  $$INSERT INTO public.persons (household_id, name, kind, linked_user_id)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Duplicate Viewer', 'adult', '44444444-4444-4444-8444-444444444444')$$,
  '23505', NULL, 'persons blocks duplicate active linked_user_id in same household'
);
-- 34
SELECT throws_ok(
  $$INSERT INTO public.persons (household_id, name, kind)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Invalid Kind', 'robot')$$,
  '23514', NULL, 'persons check constraint rejects invalid kind'
);
-- 35
SELECT throws_ok(
  $$INSERT INTO public.persons (household_id, name, kind, color)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Bad Color', 'adult', 'blue')$$,
  '23514', NULL, 'persons check constraint rejects non-hex color'
);

-- anon denied taxonomy tables
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 36
SELECT throws_ok($$SELECT * FROM public.categories$$, '42501', NULL, 'anon cannot select categories');
-- 37
SELECT throws_ok($$SELECT * FROM public.locations$$, '42501', NULL, 'anon cannot select locations');
-- 38
SELECT throws_ok($$SELECT * FROM public.persons$$, '42501', NULL, 'anon cannot select persons');
-- 39
SELECT throws_ok($$SELECT * FROM public.stores$$, '42501', NULL, 'anon cannot select stores');
RESET ROLE;

-- Multi-tenant isolation: Household B owner cannot see Household A rows
SELECT set_config('request.jwt.claims', '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '55555555-5555-4555-8555-555555555555', true);
SET LOCAL ROLE authenticated;
-- 40
SELECT results_eq(
  $$SELECT id FROM public.categories$$,
  $$VALUES ('c2000000-0000-4000-8000-000000000001'::uuid)$$,
  'household B owner sees only household B categories'
);
-- 41
SELECT results_eq(
  $$SELECT id FROM public.locations$$,
  $$VALUES ('d2000000-0000-4000-8000-000000000001'::uuid)$$,
  'household B owner sees only household B locations'
);
-- 42
SELECT results_eq(
  $$SELECT id FROM public.persons$$,
  $$VALUES ('e2000000-0000-4000-8000-000000000001'::uuid)$$,
  'household B owner sees only household B persons'
);
-- 43
SELECT results_eq(
  $$SELECT id FROM public.stores$$,
  $$VALUES ('f2000000-0000-4000-8000-000000000001'::uuid)$$,
  'household B owner sees only household B stores'
);
RESET ROLE;

-- viewer can read Household A taxonomy but cannot write
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
SET LOCAL ROLE authenticated;
-- 44
SELECT is((SELECT count(*)::integer FROM public.categories), 2, 'viewer reads household A categories');
-- 45
SELECT throws_ok(
  $$INSERT INTO public.categories (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Nope')$$,
  '42501', NULL, 'viewer cannot insert categories'
);
RESET ROLE;

-- member cannot write taxonomy
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;
-- 46
SELECT throws_ok(
  $$INSERT INTO public.categories (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Nope')$$,
  '42501', NULL, 'member cannot insert categories'
);
-- 47
SELECT throws_ok(
  $$INSERT INTO public.locations (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Nope')$$,
  '42501', NULL, 'member cannot insert locations'
);
-- 48
SELECT throws_ok(
  $$INSERT INTO public.persons (household_id, name, kind) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Nope', 'baby')$$,
  '42501', NULL, 'member cannot insert persons'
);
-- 49
SELECT throws_ok(
  $$INSERT INTO public.stores (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Nope')$$,
  '42501', NULL, 'member cannot insert stores'
);
RESET ROLE;

-- admin can insert/update taxonomy, cannot forge created_by, reassign household_id, or hard delete
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 50
SELECT lives_ok(
  $$INSERT INTO public.categories (household_id, name, created_by)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Admin Cat', '22222222-2222-4222-8222-222222222222')$$,
  'admin can insert category in own household'
);
-- 51
SELECT lives_ok(
  $$INSERT INTO public.locations (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Admin Loc')$$,
  'admin can insert location in own household'
);
-- 52
SELECT lives_ok(
  $$INSERT INTO public.persons (household_id, name, kind, color)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Baby', 'baby', '#f59e0b')$$,
  'admin can insert person in own household'
);
-- 53
SELECT lives_ok(
  $$INSERT INTO public.stores (household_id, name) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Admin Store')$$,
  'admin can insert store in own household'
);
-- 54
SELECT throws_ok(
  $$INSERT INTO public.stores (household_id, name, created_by)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Forged', '11111111-1111-4111-8111-111111111111')$$,
  '42501', NULL, 'admin cannot forge created_by on taxonomy insert'
);
-- 55
SELECT throws_ok(
  $$UPDATE public.stores SET household_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    WHERE id = 'f1000000-0000-4000-8000-000000000001'$$,
  '42501', NULL, 'admin cannot reassign household_id on stores'
);
-- 56
SELECT throws_ok(
  $$DELETE FROM public.stores WHERE id = 'f1000000-0000-4000-8000-000000000001'$$,
  '42501', NULL, 'admin cannot hard-delete stores'
);
RESET ROLE;

-- =============================================================================
-- Group 4: Invites, token_hash secrecy, locking, and rate limiting (57-90)
-- =============================================================================
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 57
SELECT throws_ok(
  $$SELECT id FROM public.household_invites$$,
  '42501', NULL, 'anon cannot select household_invites'
);
-- 58
SELECT throws_ok(
  $$SELECT * FROM public.invite_attempts$$,
  '42501', NULL, 'anon cannot select invite_attempts'
);
-- 59
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('anon'::bytea), 'hex'))$$,
  '42501', NULL, 'anon cannot execute create_invite'
);
-- 60
SELECT throws_ok(
  $$SELECT public.invite_accept(encode(sha256('anon'::bytea), 'hex'))$$,
  '42501', NULL, 'anon cannot execute invite_accept'
);
-- 61
SELECT throws_ok(
  $$SELECT public.revoke_invite('a1000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'anon cannot execute revoke_invite'
);
RESET ROLE;

-- member cannot access invites, invite_attempts, or invite RPCs
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
SET LOCAL ROLE authenticated;
-- 62
SELECT is(
  (SELECT count(*)::integer FROM public.household_invites WHERE household_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'member cannot view household invite metadata'
);
-- 63
SELECT throws_ok($$SELECT * FROM public.invite_attempts$$, '42501', NULL, 'authenticated cannot select invite_attempts');
-- 64
SELECT throws_ok(
  $$INSERT INTO public.invite_attempts (user_id, success) VALUES ('33333333-3333-4333-8333-333333333333', false)$$,
  '42501', NULL, 'authenticated cannot insert invite_attempts directly'
);
-- 65
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('member-inv'::bytea), 'hex'))$$,
  '42501', NULL, 'member cannot create invites'
);
-- 66
SELECT throws_ok(
  $$SELECT public.revoke_invite('a1000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'member cannot revoke invites'
);
RESET ROLE;

-- admin invite boundaries (ADR 0033) and token_hash secrecy (SEC-05)
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 67
SELECT throws_ok(
  $$SELECT token_hash FROM public.household_invites$$,
  '42501', NULL, 'admin cannot select token_hash column'
);
-- 68
SELECT throws_ok(
  $$INSERT INTO public.household_invites (household_id, role, token_hash, expires_at)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('direct'::bytea), 'hex'), now() + interval '1 day')$$,
  '42501', NULL, 'admin cannot insert household_invites directly'
);
-- 69
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'admin', encode(sha256('adm-by-adm'::bytea), 'hex'))$$,
  '42501', NULL, 'admin cannot create admin invite'
);
-- 70
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner', encode(sha256('own-by-adm'::bytea), 'hex'))$$,
  '42501', NULL, 'admin cannot create owner invite'
);
-- 71
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', 'not-a-sha256-hash')$$,
  '22023', NULL, 'create_invite rejects malformed token_hash'
);
-- 72
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('past'::bytea), 'hex'), now() - interval '1 hour', 1)$$,
  '22023', NULL, 'create_invite rejects past expiry'
);
-- 73
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('zero-max'::bytea), 'hex'), now() + interval '1 day', 0)$$,
  '22023', NULL, 'create_invite rejects non-positive max_uses'
);
-- 74
SELECT lives_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member', encode(sha256('valid-member-1'::bytea), 'hex'), now() + interval '7 days', 1)$$,
  'admin can create member invite with max_uses = 1'
);
-- 75
SELECT lives_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'viewer', encode(sha256('to-revoke'::bytea), 'hex'), now() + interval '7 days', 5)$$,
  'admin can create viewer invite'
);
-- 76
SELECT is(
  (SELECT count(*)::integer FROM (SELECT id FROM public.household_invites WHERE household_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') sub),
  3,
  'admin sees metadata of household A invites (1 seeded + 2 created)'
);
RESET ROLE;

-- owner invite rules
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
SET LOCAL ROLE authenticated;
-- 77
SELECT lives_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'admin', encode(sha256('valid-admin-inv'::bytea), 'hex'), now() + interval '7 days', 5)$$,
  'owner can create admin invite'
);
-- 78
SELECT throws_ok(
  $$SELECT public.create_invite('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner', encode(sha256('own-by-own'::bytea), 'hex'))$$,
  '42501', NULL, 'owner cannot create owner invite'
);
RESET ROLE;

-- other household owner cannot revoke household A invite
SELECT set_config('request.jwt.claims', '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '55555555-5555-4555-8555-555555555555', true);
SET LOCAL ROLE authenticated;
-- 79
SELECT throws_ok(
  $$SELECT public.revoke_invite('a1000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'other household owner cannot revoke household A invite'
);
RESET ROLE;

-- admin revokes the viewer invite (lookup id as postgres)
DO $$
DECLARE
  v_revoke_id uuid;
BEGIN
  SELECT id INTO v_revoke_id
  FROM public.household_invites
  WHERE token_hash = encode(sha256('to-revoke'::bytea), 'hex');
  PERFORM set_config('homestock.test_revoke_id', v_revoke_id::text, true);
END;
$$;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 80
SELECT lives_ok(
  $$SELECT public.revoke_invite(current_setting('homestock.test_revoke_id')::uuid)$$,
  'admin can revoke household A invite'
);
RESET ROLE;

-- invite_accept flow: invalid, expired, revoked, deleted household, valid, idempotent already_member, max_uses
SELECT set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '77777777-7777-4777-8777-777777777777', true);
SET LOCAL ROLE authenticated;
-- 81
SELECT is(
  public.invite_accept(encode(sha256('nonexistent'::bytea), 'hex'))->>'error',
  'invalid_token',
  'invite_accept returns invalid_token for unknown hash'
);
-- 82
SELECT is(
  public.invite_accept(encode(sha256('expired-token'::bytea), 'hex'))->>'error',
  'expired',
  'invite_accept returns expired for expired invite'
);
-- 83
SELECT is(
  public.invite_accept(encode(sha256('to-revoke'::bytea), 'hex'))->>'error',
  'revoked',
  'invite_accept returns revoked for revoked invite'
);
-- 84
SELECT is(
  public.invite_accept(encode(sha256('deleted-hh-token'::bytea), 'hex'))->>'error',
  'invalid_token',
  'invite_accept rejects invite for soft-deleted household'
);
-- 85
SELECT is(
  (public.invite_accept(encode(sha256('valid-member-1'::bytea), 'hex'))->>'ok')::boolean,
  true,
  'invite_accept accepts valid invite'
);
-- 86
SELECT is(
  (public.invite_accept(encode(sha256('valid-member-1'::bytea), 'hex'))->>'already_member')::boolean,
  true,
  'invite_accept returns already_member when caller already belongs to household'
);
RESET ROLE;

-- Verify use_count stayed 1 and failed attempts were committed
-- 87
SELECT is(
  (SELECT use_count FROM public.household_invites WHERE token_hash = encode(sha256('valid-member-1'::bytea), 'hex')),
  1,
  'use_count increments once and not again for already-member'
);
-- 88
SELECT is(
  (SELECT count(*)::integer FROM public.invite_attempts
   WHERE user_id = '77777777-7777-4777-8777-777777777777' AND success = false),
  4,
  'failed invite_accept calls persist rows in invite_attempts'
);

-- Second user hits max_uses_reached
SELECT set_config('request.jwt.claims', '{"sub":"88888888-8888-4888-8888-888888888888","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888888', true);
SET LOCAL ROLE authenticated;
-- 89
SELECT is(
  public.invite_accept(encode(sha256('valid-member-1'::bytea), 'hex'))->>'error',
  'max_uses_reached',
  'invite_accept enforces max_uses limit'
);
RESET ROLE;

-- Check FOR UPDATE lock presence & DB constraint
-- 90
SELECT ok(
  pg_get_functiondef('public.invite_accept(text)'::regprocedure) ILIKE '%FOR UPDATE%',
  'invite_accept locks household_invites row with FOR UPDATE'
);

-- 91: Direct constraint prevents use_count > max_uses
SELECT throws_ok(
  $$UPDATE public.household_invites
    SET use_count = 2
    WHERE token_hash = encode(sha256('valid-member-1'::bytea), 'hex')$$,
  '23514', NULL, 'household_invites check constraint forbids use_count > max_uses'
);

-- 92: Rate limit blocks 11th attempt even with a valid token
INSERT INTO public.invite_attempts (user_id, attempted_at, success)
SELECT '99999999-9999-4999-8999-999999999999', now() - interval '5 minutes', false
FROM generate_series(1, 10);

SELECT set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999999', true);
SET LOCAL ROLE authenticated;
SELECT is(
  public.invite_accept(encode(sha256('valid-admin-inv'::bytea), 'hex'))->>'error',
  'rate_limited',
  'invite_accept rejects caller after 10 failed attempts within 1 hour even with valid token'
);
RESET ROLE;

-- 93: Failed attempts older than 1 hour do not trigger rate limit
INSERT INTO public.invite_attempts (user_id, attempted_at, success)
SELECT '00000000-0000-4000-8000-999999999991', now() - interval '2 hours', false
FROM generate_series(1, 10);

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-999999999991","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-999999999991', true);
SET LOCAL ROLE authenticated;
SELECT is(
  (public.invite_accept(encode(sha256('valid-admin-inv'::bytea), 'hex'))->>'ok')::boolean,
  true,
  'invite_accept ignores failed attempts older than 1 hour'
);
RESET ROLE;

-- =============================================================================
-- Group 5: update_member_role & remove_member RPCs (ADR 0033) (94-107)
-- =============================================================================
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
-- 94
SELECT throws_ok(
  $$SELECT public.update_member_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'viewer')$$,
  '42501', NULL, 'anon cannot execute update_member_role'
);
-- 95
SELECT throws_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333')$$,
  '42501', NULL, 'anon cannot execute remove_member'
);
RESET ROLE;

-- admin role management boundaries
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SET LOCAL ROLE authenticated;
-- 96
SELECT lives_ok(
  $$SELECT public.update_member_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'viewer')$$,
  'admin can downgrade member to viewer'
);
-- 97
SELECT throws_ok(
  $$SELECT public.update_member_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'admin')$$,
  '42501', NULL, 'admin cannot promote member to admin'
);
-- 98
SELECT throws_ok(
  $$SELECT public.update_member_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'viewer')$$,
  '42501', NULL, 'admin cannot change owner role'
);
-- 99
SELECT throws_ok(
  $$SELECT public.update_member_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-999999999991', 'member')$$,
  '42501', NULL, 'admin cannot change another admin role'
);
-- 100
SELECT throws_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-999999999991')$$,
  '42501', NULL, 'admin cannot remove another admin'
);
-- 101
SELECT throws_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111')$$,
  '42501', NULL, 'admin cannot remove owner'
);
-- 102
SELECT lives_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '44444444-4444-4444-8444-444444444444')$$,
  'admin can remove viewer'
);
RESET ROLE;

-- Verify side effects of removing viewer: persons.linked_user_id cleared and profiles.last_household_id cleared
-- 103
SELECT is(
  (SELECT linked_user_id FROM public.persons WHERE id = 'e1000000-0000-4000-8000-000000000001'),
  NULL::uuid,
  'removing linked member sets persons.linked_user_id to NULL'
);
-- 104
SELECT is(
  (SELECT last_household_id FROM public.profiles WHERE id = '44444444-4444-4444-8444-444444444444'),
  NULL::uuid,
  'removing member clears profiles.last_household_id when it pointed to that household'
);

-- owner can remove an admin, cannot remove self
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
SET LOCAL ROLE authenticated;
-- 105
SELECT throws_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111')$$,
  '42501', NULL, 'owner cannot leave household without transferring ownership'
);
-- 106
SELECT lives_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-4000-8000-999999999991')$$,
  'owner can remove an admin'
);
RESET ROLE;

-- member can voluntarily leave via remove_member
SELECT set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '77777777-7777-4777-8777-777777777777', true);
SET LOCAL ROLE authenticated;
-- 107
SELECT lives_ok(
  $$SELECT public.remove_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '77777777-7777-4777-8777-777777777777')$$,
  'member can leave household voluntarily via remove_member'
);
RESET ROLE;

SELECT * FROM finish();

ROLLBACK;
