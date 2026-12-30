-- Initial database foundation for homestock (Kho Nhà).
-- Private schema is excluded from PostgREST api.schemas in supabase/config.toml.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC, anon;

CREATE TABLE public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  currency text NOT NULL DEFAULT 'VND' CHECK (currency ~ '^[A-Z]{3}$'),
  timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh' CHECK (char_length(trim(timezone)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at timestamptz
);

CREATE INDEX households_created_by_idx
  ON public.households (created_by)
  WHERE created_by IS NOT NULL;

CREATE TABLE public.household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  nickname text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT household_members_household_user_key UNIQUE (household_id, user_id),
  CONSTRAINT household_members_household_id_key UNIQUE (household_id, id)
);

CREATE UNIQUE INDEX household_members_single_owner_idx
  ON public.household_members (household_id)
  WHERE (role = 'owner');

CREATE INDEX household_members_user_household_idx
  ON public.household_members (user_id, household_id);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) > 0),
  last_household_id uuid REFERENCES public.households(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_last_household_id_idx
  ON public.profiles (last_household_id)
  WHERE last_household_id IS NOT NULL;

CREATE OR REPLACE FUNCTION private.has_role(p_household_id uuid, p_min_role text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_min_rank integer;
BEGIN
  IF p_household_id IS NULL OR v_uid IS NULL THEN
    RETURN false;
  END IF;

  v_min_rank := CASE p_min_role
    WHEN 'owner' THEN 4
    WHEN 'admin' THEN 3
    WHEN 'member' THEN 2
    WHEN 'viewer' THEN 1
    ELSE NULL
  END;

  IF v_min_rank IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.household_members hm
    JOIN public.households h ON h.id = hm.household_id
    WHERE hm.household_id = p_household_id
      AND hm.user_id = v_uid
      AND h.deleted_at IS NULL
      AND CASE hm.role
        WHEN 'owner' THEN 4
        WHEN 'admin' THEN 3
        WHEN 'member' THEN 2
        WHEN 'viewer' THEN 1
        ELSE 0
      END >= v_min_rank
  );
END;
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, text) TO authenticated;

-- Allows a household creator to insert the initial owner row before any membership exists.
CREATE OR REPLACE FUNCTION private.can_claim_household_owner(p_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.households h
    WHERE h.id = p_household_id
      AND h.created_by = (SELECT auth.uid())
      AND h.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.household_members hm
        WHERE hm.household_id = p_household_id
      )
  );
$$;

REVOKE ALL ON FUNCTION private.can_claim_household_owner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_claim_household_owner(uuid) TO authenticated;

CREATE TRIGGER households_set_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households FORCE ROW LEVEL SECURITY;

ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members FORCE ROW LEVEL SECURITY;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.households FROM anon, authenticated;
GRANT SELECT, INSERT ON public.households TO authenticated;
GRANT UPDATE (name, currency, timezone, deleted_at) ON public.households TO authenticated;

REVOKE ALL ON public.household_members FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.household_members TO authenticated;
GRANT UPDATE (role, nickname) ON public.household_members TO authenticated;

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, INSERT ON public.profiles TO authenticated;
GRANT UPDATE (display_name, last_household_id) ON public.profiles TO authenticated;

-- households policies
CREATE POLICY households_select ON public.households
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(id, 'viewer')));

CREATE POLICY households_insert ON public.households
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND deleted_at IS NULL
  );

-- STABLE has_role evaluates against the statement snapshot so owner soft-delete passes WITH CHECK.
CREATE POLICY households_update ON public.households
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(id, 'admin')))
  WITH CHECK (
    (SELECT private.has_role(id, 'admin'))
    AND (
      deleted_at IS NULL
      OR (SELECT private.has_role(id, 'owner'))
    )
  );

-- household_members policies
CREATE POLICY household_members_select ON public.household_members
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY household_members_insert ON public.household_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      role = 'owner'
      AND user_id = (SELECT auth.uid())
      AND (SELECT private.can_claim_household_owner(household_id))
    )
    OR (
      role IN ('member', 'viewer')
      AND (SELECT private.has_role(household_id, 'admin'))
    )
    OR (
      role = 'admin'
      AND (SELECT private.has_role(household_id, 'owner'))
    )
  );

CREATE POLICY household_members_update ON public.household_members
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_role(household_id, 'owner'))
    OR (
      (SELECT private.has_role(household_id, 'admin'))
      AND role IN ('member', 'viewer')
    )
  )
  WITH CHECK (
    (
      (SELECT private.has_role(household_id, 'owner'))
      AND role IN ('owner', 'admin', 'member', 'viewer')
    )
    OR (
      (SELECT private.has_role(household_id, 'admin'))
      AND role IN ('member', 'viewer')
    )
  );

CREATE POLICY household_members_delete ON public.household_members
  FOR DELETE TO authenticated
  USING (
    role <> 'owner'
    AND (
      user_id = (SELECT auth.uid())
      OR (SELECT private.has_role(household_id, 'owner'))
      OR (
        (SELECT private.has_role(household_id, 'admin'))
        AND role IN ('member', 'viewer')
      )
    )
  );

-- profiles policies
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.household_members hm_self
      JOIN public.household_members hm_other
        ON hm_other.household_id = hm_self.household_id
      WHERE hm_self.user_id = (SELECT auth.uid())
        AND hm_other.user_id = public.profiles.id
    )
  );

CREATE POLICY profiles_insert ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND (
      last_household_id IS NULL
      OR (SELECT private.has_role(last_household_id, 'viewer'))
    )
  );

CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (
    id = (SELECT auth.uid())
    AND (
      last_household_id IS NULL
      OR (SELECT private.has_role(last_household_id, 'viewer'))
    )
  );
