import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import { useOfflineSync } from '@/hooks/use-offline-sync';

type ItemRow = Database['public']['Tables']['items']['Row'];
type ItemInsert = Database['public']['Tables']['items']['Insert'];
type ItemUpdate = Database['public']['Tables']['items']['Update'];

export interface CreateItemInput {
  itemId?: string;
  name: string;
  category_id: string;
  location_id?: string | null;
  person_ids?: string[];
  brand?: string | null;
  size_value?: number | null;
  size_unit?: string | null;
  unit_label: string;
  min_quantity?: number | null;
  restock_to?: number | null;
  track_expiry: boolean;
  pao_days?: number | null;
  barcode?: string | null;
  image_path?: string | null;
  note?: string | null;
  initial_quantity?: number | null;
}

export interface UpdateItemInput {
  item: ItemRow;
  metadata: ItemUpdate;
  person_ids?: string[];
}

export class ConcurrencyConflictError extends Error {
  constructor() {
    super('Someone just edited this item');
    this.name = 'ConcurrencyConflictError';
  }
}

function invalidateItemQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: ['household_snapshot', householdId],
  });
  void queryClient.invalidateQueries({
    queryKey: ['inventory', householdId, 'items'],
  });
  void queryClient.invalidateQueries({
    queryKey: ['inventory', householdId, 'item_persons'],
  });
}

function isTransientNetworkError(error: unknown): boolean {
  if (!navigator.onLine) return true;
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
    text.includes('timed out')
  );
}

function notifyQueuedMutation(): void {
  window.dispatchEvent(
    new CustomEvent('homestock:notice', { detail: 'sync.queueSaved' }),
  );
}

