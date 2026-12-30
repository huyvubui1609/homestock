import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type NotificationPrefs =
  Database['public']['Tables']['notification_prefs']['Row'];

export interface NotificationPrefsUpdate {
  expiry_soon: boolean;
  expired: boolean;
  low_stock: boolean;
  expiry_days_before: number;
}

const defaultPrefs: NotificationPrefsUpdate = {
  expiry_soon: true,
  expired: true,
  low_stock: true,
  expiry_days_before: 7,
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function useNotifications(householdId: string | null) {
  const { user } = useAuth();
  const [permission, setPermission] =
    useState<NotificationPermission>(
      typeof Notification === 'undefined' ? 'default' : Notification.permission,
    );
  const [prefs, setPrefs] =
    useState<NotificationPrefsUpdate>(defaultPrefs);
  const [isLoadingPrefs, setIsLoadingPrefs] = useState(false);
  const [isUpdatingPrefs, setIsUpdatingPrefs] = useState(false);
  const [isPushBusy, setIsPushBusy] = useState(false);
  const [pushSubscription, setPushSubscription] =
    useState<PushSubscription | null>(null);

  const refreshSubscription = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushSubscription(null);
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    setPushSubscription(await registration.pushManager.getSubscription());
  }, []);

  useEffect(() => {
    void refreshSubscription();
  }, [refreshSubscription]);

  const fetchPrefs = useCallback(async () => {
    if (!householdId || !user) {
      setPrefs(defaultPrefs);
      return;
    }
    setIsLoadingPrefs(true);
    const { data, error } = await supabase
      .from('notification_prefs')
      .select('*')
      .eq('household_id', householdId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!error) {
      setPrefs(
        data
          ? {
              expiry_soon: data.expiry_soon,
              expired: data.expired,
              low_stock: data.low_stock,
              expiry_days_before: data.expiry_days_before,
            }
          : defaultPrefs,
      );
    }
    setIsLoadingPrefs(false);
  }, [householdId, user]);

  useEffect(() => {
    void fetchPrefs();
  }, [fetchPrefs]);

  const updatePrefs = useCallback(
    async (updates: NotificationPrefsUpdate) => {
      if (!householdId || !user) return;
      setIsUpdatingPrefs(true);
      const { error } = await supabase.from('notification_prefs').upsert(
        {
          user_id: user.id,
          household_id: householdId,
          ...updates,
        },
        { onConflict: 'user_id,household_id' },
      );
      if (!error) setPrefs(updates);
      setIsUpdatingPrefs(false);
      if (error) throw error;
    },
    [householdId, user],
  );

  const enablePush = useCallback(async () => {
    if (!householdId || !user) throw new Error('Authentication required');
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('Push notifications are unsupported');
    }
    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as
      | string
      | undefined;
    if (!vapidPublicKey) throw new Error('Missing VAPID public key');

    setIsPushBusy(true);
    try {
      const requestedPermission =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      setPermission(requestedPermission);
      if (requestedPermission !== 'granted') return;

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
            .buffer as ArrayBuffer,
        });
      }

      const keys = subscription.toJSON().keys;
      if (!keys?.p256dh || !keys.auth) {
        throw new Error('Push subscription keys are unavailable');
      }

      const { error } = await supabase
        .from('push_subscriptions')
        .upsert(
          {
            user_id: user.id,
            endpoint: subscription.endpoint,
            p256dh: keys.p256dh,
            auth: keys.auth,
            user_agent: navigator.userAgent,
            last_used_at: new Date().toISOString(),
          },
          { onConflict: 'endpoint' },
        );
      if (error) throw error;
      setPushSubscription(subscription);
    } finally {
      setIsPushBusy(false);
    }
  }, [householdId, user]);

  const disablePush = useCallback(async () => {
    setIsPushBusy(true);
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await supabase
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', subscription.endpoint);
          await subscription.unsubscribe();
        }
      }
      setPushSubscription(null);
    } finally {
      setIsPushBusy(false);
    }
  }, [user]);

  const status = useMemo<'enabled' | 'blocked' | 'default'>(() => {
    if (permission === 'denied') return 'blocked';
    if (permission === 'granted' && pushSubscription) return 'enabled';
    return 'default';
  }, [permission, pushSubscription]);

  return {
    permission,
    status,
    prefs,
    isLoadingPrefs,
    isUpdatingPrefs,
    isPushBusy,
    pushSubscription,
    enablePush,
    disablePush,
    updatePrefs,
    refetchPrefs: fetchPrefs,
  };
}
