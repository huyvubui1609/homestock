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
  enqueueMutation,
  getPendingMutations,
  incrementRetryCount,
  removeMutation,
  type QueuedMutation,
} from '@/lib/offline-queue';

type EnqueueMutationInput = Omit<
  QueuedMutation,
  'created_at' | 'retry_count'
>;

export interface OfflineSyncContextValue {
  isOnline: boolean;
  pendingCount: number;
  hasStalePending: boolean;
  isSyncing: boolean;
  failedSync: boolean;
  syncNow: () => Promise<void>;
  enqueue: (mutation: EnqueueMutationInput) => Promise<void>;
}

export const OfflineSyncContext =
  createContext<OfflineSyncContextValue | null>(null);

function isTransientError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error) && typeof error !== 'object') return false;
  const candidate = error as {
    name?: string;
    message?: string;
    status?: number;
  };
  if (candidate.status === 0) return true;
  const text = `${candidate.name ?? ''} ${candidate.message ?? ''}`.toLowerCase();
  return (
    text.includes('fetch') ||
    text.includes('network') ||
    text.includes('timeout') ||
    text.includes('timed out') ||
    text.includes('offline')
  );
}

async function executeMutation(
  mutation: QueuedMutation,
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
      const { insert, person_ids } = payload as {
        insert: Database['public']['Tables']['items']['Insert'];
        person_ids?: string[];
      };
      const { data, error } = await supabase
        .from('items')
        .insert(insert)
        .select('*')
        .single();
      if (error) throw error;
      if (person_ids?.length) {
        const relations = person_ids.map((personId) => ({
          item_id: insert.id as string,
          person_id: personId,
          household_id: mutation.household_id,
        }));
        const { error: relationError } = await supabase
          .from('item_persons')
          .insert(relations);
        if (relationError) throw relationError;
      }
      return data ? undefined : undefined;
    }
    case 'item_update': {
      const { item_id, version, metadata, person_ids } = payload as {
        item_id: string;
        version?: number;
        metadata: Database['public']['Tables']['items']['Update'];
        person_ids?: string[];
      };
      let updateQuery = supabase
        .from('items')
        .update(metadata)
        .eq('id', item_id)
        .eq('household_id', mutation.household_id);
      if (typeof version === 'number') {
        updateQuery = updateQuery.eq('version', version);
      }
      const { data, error } = await updateQuery.select('*');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Someone just edited this item');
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
      for (const mutation of mutations) {
        try {
          await executeMutation(mutation);
          await removeMutation(mutation.id);
        } catch (error) {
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
      if ((await getPendingMutations()).length === 0) {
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

  const value = useMemo(
    () => ({
      isOnline,
      pendingCount,
      hasStalePending,
      isSyncing,
      failedSync,
      syncNow,
      enqueue,
    }),
    [
      isOnline,
      pendingCount,
      hasStalePending,
      isSyncing,
      failedSync,
      syncNow,
      enqueue,
    ],
  );

  return (
    <OfflineSyncContext.Provider value={value}>
      {children}
    </OfflineSyncContext.Provider>
  );
}
