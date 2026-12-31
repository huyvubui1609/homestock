import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import {
  clearPendingMutations,
  enqueueMutation,
  getPendingMutations,
  incrementRetryCount,
  isItemAlreadyCreatedError,
  PermanentMutationError,
  removeMutation,
  shouldDropMutation,
  type QueuedMutation,
} from '@/lib/offline-queue';

type EnqueueMutationInput = Omit<QueuedMutation, 'created_at' | 'retry_count'>;
type ItemInsert = Database['public']['Tables']['items']['Insert'];

// Edits made offline on top of each other are all queued with the version the
// client last saw. Once one applies, later edits queued with that same version
// are sent with the version the server returned.
type AppliedItemVersions = Map<
  string,
  { queuedVersion: number; serverVersion: number }
>;

export interface OfflineSyncContextValue {
  isOnline: boolean;
  pendingCount: number;
  hasStalePending: boolean;
  isSyncing: boolean;
  failedSync: boolean;
  syncNow: () => Promise<void>;
  enqueue: (mutation: EnqueueMutationInput) => Promise<void>;
  clearQueue: () => Promise<void>;
}

export const OfflineSyncContext = createContext<OfflineSyncContextValue | null>(
  null,
);

function isTransientError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error) && typeof error !== 'object') return false;
  const candidate = error as {
    name?: string;
    message?: string;
    status?: number;
  };
  if (candidate.status === 0) return true;
  const text =
    `${candidate.name ?? ''} ${candidate.message ?? ''}`.toLowerCase();
  return (
    text.includes('fetch') ||
    text.includes('network') ||
    text.includes('timeout') ||
    text.includes('timed out') ||
    text.includes('offline')
  );
}

// Older builds queued these columns in item_create payloads that can still
// sit in IndexedDB. The items INSERT grant does not cover them, so the server
// rejects an insert that names any of them.
const LEGACY_ITEM_KEYS = new Set(['quantity', 'created_at', 'updated_at']);

function stripLegacyItemKeys(insert: ItemInsert): ItemInsert {
  return Object.fromEntries(
    Object.entries(insert).filter(([key]) => !LEGACY_ITEM_KEYS.has(key)),
  ) as ItemInsert;
}

async function executeMutation(
  mutation: QueuedMutation,
  appliedItemVersions: AppliedItemVersions,
): Promise<void> {
  const payload = mutation.payload;
  switch (mutation.type) {
    case 'stock_purchase': {
      const args = payload as {
        p_item_id: string;
        p_quantity: number;
        p_expiry_date?: string | null;
        p_unit_price?: number | null;
        p_store_id?: string | null;
        p_purchase_id?: string | null;
        p_brand?: string | null;
        p_size_value?: number | null;
        p_size_unit?: string | null;
        p_purchased_at?: string;
      };
      const { error } = await supabase.rpc('stock_purchase', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_item_id: args.p_item_id,
        p_quantity: args.p_quantity,
        p_expiry_date: args.p_expiry_date ?? null,
        p_unit_price: args.p_unit_price ?? null,
        p_store_id: args.p_store_id ?? null,
        p_purchase_id: args.p_purchase_id ?? null,
        p_brand: args.p_brand ?? null,
        p_size_value: args.p_size_value ?? null,
        p_size_unit: args.p_size_unit ?? null,
        p_purchased_at: args.p_purchased_at,
      });
      if (error) throw error;
      return;
    }
    case 'stock_consume': {
      const args = payload as {
        p_item_id: string;
        p_quantity: number;
        p_reason?: string | null;
      };
      const { error } = await supabase.rpc('stock_consume', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_item_id: args.p_item_id,
        p_quantity: args.p_quantity,
        p_reason: args.p_reason ?? null,
      });
      if (error) throw error;
      return;
    }
    case 'stock_open': {
      const args = payload as {
        p_item_id: string;
        p_lot_id?: string | null;
      };
      const { error } = await supabase.rpc('stock_open', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_item_id: args.p_item_id,
        p_lot_id: args.p_lot_id ?? null,
      });
      if (error) throw error;
      return;
    }
    case 'stock_discard': {
      const args = payload as {
        p_item_id: string;
        p_lot_id: string;
        p_quantity: number;
        p_reason?: string | null;
      };
      const { error } = await supabase.rpc('stock_discard', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_item_id: args.p_item_id,
        p_lot_id: args.p_lot_id,
        p_quantity: args.p_quantity,
        p_reason: args.p_reason ?? null,
      });
      if (error) throw error;
      return;
    }
    case 'stock_adjust': {
      const args = payload as {
        p_item_id: string;
        p_new_quantity: number;
        p_reason?: string | null;
      };
      const { error } = await supabase.rpc('stock_adjust', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_item_id: args.p_item_id,
        p_new_quantity: args.p_new_quantity,
        p_reason: args.p_reason ?? null,
      });
      if (error) throw error;
      return;
    }
    case 'stock_undo': {
      const args = payload as { p_movement_id: string };
      const { error } = await supabase.rpc('stock_undo', {
        p_household_id: mutation.household_id,
        p_client_op_id: mutation.client_op_id,
        p_movement_id: args.p_movement_id,
      });
      if (error) throw error;
      return;
    }
    case 'item_create': {
      const { insert: queuedInsert, person_ids } = payload as {
        insert: ItemInsert;
        person_ids?: string[];
      };
      const insert = stripLegacyItemKeys(queuedInsert);
      const { error } = await supabase
        .from('items')
        .insert(insert)
        .select('*')
        .single();
      if (error && !isItemAlreadyCreatedError(error)) throw error;
      if (person_ids?.length) {
        const relations = person_ids.map((personId) => ({
          item_id: insert.id as string,
          person_id: personId,
          household_id: mutation.household_id,
        }));
        const { error: relationError } = await supabase
          .from('item_persons')
          .upsert(relations, {
            onConflict: 'item_id,person_id',
            ignoreDuplicates: true,
          });
        if (relationError) throw relationError;
      }
      return;
    }
    case 'item_update': {
      const { item_id, version, metadata, person_ids } = payload as {
        item_id: string;
        version?: number;
        metadata: Database['public']['Tables']['items']['Update'];
        person_ids?: string[];
      };
      const applied = appliedItemVersions.get(item_id);
      const expectedVersion =
        applied && applied.queuedVersion === version
          ? applied.serverVersion
          : version;
      let updateQuery = supabase
        .from('items')
        .update(metadata)
        .eq('id', item_id)
        .eq('household_id', mutation.household_id);
      if (typeof expectedVersion === 'number') {
        updateQuery = updateQuery.eq('version', expectedVersion);
      }
      const { data, error } = await updateQuery.select('*');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new PermanentMutationError('Someone just edited this item');
      }
      if (typeof version === 'number') {
        appliedItemVersions.set(item_id, {
          queuedVersion: version,
          serverVersion: data[0].version,
        });
      }
      if (person_ids !== undefined) {
        const { error: deleteError } = await supabase
          .from('item_persons')
          .delete()
          .eq('item_id', item_id)
          .eq('household_id', mutation.household_id);
        if (deleteError) throw deleteError;
        if (person_ids.length > 0) {
          const relations = person_ids.map((personId) => ({
            item_id,
            person_id: personId,
            household_id: mutation.household_id,
          }));
          const { error: relationError } = await supabase
            .from('item_persons')
            .insert(relations);
          if (relationError) throw relationError;
        }
      }
      return;
    }
  }
}

