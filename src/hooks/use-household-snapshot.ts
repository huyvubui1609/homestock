import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { HouseholdRole, Database } from '@/types/database';

export type ItemRow = Database['public']['Tables']['items']['Row'];
export type LotRow = Database['public']['Tables']['stock_lots']['Row'];
export type ItemPersonRow = Database['public']['Tables']['item_persons']['Row'];
export type CategoryRow = Database['public']['Tables']['categories']['Row'];
export type LocationRow = Database['public']['Tables']['locations']['Row'];
export type PersonRow = Database['public']['Tables']['persons']['Row'];
export type StoreRow = Database['public']['Tables']['stores']['Row'];

export interface HouseholdSnapshot {
  household: {
    id: string;
    name: string;
    currency: string;
    timezone: string;
    digest_hour: number;
  } | null;
  caller_role: HouseholdRole;
  items: ItemRow[];
  lots: LotRow[];
  item_persons?: ItemPersonRow[];
  categories: CategoryRow[];
  locations: LocationRow[];
  persons: PersonRow[];
  stores: StoreRow[];
}

export function useHouseholdSnapshot(householdId: string | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['household_snapshot', householdId] as const,
    queryFn: async (): Promise<HouseholdSnapshot> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data, error } = await supabase.rpc('get_household_snapshot', {
        p_household_id: householdId,
      });
      if (error) throw error;
      return data as unknown as HouseholdSnapshot;
    },
    enabled: householdId !== null,
  });

  useEffect(() => {
    if (!householdId || !query.data) return;
    const snapshot = query.data;
    queryClient.setQueryData(
      ['inventory', householdId, 'items'],
      snapshot.items,
    );
    queryClient.setQueryData(['inventory', householdId, 'lots'], snapshot.lots);
    queryClient.setQueryData(
      ['inventory', householdId, 'item_persons'],
      snapshot.item_persons ?? [],
    );
    queryClient.setQueryData(
      ['taxonomy', householdId, 'categories'],
      snapshot.categories,
    );
    queryClient.setQueryData(
      ['taxonomy', householdId, 'locations'],
      snapshot.locations,
    );
    queryClient.setQueryData(
      ['taxonomy', householdId, 'persons'],
      snapshot.persons,
    );
    queryClient.setQueryData(
      ['taxonomy', householdId, 'stores'],
      snapshot.stores,
    );
  }, [householdId, query.data, queryClient]);

  return {
    snapshot: query.data ?? null,
    items: query.data?.items ?? [],
    lots: query.data?.lots ?? [],
    itemPersons: query.data?.item_persons ?? [],
    categories: query.data?.categories ?? [],
    locations: query.data?.locations ?? [],
    persons: query.data?.persons ?? [],
    stores: query.data?.stores ?? [],
    callerRole: query.data?.caller_role ?? null,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
