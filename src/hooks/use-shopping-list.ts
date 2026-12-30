import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type ShoppingListRow =
  Database['public']['Tables']['shopping_list_items']['Row'];
export type ItemRow = Database['public']['Tables']['items']['Row'];

export interface ShoppingListItem extends ShoppingListRow {
  name?: string;
  category_id?: string | null;
  unit_label?: string;
  image_path?: string | null;
  min_quantity?: number | null;
  restock_to?: number | null;
  item?: Pick<
    ItemRow,
    | 'id'
    | 'name'
    | 'category_id'
    | 'unit_label'
    | 'image_path'
    | 'min_quantity'
    | 'restock_to'
  > | null;
}

function getItemMetadata(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  itemId: string | null,
): Pick<
  ItemRow,
  | 'id'
  | 'name'
  | 'category_id'
  | 'unit_label'
  | 'image_path'
  | 'min_quantity'
  | 'restock_to'
> | null {
  if (!itemId) return null;
  const items =
    queryClient.getQueryData<ItemRow[]>([
      'inventory',
      householdId,
      'items',
    ]) ??
    (
      queryClient.getQueryData<{
        items?: ItemRow[];
      }>(['household_snapshot', householdId])?.items ??
      []
    );
  const item = items.find((candidate) => candidate.id === itemId);
  if (!item) return null;
  return {
    id: item.id,
    name: item.name,
    category_id: item.category_id,
    unit_label: item.unit_label,
    image_path: item.image_path,
    min_quantity: item.min_quantity,
    restock_to: item.restock_to,
  };
}

function mergeItemMetadata(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
  row: ShoppingListRow,
): ShoppingListItem {
  const item = getItemMetadata(queryClient, householdId, row.item_id);
  return {
    ...row,
    name: item?.name,
    category_id: item?.category_id,
    unit_label: item?.unit_label,
    image_path: item?.image_path,
    min_quantity: item?.min_quantity,
    restock_to: item?.restock_to,
    item,
  };
}

export function useShoppingList(householdId: string | null) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => ['shopping_list', householdId] as const,
    [householdId],
  );

  // eslint-disable-next-line @tanstack/query/exhaustive-deps
  const query = useQuery({
    queryKey,
    queryFn: async (): Promise<ShoppingListItem[]> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data, error } = await supabase
        .from('shopping_list_items')
        .select('*')
        .eq('household_id', householdId)
        .eq('status', 'open');
      if (error) throw error;
      return ((data as ShoppingListRow[]) ?? []).map((row) =>
        mergeItemMetadata(queryClient, householdId, row),
      );
    },
    enabled: householdId !== null,
  });

  // eslint-disable-next-line @tanstack/query/exhaustive-deps
  const recentQuery = useQuery({
    queryKey: ['shopping_list_recent', householdId] as const,
    queryFn: async (): Promise<ShoppingListItem[]> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data, error } = await supabase
        .from('shopping_list_items')
        .select('*')
        .eq('household_id', householdId)
        .eq('status', 'bought')
        .order('resolved_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return ((data as ShoppingListRow[]) ?? []).map((row) =>
        mergeItemMetadata(queryClient, householdId, row),
      );
    },
    enabled: householdId !== null,
  });

  useEffect(() => {
    if (!householdId) return;

    const channel = supabase
      .channel(`shopping-list-${householdId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shopping_list_items',
          filter: `household_id=eq.${householdId}`,
        },
        (
          payload: RealtimePostgresChangesPayload<ShoppingListRow>,
        ) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as Partial<ShoppingListRow>;
            if (!oldRow.id) return;
            queryClient.setQueryData<ShoppingListItem[]>(queryKey, (items) =>
              items?.filter((item) => item.id !== oldRow.id) ?? [],
            );
            return;
          }

          const row = payload.new as ShoppingListRow;
          if (row.status !== 'open') {
            queryClient.setQueryData<ShoppingListItem[]>(queryKey, (items) =>
              items?.filter((item) => item.id !== row.id) ?? [],
            );
            void queryClient.invalidateQueries({
              queryKey: ['shopping_list_recent', householdId],
            });
            return;
          }

          const merged = mergeItemMetadata(queryClient, householdId, row);
          queryClient.setQueryData<ShoppingListItem[]>(queryKey, (items) => {
            const current = items ?? [];
            const index = current.findIndex((item) => item.id === row.id);
            if (payload.eventType === 'INSERT') {
              return index >= 0
                ? current.map((item) => (item.id === row.id ? merged : item))
                : [...current, merged];
            }
            return index >= 0
              ? current.map((item) => (item.id === row.id ? merged : item))
              : [...current, merged];
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [householdId, queryClient, queryKey]);

  return {
    items: query.data ?? [],
    recentItems: recentQuery.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
