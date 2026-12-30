import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import { useOfflineSync } from '@/hooks/use-offline-sync';

export type StockMovement =
  Database['public']['Tables']['stock_movements']['Row'];
export type ItemRow = Database['public']['Tables']['items']['Row'];
export type LotRow = Database['public']['Tables']['stock_lots']['Row'];

export interface StockPurchaseInput {
  itemId: string;
  quantity: number;
  expiryDate?: string | null;
  unitPrice?: number | null;
  storeId?: string | null;
  purchaseId?: string | null;
  brand?: string | null;
  sizeValue?: number | null;
  sizeUnit?: string | null;
  purchasedAt?: string | null;
}

export interface StockConsumeInput {
  itemId: string;
  quantity: number;
  reason?: string | null;
}

export interface StockLotInput {
  itemId: string;
  lotId?: string | null;
}

export interface StockDiscardInput {
  itemId: string;
  lotId: string;
  quantity: number;
  reason?: string | null;
}

export interface StockAdjustInput {
  itemId: string;
  newQuantity: number;
  reason?: string | null;
}

function invalidateStockQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: ['needs_attention', householdId],
  });
  void queryClient.invalidateQueries({
    queryKey: ['household_snapshot', householdId],
  });
  void queryClient.invalidateQueries({
    queryKey: ['inventory', householdId, 'items'],
  });
  void queryClient.invalidateQueries({
    queryKey: ['inventory', householdId, 'lots'],
  });
}

function updateItemQuantity(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  itemId: string,
  quantityDelta: number,
) {
  queryClient.setQueryData<ItemRow[]>(
    ['inventory', householdId, 'items'],
    (items) =>
      items?.map((item) =>
        item.id === itemId
          ? { ...item, quantity: Math.max(0, item.quantity + quantityDelta) }
          : item,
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
          item.id === itemId
            ? { ...item, quantity: Math.max(0, item.quantity + quantityDelta) }
            : item,
        ),
      };
    },
  );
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

export function useStockPurchase(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (
      input: StockPurchaseInput,
    ): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_purchase',
          payload: {
            p_item_id: input.itemId,
            p_quantity: input.quantity,
            p_expiry_date: input.expiryDate ?? null,
            p_unit_price: input.unitPrice ?? null,
            p_store_id: input.storeId ?? null,
            p_purchase_id: input.purchaseId ?? null,
            p_brand: input.brand ?? null,
            p_size_value: input.sizeValue ?? null,
            p_size_unit: input.sizeUnit ?? null,
            p_purchased_at: input.purchasedAt ?? undefined,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_purchase', {
        p_household_id: householdId,
        p_item_id: input.itemId,
        p_quantity: input.quantity,
        p_client_op_id: clientOpId,
        p_expiry_date: input.expiryDate ?? null,
        p_unit_price: input.unitPrice ?? null,
        p_store_id: input.storeId ?? null,
        p_purchase_id: input.purchaseId ?? null,
        p_brand: input.brand ?? null,
        p_size_value: input.sizeValue ?? null,
        p_size_unit: input.sizeUnit ?? null,
        p_purchased_at: input.purchasedAt ?? undefined,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_purchase',
            payload: {
              p_item_id: input.itemId,
              p_quantity: input.quantity,
              p_expiry_date: input.expiryDate ?? null,
              p_unit_price: input.unitPrice ?? null,
              p_store_id: input.storeId ?? null,
              p_purchase_id: input.purchaseId ?? null,
              p_brand: input.brand ?? null,
              p_size_value: input.sizeValue ?? null,
              p_size_unit: input.sizeUnit ?? null,
              p_purchased_at: input.purchasedAt ?? undefined,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      updateItemQuantity(
        queryClient,
        householdId,
        input.itemId,
        input.quantity,
      );
    },
    onSuccess: (movement) => {
      if (!movement) return;
      if (householdId) invalidateStockQueries(queryClient, householdId);
      window.dispatchEvent(
        new CustomEvent<StockMovement>('homestock:undo', { detail: movement }),
      );
    },
  });
}