export function useCreateItem(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (input: CreateItemInput): Promise<ItemRow | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const itemId = input.itemId ?? crypto.randomUUID();
      const now = new Date().toISOString();
      let createdBy: string | null = null;
      if (!navigator.onLine) {
        const { data: sessionData } = await supabase.auth.getSession();
        createdBy = sessionData.session?.user.id ?? null;
        if (!createdBy) throw new Error('Authentication required');
        const insert: ItemInsert = {
          id: itemId,
          household_id: householdId,
          category_id: input.category_id,
          location_id: input.location_id ?? null,
          name: input.name.trim(),
          brand: input.brand ?? null,
          size_value: input.size_value ?? null,
          size_unit: input.size_unit ?? null,
          unit_label: input.unit_label.trim(),
          quantity: 0,
          min_quantity: input.min_quantity ?? null,
          restock_to: input.restock_to ?? null,
          track_expiry: input.track_expiry,
          pao_days: input.pao_days ?? null,
          barcode: input.barcode?.trim() || null,
          image_path: input.image_path ?? null,
          note: input.note?.trim() || null,
          created_by: createdBy,
          created_at: now,
          updated_at: now,
        };
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: itemId,
          type: 'item_create',
          payload: {
            insert,
            person_ids: input.person_ids ?? [],
          },
        });
        if ((input.initial_quantity ?? 0) > 0) {
          const purchaseOpId = crypto.randomUUID();
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: purchaseOpId,
            type: 'stock_purchase',
            payload: {
              p_item_id: itemId,
              p_quantity: input.initial_quantity ?? 0,
              p_expiry_date: null,
              p_unit_price: null,
              p_store_id: null,
              p_purchase_id: null,
              p_brand: input.brand ?? null,
              p_size_value: input.size_value ?? null,
              p_size_unit: input.size_unit ?? null,
              p_purchased_at: undefined,
            },
          });
        }
        notifyQueuedMutation();
        return null;
      }
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error('Authentication required');

      const insert: ItemInsert = {
        id: itemId,
        household_id: householdId,
        category_id: input.category_id,
        location_id: input.location_id ?? null,
        name: input.name.trim(),
        brand: input.brand ?? null,
        size_value: input.size_value ?? null,
        size_unit: input.size_unit ?? null,
        unit_label: input.unit_label.trim(),
        quantity: 0,
        min_quantity: input.min_quantity ?? null,
        restock_to: input.restock_to ?? null,
        track_expiry: input.track_expiry,
        pao_days: input.pao_days ?? null,
        barcode: input.barcode?.trim() || null,
        image_path: input.image_path ?? null,
        note: input.note?.trim() || null,
        created_by: authData.user.id,
      };

      const { data, error } = await supabase
        .from('items')
        .insert(insert)
        .select('*')
        .single();
      if (error) {
        if (isTransientNetworkError(error)) {
          const insert: ItemInsert = {
            id: itemId,
            household_id: householdId,
            category_id: input.category_id,
            location_id: input.location_id ?? null,
            name: input.name.trim(),
            brand: input.brand ?? null,
            size_value: input.size_value ?? null,
            size_unit: input.size_unit ?? null,
            unit_label: input.unit_label.trim(),
            quantity: 0,
            min_quantity: input.min_quantity ?? null,
            restock_to: input.restock_to ?? null,
            track_expiry: input.track_expiry,
            pao_days: input.pao_days ?? null,
            barcode: input.barcode?.trim() || null,
            image_path: input.image_path ?? null,
            note: input.note?.trim() || null,
            created_by: authData.user.id,
            created_at: now,
            updated_at: now,
          };
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: itemId,
            type: 'item_create',
            payload: { insert, person_ids: input.person_ids ?? [] },
          });
          if ((input.initial_quantity ?? 0) > 0) {
            await enqueue({
              id: crypto.randomUUID(),
              household_id: householdId,
              client_op_id: crypto.randomUUID(),
              type: 'stock_purchase',
              payload: {
                p_item_id: itemId,
                p_quantity: input.initial_quantity ?? 0,
                p_expiry_date: null,
                p_unit_price: null,
                p_store_id: null,
                p_purchase_id: null,
                p_brand: input.brand ?? null,
                p_size_value: input.size_value ?? null,
                p_size_unit: input.size_unit ?? null,
                p_purchased_at: undefined,
              },
            });
          }
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }

      const personIds = input.person_ids ?? [];
      if (personIds.length > 0) {
        const relations = personIds.map((personId) => ({
          item_id: itemId,
          person_id: personId,
          household_id: householdId,
        }));
        const { error: relationError } = await supabase
          .from('item_persons')
          .insert(relations);
        if (relationError) throw relationError;
      }

      if ((input.initial_quantity ?? 0) > 0) {
        const initialQuantity = input.initial_quantity ?? 0;
        const purchaseOpId = crypto.randomUUID();
        const { error: stockError } = await supabase.rpc('stock_purchase', {
          p_household_id: householdId,
          p_item_id: itemId,
          p_quantity: initialQuantity,
          p_client_op_id: purchaseOpId,
          p_expiry_date: null,
          p_unit_price: null,
          p_store_id: null,
          p_purchase_id: null,
          p_brand: input.brand ?? null,
          p_size_value: input.size_value ?? null,
          p_size_unit: input.size_unit ?? null,
          p_purchased_at: undefined,
        });
        if (stockError) {
          if (isTransientNetworkError(stockError)) {
            await enqueue({
              id: crypto.randomUUID(),
              household_id: householdId,
              client_op_id: purchaseOpId,
              type: 'stock_purchase',
              payload: {
                p_item_id: itemId,
                p_quantity: initialQuantity,
                p_expiry_date: null,
                p_unit_price: null,
                p_store_id: null,
                p_purchase_id: null,
                p_brand: input.brand ?? null,
                p_size_value: input.size_value ?? null,
                p_size_unit: input.size_unit ?? null,
                p_purchased_at: undefined,
              },
            });
            notifyQueuedMutation();
          } else {
            throw stockError;
          }
        }
      }

      return data as ItemRow;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      const itemId = input.itemId ?? crypto.randomUUID();
      input.itemId = itemId;
      const now = new Date().toISOString();
      const { data: sessionData } = await supabase.auth.getSession();
      const optimisticItem: ItemRow = {
        id: itemId,
        household_id: householdId,
        category_id: input.category_id,
        location_id: input.location_id ?? null,
        name: input.name.trim(),
        brand: input.brand ?? null,
        size_value: input.size_value ?? null,
        size_unit: input.size_unit ?? null,
        unit_label: input.unit_label.trim(),
        quantity: input.initial_quantity ?? 0,
        min_quantity: input.min_quantity ?? null,
        restock_to: input.restock_to ?? null,
        track_expiry: input.track_expiry,
        pao_days: input.pao_days ?? null,
        barcode: input.barcode?.trim() || null,
        image_path: input.image_path ?? null,
        note: input.note?.trim() || null,
        version: 1,
        archived_at: null,
        created_at: now,
        updated_at: now,
        created_by: sessionData.session?.user.id ?? '',
      };
      queryClient.setQueryData<ItemRow[]>(
        ['inventory', householdId, 'items'],
        (items) => [...(items ?? []), optimisticItem],
      );
      queryClient.setQueryData(
        ['household_snapshot', householdId],
        (snapshot: unknown) => {
          if (!snapshot || typeof snapshot !== 'object') return snapshot;
          const candidate = snapshot as {
            items?: ItemRow[];
            [key: string]: unknown;
          };
          return {
            ...candidate,
            items: [...(candidate.items ?? []), optimisticItem],
          };
        },
      );
    },
    onSuccess: () => {
      if (householdId) invalidateItemQueries(queryClient, householdId);
    },
  });
}