export function OfflineSyncProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [hasStalePending, setHasStalePending] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [failedSync, setFailedSync] = useState(false);
  const syncingRef = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    try {
      const mutations = await getPendingMutations();
      setPendingCount(mutations.length);
      setHasStalePending(
        mutations.some(
          (mutation) =>
            Date.now() - Date.parse(mutation.created_at) > 24 * 60 * 60 * 1000,
        ),
      );
    } catch (error) {
      console.error('Could not read pending mutations', error);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine || syncingRef.current) return;
    syncingRef.current = true;
    setIsSyncing(true);
    setFailedSync(false);
    try {
      const mutations = await getPendingMutations();
      const appliedItemVersions: AppliedItemVersions = new Map();
      let droppedCount = 0;
      for (const mutation of mutations) {
        // Without a session the request runs as anon and comes back as 42501,
        // which would drop the mutation. Keep the queue until sign-in.
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) break;
        try {
          await executeMutation(mutation, appliedItemVersions);
          await removeMutation(mutation.id);
        } catch (error) {
          if (shouldDropMutation(error, mutation.retry_count)) {
            console.error('Dropped rejected mutation', mutation.type, error);
            await removeMutation(mutation.id);
            droppedCount += 1;
            continue;
          }
          await incrementRetryCount(mutation.id);
          if (!isTransientError(error)) {
            console.error('Pending mutation requires attention', error);
            setFailedSync(true);
          } else {
            console.warn('Transient mutation sync failure', error);
          }
          break;
        }
      }
      await refreshPendingCount();
      if (droppedCount > 0) {
        window.dispatchEvent(
          new CustomEvent('homestock:notice', {
            detail: 'sync.changesDropped',
          }),
        );
      }
      if (droppedCount > 0 || (await getPendingMutations()).length === 0) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['household_snapshot'] }),
          queryClient.invalidateQueries({ queryKey: ['inventory'] }),
        ]);
      }
    } catch (error) {
      console.error('Could not flush pending mutations', error);
      setFailedSync(true);
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [queryClient, refreshPendingCount]);

  const enqueue = useCallback(
    async (mutation: EnqueueMutationInput) => {
      await enqueueMutation({
        ...mutation,
        created_at: new Date().toISOString(),
        retry_count: 0,
      });
      await refreshPendingCount();
      if (navigator.onLine) {
        void syncNow();
      }
    },
    [refreshPendingCount, syncNow],
  );

  useEffect(() => {
    void refreshPendingCount();
    const handleOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshPendingCount, syncNow]);

  const clearQueue = useCallback(async () => {
    try {
      await clearPendingMutations();
    } catch (error) {
      console.error('Could not clear pending mutations', error);
    }
    await refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    // Supabase also emits SIGNED_OUT when a token refresh fails or the session
    // is revoked, so only AuthProvider.signOut may delete unsent changes.
    // shortcut: the queue has no owner id, tag mutations with the user id if
    // shared devices become common (ADR 0044)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        void syncNow();
        return;
      }
      if (event !== 'SIGNED_OUT') return;
      setFailedSync(false);
      queryClient.clear();
    });
    return () => subscription.unsubscribe();
  }, [queryClient, syncNow]);

  const value = useMemo(
    () => ({
      isOnline,
      pendingCount,
      hasStalePending,
      isSyncing,
      failedSync,
      syncNow,
      enqueue,
      clearQueue,
    }),
    [
      isOnline,
      pendingCount,
      hasStalePending,
      isSyncing,
      failedSync,
      syncNow,
      enqueue,
      clearQueue,
    ],
  );

  return (
    <OfflineSyncContext.Provider value={value}>
      {children}
    </OfflineSyncContext.Provider>
  );
}
