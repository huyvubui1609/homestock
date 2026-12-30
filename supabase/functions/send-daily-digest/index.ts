import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

interface NeedsAttention {
  expired: Array<{ lot_id: string; item_name: string }>;
  expiring_soon: Array<{ lot_id: string; item_name: string }>;
  opened_past_pao: Array<{ lot_id: string; item_name: string }>;
  low_stock: Array<{
    item_id: string;
    item_name: string;
    shopping_list_item_id: string | null;
  }>;
  out_of_stock: Array<{ item_id: string; item_name: string }>;
  summary: Record<string, number>;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function isAuthorized(request: Request): boolean {
  const secret = Deno.env.get('CRON_SECRET');
  const cronHeader = request.headers.get('x-cron-secret');
  if (secret && cronHeader === secret) return true;

  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = request.headers.get('Authorization');
  return Boolean(
    serviceRoleKey && authorization === `Bearer ${serviceRoleKey}`,
  );
}

function getLocalHour(timezone: string): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date());
    const hour = parts.find((part) => part.type === 'hour')?.value;
    return hour == null ? null : Number(hour);
  } catch {
    return null;
  }
}

Deno.serve(async (request) => {
  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const vapidSubject =
    Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@localhost';
  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Missing Supabase configuration' }, 500);
  }
  if (!vapidPublicKey || !vapidPrivateKey) {
    return jsonResponse({ error: 'Missing VAPID configuration' }, 500);
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: households, error: householdsError } = await supabase
    .from('households')
    .select('id, name, timezone, digest_hour')
    .is('deleted_at', null);

  if (householdsError) {
    return jsonResponse({ error: householdsError.message }, 500);
  }

  let sent = 0;
  let skipped = 0;
  let removedSubscriptions = 0;

  for (const household of households ?? []) {
    const localHour = getLocalHour(household.timezone);
    if (localHour !== household.digest_hour) continue;

    const { data: members, error: membersError } = await supabase
      .from('household_members')
      .select('user_id')
      .eq('household_id', household.id);
    if (membersError) continue;

    const { data: attentionData, error: attentionError } = await supabase.rpc(
      'get_needs_attention',
      {
        p_household_id: household.id,
      },
    );
    if (attentionError) continue;
    const attention = attentionData as unknown as NeedsAttention;

    for (const member of members ?? []) {
      const userId = member.user_id;
      const { data: prefs } = await supabase
        .from('notification_prefs')
        .select('*')
        .eq('household_id', household.id)
        .eq('user_id', userId)
        .maybeSingle();

      const effectivePrefs = prefs ?? {
        expiry_soon: true,
        expired: true,
        low_stock: true,
        expiry_days_before: 7,
      };

      const alerts: Array<{
        kind: 'expired' | 'expiry_soon' | 'low_stock';
        refId: string;
        text: string;
      }> = [];

      if (effectivePrefs.expired) {
        for (const lot of attention.expired) {
          alerts.push({
            kind: 'expired',
            refId: lot.lot_id,
            text: `${lot.item_name} đã hết hạn`,
          });
        }
        for (const lot of attention.opened_past_pao) {
          alerts.push({
            kind: 'expired',
            refId: lot.lot_id,
            text: `${lot.item_name} đã mở quá thời hạn PAO`,
          });
        }
      }

      if (effectivePrefs.expiry_soon) {
        for (const lot of attention.expiring_soon) {
          alerts.push({
            kind: 'expiry_soon',
            refId: lot.lot_id,
            text: `${lot.item_name} sắp hết hạn`,
          });
        }
      }

      if (effectivePrefs.low_stock) {
        for (const item of attention.low_stock) {
          if (!item.shopping_list_item_id) continue;
          alerts.push({
            kind: 'low_stock',
            refId: item.shopping_list_item_id,
            text: `${item.item_name} sắp hết hàng`,
          });
        }
      }

      for (const alert of alerts) {
        const { data: existing } = await supabase
          .from('notification_log')
          .select('id')
          .eq('user_id', userId)
          .eq('kind', alert.kind)
          .eq('ref_id', alert.refId)
          .maybeSingle();

        if (existing) {
          skipped++;
          continue;
        }

        const { data: subscriptions } = await supabase
          .from('push_subscriptions')
          .select('id, endpoint, p256dh, auth')
          .eq('user_id', userId);

        let alertSent = false;
        for (const subscription of subscriptions ?? []) {
          try {
            await webpush.sendNotification(
              {
                endpoint: subscription.endpoint,
                keys: {
                  p256dh: subscription.p256dh,
                  auth: subscription.auth,
                },
              },
              JSON.stringify({
                title: 'Kho Nhà',
                body: alert.text,
                tag: `${alert.kind}-${alert.refId}`,
                url: '/',
              }),
            );
            sent++;
            alertSent = true;
            await supabase
              .from('push_subscriptions')
              .update({ last_used_at: new Date().toISOString() })
              .eq('id', subscription.id);
          } catch (error) {
            const statusCode =
              typeof error === 'object' &&
              error !== null &&
              'statusCode' in error
                ? Number((error as { statusCode?: unknown }).statusCode)
                : 0;
            if (statusCode === 404 || statusCode === 410) {
              await supabase
                .from('push_subscriptions')
                .delete()
                .eq('id', subscription.id);
              removedSubscriptions++;
            }
          }
        }

        if (alertSent) {
          await supabase.from('notification_log').insert({
            household_id: household.id,
            user_id: userId,
            kind: alert.kind,
            ref_id: alert.refId,
            sent_on: new Date().toISOString().slice(0, 10),
          });
        }
      }
    }
  }

  return jsonResponse({
    ok: true,
    sent,
    skipped,
    removed_subscriptions: removedSubscriptions,
  });
});