export function useUpdateItem(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (input: UpdateItemInput): Promise<ItemRow | null> => {
      if (!householdId) throw new Error('Household ID is required');
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: crypto.randomUUID(),
          type: 'item_update',
          payload: {
            item_id: input.item.id,
            version: input.item.version,
            metadata: input.metadata,
            person_ids: input.person_ids,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase
        .from('items')
        .update(input.metadata)
        .eq('id', input.item.id)
        .eq('version', input.item.version)
        .eq('household_id', householdId)
        .select('*');
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: crypto.randomUUID(),
            type: 'item_update',
            payload: {
              item_id: input.item.id,
              version: input.item.version,
              metadata: input.metadata,
              person_ids: input.person_ids,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      if (!data || data.length === 0) {
        void queryClient.invalidateQueries({
          queryKey: ['household_snapshot', householdId],
        });
        throw new ConcurrencyConflictError();
      }

      if (input.person_ids !== undefined) {
        const { error: deleteError } = await supabase
          .from('item_persons')
          .delete()
          .eq('item_id', input.item.id)
          .eq('household_id', householdId);
        if (deleteError) throw deleteError;

        if (input.person_ids.length > 0) {
          const relations = input.person_ids.map((personId) => ({
            item_id: input.item.id,
            person_id: personId,
            household_id: householdId,
          }));
          const { error: relationError } = await supabase
            .from('item_persons')
            .insert(relations);
          if (relationError) throw relationError;
        }
      }

      return data[0] as ItemRow;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      const updateItemQuantity = (item: ItemRow) =>
        ({
          ...item,
          ...input.metadata,
        }) as ItemRow;
      queryClient.setQueryData<ItemRow[]>(
        ['inventory', householdId, 'items'],
        (items) =>
          items?.map((item) =>
            item.id === input.item.id ? updateItemQuantity(item) : item,
          ) ?? [],
      );
      queryClient.setQueryData(
        ['household_snapshot', householdId],
        (snapshot: unknown) => {
          if (!snapshot || typeof snapshot !== 'object') return snapshot;
          const candidate = snapshot as {
            items?: ItemRow[];
            [key: string]: unknown;
          };
          if (!candidate.items) return snapshot;
          return {
            ...candidate,
            items: candidate.items.map((item) =>
              item.id === input.item.id ? updateItemQuantity(item) : item,
            ),
          };
        },
      );
    },
    onSuccess: () => {
      if (householdId) invalidateItemQueries(queryClient, householdId);
    },
  });
}

export function useArchiveItem(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (itemId: string): Promise<ItemRow | null> => {
      if (!householdId) throw new Error('Household ID is required');
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: crypto.randomUUID(),
          type: 'item_update',
          payload: {
            item_id: itemId,
            metadata: { archived_at: new Date().toISOString() },
            person_ids: undefined,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase
        .from('items')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', itemId)
        .eq('household_id', householdId)
        .select('*')
        .single();
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: crypto.randomUUID(),
            type: 'item_update',
            payload: {
              item_id: itemId,
              metadata: { archived_at: new Date().toISOString() },
              person_ids: undefined,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data as ItemRow;
    },
    onMutate: async (itemId) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      const archivedAt = new Date().toISOString();
      queryClient.setQueryData<ItemRow[]>(
        ['inventory', householdId, 'items'],
        (items) =>
          items?.map((item) =>
            item.id === itemId ? { ...item, archived_at: archivedAt } : item,
          ) ?? [],
      );
    },
    onSuccess: () => {
      if (householdId) invalidateItemQueries(queryClient, householdId);
    },
  });
}

export function useRestoreItem(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (item: ItemRow): Promise<ItemRow | null> => {
      if (!householdId) throw new Error('Household ID is required');
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: crypto.randomUUID(),
          type: 'item_update',
          payload: {
            item_id: item.id,
            metadata: { archived_at: null },
            person_ids: undefined,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      if (item.barcode) {
        const { data, error } = await supabase
          .from('items')
          .select('id')
          .eq('household_id', householdId)
          .eq('barcode', item.barcode)
          .is('archived_at', null)
          .limit(1);
        if (error) {
          if (isTransientNetworkError(error)) {
            await enqueue({
              id: crypto.randomUUID(),
              household_id: householdId,
              client_op_id: crypto.randomUUID(),
              type: 'item_update',
              payload: {
                item_id: item.id,
                metadata: { archived_at: null },
                person_ids: undefined,
              },
            });
            notifyQueuedMutation();
            return null;
          }
          throw error;
        }
        if (data && data.length > 0 && data[0].id !== item.id) {
          throw new Error('Barcode is already used by an active item');
        }
      }

      const { data, error } = await supabase
        .from('items')
        .update({ archived_at: null })
        .eq('id', item.id)
        .eq('household_id', householdId)
        .select('*')
        .single();
      if (error) throw error;
      return data as ItemRow;
    },
    onMutate: async (item) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      queryClient.setQueryData<ItemRow[]>(
        ['inventory', householdId, 'items'],
        (items) =>
          items?.map((candidate) =>
            candidate.id === item.id
              ? { ...candidate, archived_at: null }
              : candidate,
          ) ?? [],
      );
    },
    onSuccess: () => {
      if (householdId) invalidateItemQueries(queryClient, householdId);
    },
  });
}
