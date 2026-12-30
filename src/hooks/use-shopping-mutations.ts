import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Json } from '@/types/database';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import {
  addShoppingItemSchema,
  completeShoppingTripSchema,
  updateShoppingItemSchema,
  type CompleteShoppingTripInput,
  type AddShoppingItemInput,
  type UpdateShoppingItemInput,
} from '@/lib/shopping-validation';

export type ShoppingListRow =
  Database['public']['Tables']['shopping_list_items']['Row'];
export type ShoppingListInsert =
  Database['public']['Tables']['shopping_list_items']['Insert'];

export interface AddShoppingItemMutationInput {
  item_id?: string | null;
  itemId?: string | null;
  text?: string | null;
  quantity?: number;
}

export interface UpdateShoppingQuantityMutationInput {
  id: string;
  shopping_item_id?: string;
  shoppingItemId?: string;
  quantity: number;
  text?: string | null;
}

export interface ResolveShoppingItemMutationInput {
  id: string;
  shopping_item_id?: string;
  shoppingItemId?: string;
}

function shoppingListKey(householdId: string) {
  return ['shopping_list', householdId] as const;
}

function invalidateShoppingCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  householdId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: shoppingListKey(householdId),
  });
  void queryClient.invalidateQueries({
    queryKey: ['household_snapshot', householdId],
  });
  void queryClient.invalidateQueries({
    queryKey: ['inventory', householdId],
  });
}

export function useAddShoppingItem(householdId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: AddShoppingItemMutationInput,
    ): Promise<ShoppingListRow> => {
      if (!householdId) throw new Error('Household ID is required');
      const parsed: AddShoppingItemInput = addShoppingItemSchema.parse({
        item_id: input.item_id ?? input.itemId ?? null,
        text: input.text ?? null,
        quantity: input.quantity ?? 1,
      });
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error('Authentication required');

      const insert: ShoppingListInsert = {
        household_id: householdId,
        item_id: parsed.item_id ?? null,
        text: parsed.text ?? null,
        quantity: parsed.quantity,
        source: 'manual',
        status: 'open',
        added_by: authData.user.id,
      };
      const { data, error } = await supabase
        .from('shopping_list_items')
        .insert(insert)
        .select('*')
        .single();
      if (error) throw error;
      return data as ShoppingListRow;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: shoppingListKey(householdId),
      });
      const previous = queryClient.getQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
      );
      const parsed = addShoppingItemSchema.safeParse({
        item_id: input.item_id ?? input.itemId ?? null,
        text: input.text ?? null,
        quantity: input.quantity ?? 1,
      });
      if (!parsed.success) return { previous };
      const optimistic: ShoppingListRow = {
        id: crypto.randomUUID(),
        household_id: householdId,
        item_id: parsed.data.item_id ?? null,
        text: parsed.data.text ?? null,
        quantity: parsed.data.quantity,
        source: 'manual',
        status: 'open',
        added_by: null,
        resolved_by: null,
        resolved_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      queryClient.setQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
        (items) => [...(items ?? []), optimistic],
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (!householdId || !context) return;
      queryClient.setQueryData(
        shoppingListKey(householdId),
        context.previous,
      );
    },
    onSuccess: () => {
      if (householdId) invalidateShoppingCaches(queryClient, householdId);
    },
  });
}

export function useUpdateShoppingQuantity(householdId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: UpdateShoppingQuantityMutationInput,
    ): Promise<ShoppingListRow> => {
      if (!householdId) throw new Error('Household ID is required');
      const parsed: UpdateShoppingItemInput =
        updateShoppingItemSchema.parse({
          quantity: input.quantity,
          text: input.text,
        });
      const id =
        input.shopping_item_id ?? input.shoppingItemId ?? input.id;
      const updates: Database['public']['Tables']['shopping_list_items']['Update'] =
        {
          quantity: parsed.quantity,
        };
      if (parsed.text !== undefined) updates.text = parsed.text;
      const { data, error } = await supabase
        .from('shopping_list_items')
        .update(updates)
        .eq('household_id', householdId)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data as ShoppingListRow;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: shoppingListKey(householdId),
      });
      const id =
        input.shopping_item_id ?? input.shoppingItemId ?? input.id;
      const previous = queryClient.getQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
      );
      queryClient.setQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
        (items) =>
          items?.map((item) =>
            item.id === id
              ? {
                  ...item,
                  quantity: input.quantity,
                  text: input.text ?? item.text,
                }
              : item,
          ) ?? [],
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (!householdId || !context) return;
      queryClient.setQueryData(
        shoppingListKey(householdId),
        context.previous,
      );
    },
    onSuccess: () => {
      if (householdId) invalidateShoppingCaches(queryClient, householdId);
    },
  });
}

function useResolveShoppingItem(
  householdId: string | null,
  status: 'dismissed' | 'bought',
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: ResolveShoppingItemMutationInput,
    ): Promise<ShoppingListRow> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error('Authentication required');
      const id =
        input.shopping_item_id ?? input.shoppingItemId ?? input.id;
      const resolvedAt = new Date().toISOString();
      const { data, error } = await supabase
        .from('shopping_list_items')
        .update({
          status,
          resolved_at: resolvedAt,
          resolved_by: authData.user.id,
        })
        .eq('household_id', householdId)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data as ShoppingListRow;
    },
    onMutate: async (input) => {
      if (!householdId) return;
      await queryClient.cancelQueries({
        queryKey: shoppingListKey(householdId),
      });
      const id =
        input.shopping_item_id ?? input.shoppingItemId ?? input.id;
      const previous = queryClient.getQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
      );
      queryClient.setQueryData<ShoppingListRow[]>(
        shoppingListKey(householdId),
        (items) => items?.filter((item) => item.id !== id) ?? [],
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (!householdId || !context) return;
      queryClient.setQueryData(
        shoppingListKey(householdId),
        context.previous,
      );
    },
    onSuccess: () => {
      if (householdId) invalidateShoppingCaches(queryClient, householdId);
    },
  });
}

export function useDismissShoppingItem(householdId: string | null) {
  return useResolveShoppingItem(householdId, 'dismissed');
}

export function useCheckOffShoppingItem(householdId: string | null) {
  return useResolveShoppingItem(householdId, 'bought');
}

export function useCompleteShoppingTrip(householdId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: CompleteShoppingTripInput,
    ): Promise<Json> => {
      if (!householdId) throw new Error('Household ID is required');
      const parsed = completeShoppingTripSchema.parse(input);
      const { data, error } = await supabase.rpc('complete_shopping_trip', {
        p_household_id: householdId,
        p_purchase_id: parsed.purchase_id,
        p_store_id: parsed.store_id ?? null,
        p_total_paid: parsed.total_paid ?? null,
        p_purchased_at: parsed.purchased_at ?? undefined,
        p_items: parsed.items as unknown as Json,
      });
      if (error) throw error;
      return data as Json;
    },
    onSuccess: () => {
      if (!householdId) return;
      invalidateShoppingCaches(queryClient, householdId);
      void queryClient.invalidateQueries({
        queryKey: ['household_snapshot', householdId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['inventory', householdId],
      });
    },
  });
}
