import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  classifyNeedsAttention,
  type NeedsAttentionData,
} from '@/lib/needs-attention';

export function useNeedsAttention(householdId: string | null) {
  const query = useQuery({
    queryKey: ['needs_attention', householdId] as const,
    queryFn: async (): Promise<NeedsAttentionData> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data, error } = await supabase.rpc('get_needs_attention', {
        p_household_id: householdId,
      });
      if (error) throw error;
      return classifyNeedsAttention(
        data as unknown as Partial<NeedsAttentionData>,
      );
    },
    enabled: householdId !== null,
  });

  const counts = useMemo(
    () =>
      query.data?.summary ?? {
        expired: 0,
        expiring_soon: 0,
        opened_past_pao: 0,
        low_stock: 0,
        out_of_stock: 0,
      },
    [query.data],
  );

  return {
    data: query.data,
    counts,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