export function useStockConsume(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (
      input: StockConsumeInput,
    ): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_consume',
          payload: {
            p_item_id: input.itemId,
            p_quantity: input.quantity,
            p_reason: input.reason ?? null,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_consume', {
        p_household_id: householdId,
        p_item_id: input.itemId,
        p_quantity: input.quantity,
        p_client_op_id: clientOpId,
        p_reason: input.reason ?? null,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_consume',
            payload: {
              p_item_id: input.itemId,
              p_quantity: input.quantity,
              p_reason: input.reason ?? null,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: ['inventory', householdId, 'items'],
      });
      updateItemQuantity(
        queryClient,
        householdId,
        input.itemId,
        -input.quantity,
      );
    },
    onSuccess: (movement) => {
      if (!movement) return;
      if (householdId) invalidateStockQueries(queryClient, householdId);
      window.dispatchEvent(
        new CustomEvent<StockMovement>('homestock:undo', { detail: movement }),
      );
    },
  });
}

export function useStockOpen(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (input: StockLotInput): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_open',
          payload: {
            p_item_id: input.itemId,
            p_lot_id: input.lotId ?? null,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_open', {
        p_household_id: householdId,
        p_item_id: input.itemId,
        p_lot_id: input.lotId ?? null,
        p_client_op_id: clientOpId,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_open',
            payload: {
              p_item_id: input.itemId,
              p_lot_id: input.lotId ?? null,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      if (householdId) invalidateStockQueries(queryClient, householdId);
    },
  });
}

export function useStockDiscard(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (
      input: StockDiscardInput,
    ): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_discard',
          payload: {
            p_item_id: input.itemId,
            p_lot_id: input.lotId,
            p_quantity: input.quantity,
            p_reason: input.reason ?? null,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_discard', {
        p_household_id: householdId,
        p_item_id: input.itemId,
        p_lot_id: input.lotId,
        p_quantity: input.quantity,
        p_client_op_id: clientOpId,
        p_reason: input.reason ?? null,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_discard',
            payload: {
              p_item_id: input.itemId,
              p_lot_id: input.lotId,
              p_quantity: input.quantity,
              p_reason: input.reason ?? null,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      updateItemQuantity(
        queryClient,
        householdId,
        input.itemId,
        -input.quantity,
      );
    },
    onSuccess: () => {
      if (householdId) invalidateStockQueries(queryClient, householdId);
    },
  });
}

export function useStockAdjust(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (
      input: StockAdjustInput,
    ): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_adjust',
          payload: {
            p_item_id: input.itemId,
            p_new_quantity: input.newQuantity,
            p_reason: input.reason ?? null,
          },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_adjust', {
        p_household_id: householdId,
        p_item_id: input.itemId,
        p_new_quantity: input.newQuantity,
        p_client_op_id: clientOpId,
        p_reason: input.reason ?? null,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_adjust',
            payload: {
              p_item_id: input.itemId,
              p_new_quantity: input.newQuantity,
              p_reason: input.reason ?? null,
            },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      const items =
        queryClient.getQueryData<ItemRow[]>([
          'inventory',
          householdId,
          'items',
        ]) ?? [];
      const item = items.find((candidate) => candidate.id === input.itemId);
      if (item) {
        updateItemQuantity(
          queryClient,
          householdId,
          input.itemId,
          input.newQuantity - item.quantity,
        );
      }
    },
    onSuccess: () => {
      if (householdId) invalidateStockQueries(queryClient, householdId);
    },
  });
}

export function useStockUndo(householdId: string | null) {
  const queryClient = useQueryClient();
  const { enqueue } = useOfflineSync();
  return useMutation({
    mutationFn: async (movementId: string): Promise<StockMovement | null> => {
      if (!householdId) throw new Error('Household ID is required');
      const clientOpId = crypto.randomUUID();
      if (!navigator.onLine) {
        await enqueue({
          id: crypto.randomUUID(),
          household_id: householdId,
          client_op_id: clientOpId,
          type: 'stock_undo',
          payload: { p_movement_id: movementId },
        });
        notifyQueuedMutation();
        return null;
      }
      const { data, error } = await supabase.rpc('stock_undo', {
        p_household_id: householdId,
        p_movement_id: movementId,
        p_client_op_id: clientOpId,
      });
      if (error) {
        if (isTransientNetworkError(error)) {
          await enqueue({
            id: crypto.randomUUID(),
            household_id: householdId,
            client_op_id: clientOpId,
            type: 'stock_undo',
            payload: { p_movement_id: movementId },
          });
          notifyQueuedMutation();
          return null;
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      if (householdId) invalidateStockQueries(queryClient, householdId);
    },
  });
}
