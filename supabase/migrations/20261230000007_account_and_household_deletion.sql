-- Account and household deletion support for homestock.

CREATE OR REPLACE FUNCTION public.delete_household(p_household_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.has_role(p_household_id, 'owner') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;

  UPDATE public.households
  SET deleted_at = clock_timestamp(),
      updated_at = clock_timestamp()
  WHERE id = p_household_id
    AND deleted_at IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_household(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_household(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.restore_household(p_household_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_deleted_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.household_members hm
    WHERE hm.household_id = p_household_id
      AND hm.user_id = v_uid
      AND hm.role = 'owner'
  ) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;

  SELECT h.deleted_at
  INTO v_deleted_at
  FROM public.households h
  WHERE h.id = p_household_id;

  IF v_deleted_at IS NULL THEN
    RAISE EXCEPTION 'household is not deleted' USING ERRCODE = 'P0002';
  END IF;

  IF v_deleted_at <= clock_timestamp() - interval '30 days' THEN
    RAISE EXCEPTION 'household deletion is outside the 30-day recovery window'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.households
  SET deleted_at = NULL,
      updated_at = clock_timestamp()
  WHERE id = p_household_id;
END;
$$;

REVOKE ALL ON FUNCTION public.restore_household(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restore_household(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.transfer_household_ownership(
  p_household_id uuid,
  p_new_owner_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.has_role(p_household_id, 'owner') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;

  IF p_new_owner_id = v_uid THEN
    RAISE EXCEPTION 'new owner must be a different member' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.household_members hm
    JOIN public.households h ON h.id = hm.household_id
    WHERE hm.household_id = p_household_id
      AND hm.user_id = p_new_owner_id
      AND h.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'new owner must be an active household member'
      USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.household_members
  SET role = 'admin'
  WHERE household_id = p_household_id
    AND user_id = v_uid
    AND role = 'owner';

  UPDATE public.household_members
  SET role = 'owner'
  WHERE household_id = p_household_id
    AND user_id = p_new_owner_id;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_household_ownership(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_household_ownership(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.purge_expired_households()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.households
  WHERE deleted_at IS NOT NULL
    AND deleted_at < clock_timestamp() - interval '30 days';
END;
$$;

REVOKE ALL ON FUNCTION private.purge_expired_households() FROM PUBLIC, anon;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_namespace
    WHERE nspname = 'cron'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM cron.job
      WHERE jobname = 'purge-expired-households'
    ) THEN
      PERFORM cron.schedule(
        'purge-expired-households',
        '0 4 * * *',
        'SELECT private.purge_expired_households();'
      );
    END IF;
  END IF;
END;
$$;
