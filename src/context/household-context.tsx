import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';
import type {
  CreateHouseholdWizardResult,
  MyHouseholdSummary,
} from '@/types/database';

export interface HouseholdContextValue {
  currentHouseholdId: string | null;
  currentHousehold: MyHouseholdSummary | null;
  households: MyHouseholdSummary[];
  isLoading: boolean;
  switchHousehold: (householdId: string) => Promise<{ error: Error | null }>;
  createHousehold: (
    name: string,
    groupTags: string[],
  ) => Promise<{
    data: CreateHouseholdWizardResult | null;
    error: Error | null;
  }>;
  refreshHouseholds: () => Promise<void>;
}

export const HouseholdContext = createContext<HouseholdContextValue | null>(
  null,
);

interface HouseholdProviderProps {
  children: ReactNode;
}

export function HouseholdProvider({ children }: HouseholdProviderProps) {
  const { user, profile, refreshProfile, isAuthenticated } = useAuth();
  const [households, setHouseholds] = useState<MyHouseholdSummary[]>([]);
  const [currentHouseholdId, setCurrentHouseholdId] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);

  const fetchHouseholds = useCallback(async (): Promise<
    MyHouseholdSummary[]
  > => {
    try {
      const { data, error } = await supabase.rpc('get_my_households');
      if (error || !data) {
        return [];
      }
      return data;
    } catch {
      return [];
    }
  }, []);

  const refreshHouseholds = useCallback(async () => {
    if (!user) {
      setHouseholds([]);
      setCurrentHouseholdId(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const list = await fetchHouseholds();
    setHouseholds(list);

    // Initialize or reconcile active household
    setCurrentHouseholdId((prevId) => {
      if (prevId && list.some((h) => h.household_id === prevId)) {
        return prevId;
      }
      if (
        profile?.last_household_id &&
        list.some((h) => h.household_id === profile.last_household_id)
      ) {
        return profile.last_household_id;
      }
      return list[0]?.household_id ?? null;
    });

    setIsLoading(false);
  }, [user, profile?.last_household_id, fetchHouseholds]);

  // Sync state when authentication changes
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setHouseholds([]);
      setCurrentHouseholdId(null);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    fetchHouseholds()
      .then((list) => {
        if (!isMounted) return;
        setHouseholds(list);
        setCurrentHouseholdId((prevId) => {
          if (prevId && list.some((h) => h.household_id === prevId)) {
            return prevId;
          }
          if (
            profile?.last_household_id &&
            list.some((h) => h.household_id === profile.last_household_id)
          ) {
            return profile.last_household_id;
          }
          return list[0]?.household_id ?? null;
        });
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user, profile?.last_household_id, fetchHouseholds]);

  const switchHousehold = useCallback(
    async (householdId: string): Promise<{ error: Error | null }> => {
      const target = households.find((h) => h.household_id === householdId);
      if (!target) {
        return { error: new Error('Household not found') };
      }

      setCurrentHouseholdId(householdId);

      if (user?.id) {
        try {
          const { error } = await supabase
            .from('profiles')
            .update({ last_household_id: householdId })
            .eq('id', user.id);

          if (error) {
            return { error: new Error(error.message) };
          }
          await refreshProfile();
        } catch (err) {
          return {
            error: err instanceof Error ? err : new Error(String(err)),
          };
        }
      }

      return { error: null };
    },
    [households, user?.id, refreshProfile],
  );

  const createHousehold = useCallback(
    async (
      name: string,
      groupTags: string[],
    ): Promise<{
      data: CreateHouseholdWizardResult | null;
      error: Error | null;
    }> => {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return {
          data: null,
          error: new Error('Household name cannot be empty'),
        };
      }

      try {
        const { data, error } = await supabase.rpc('create_household_wizard', {
          p_name: trimmedName,
          p_currency: 'VND',
          p_timezone: 'Asia/Ho_Chi_Minh',
          p_group_tags: groupTags,
        });

        if (error || !data) {
          return {
            data: null,
            error: new Error(error?.message ?? 'Failed to create household'),
          };
        }

        const newHouseholdId = data.household_id;
        const updatedList = await fetchHouseholds();
        setHouseholds(updatedList);
        setCurrentHouseholdId(newHouseholdId);
        await refreshProfile();

        return { data, error: null };
      } catch (err) {
        return {
          data: null,
          error: err instanceof Error ? err : new Error(String(err)),
        };
      }
    },
    [fetchHouseholds, refreshProfile],
  );

  const currentHousehold = useMemo(() => {
    return (
      households.find((h) => h.household_id === currentHouseholdId) ?? null
    );
  }, [households, currentHouseholdId]);

  const value = useMemo<HouseholdContextValue>(
    () => ({
      currentHouseholdId,
      currentHousehold,
      households,
      isLoading,
      switchHousehold,
      createHousehold,
      refreshHouseholds,
    }),
    [
      currentHouseholdId,
      currentHousehold,
      households,
      isLoading,
      switchHousehold,
      createHousehold,
      refreshHouseholds,
    ],
  );

  return (
    <HouseholdContext.Provider value={value}>
      {children}
    </HouseholdContext.Provider>
  );
}
