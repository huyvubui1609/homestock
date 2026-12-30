import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { HouseholdStatistics } from '@/types/database';

export function useStatistics(
  householdId: string | null,
  monthsBack: number = 6,
) {
  const query = useQuery({
    queryKey: ['statistics', householdId, monthsBack] as const,
    queryFn: async (): Promise<HouseholdStatistics> => {
      if (!householdId) throw new Error('Household ID is required');
      const { data, error } = await supabase.rpc(
        'get_household_statistics',
        {
          p_household_id: householdId,
          p_months_back: monthsBack,
        },
      );
      if (error) throw error;
      return data as unknown as HouseholdStatistics;
    },
    enabled: householdId !== null,
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
