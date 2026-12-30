import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'server_configuration_error' }, 500);
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'unauthorized' }, 401);
  }

  try {
    const supabaseClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }

    const { data: ownedMemberships, error: membershipsError } =
      await supabaseAdmin
        .from('household_members')
        .select('household_id')
        .eq('user_id', user.id)
        .eq('role', 'owner');
    if (membershipsError) {
      return jsonResponse({ error: 'could_not_check_households' }, 500);
    }

    for (const membership of ownedMemberships ?? []) {
      const { data: household, error: householdError } = await supabaseAdmin
        .from('households')
        .select('id')
        .eq('id', membership.household_id)
        .is('deleted_at', null)
        .maybeSingle();
      if (householdError) {
        return jsonResponse({ error: 'could_not_check_households' }, 500);
      }
      if (!household) continue;

      const { count, error: countError } = await supabaseAdmin
        .from('household_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('household_id', household.id);
      if (countError) {
        return jsonResponse({ error: 'could_not_check_households' }, 500);
      }
      if ((count ?? 0) > 1) {
        return jsonResponse(
          {
            code: 'OWNER_MUST_TRANSFER',
            error: 'Vui lòng chuyển quyền chủ hộ trước khi xóa tài khoản',
          },
          400,
        );
      }
    }

    const { data: memberships } = await supabaseAdmin
      .from('household_members')
      .select('household_id')
      .eq('user_id', user.id);

    const householdIds = [
      ...new Set(
        (memberships ?? []).map((membership) => membership.household_id),
      ),
    ];

    for (const householdId of householdIds) {
      const { data: household } = await supabaseAdmin
        .from('households')
        .select('id')
        .eq('id', householdId)
        .is('deleted_at', null)
        .maybeSingle();
      if (!household) continue;

      const { count } = await supabaseAdmin
        .from('household_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('household_id', householdId);
      if ((count ?? 0) === 1) {
        await supabaseAdmin
          .from('households')
          .update({
            deleted_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', householdId)
          .is('deleted_at', null);
      }
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
      user.id,
    );
    if (deleteError) {
      return jsonResponse({ error: 'could_not_delete_account' }, 500);
    }

    return jsonResponse({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unexpected_error';
    return jsonResponse({ error: message }, 500);
  }
});
