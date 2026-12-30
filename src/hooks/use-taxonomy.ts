import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  CategoryRow,
  LocationRow,
  PersonRow,
} from '@/lib/taxonomy-validation';
import type { Database, PersonKind } from '@/types/database';

export const taxonomyKeys = {
  all: ['taxonomy'] as const,
  categories: (
    householdId: string | null | undefined,
    includeArchived?: boolean,
  ) =>
    [
      'taxonomy',
      'categories',
      householdId,
      { includeArchived: includeArchived ?? false },
    ] as const,
  locations: (
    householdId: string | null | undefined,
    includeArchived?: boolean,
  ) =>
    [
      'taxonomy',
      'locations',
      householdId,
      { includeArchived: includeArchived ?? false },
    ] as const,
  persons: (
    householdId: string | null | undefined,
    includeArchived?: boolean,
  ) =>
    [
      'taxonomy',
      'persons',
      householdId,
      { includeArchived: includeArchived ?? false },
    ] as const,
};

// ==========================================
// CATEGORIES
// ==========================================

export function useCategories(
  householdId: string | null | undefined,
  options?: { includeArchived?: boolean },
) {
  const includeArchived = options?.includeArchived ?? false;

  return useQuery({
    queryKey: taxonomyKeys.categories(householdId, includeArchived),
    queryFn: async (): Promise<CategoryRow[]> => {
      if (!householdId) return [];

      let query = supabase
        .from('categories')
        .select('*')
        .eq('household_id', householdId)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

      if (!includeArchived) {
        query = query.is('archived_at', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as CategoryRow[]) ?? [];
    },
    enabled: !!householdId,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      name,
      icon = 'package',
      parent_id = null,
      sort_order = 0,
    }: {
      householdId: string;
      name: string;
      icon?: string;
      parent_id?: string | null;
      sort_order?: number;
    }) => {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          household_id: householdId,
          name: name.trim(),
          icon: icon.trim() || 'package',
          parent_id: parent_id || null,
          sort_order,
        })
        .select('*')
        .single();

      if (error) throw error;
      return data as CategoryRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'categories', variables.householdId],
      });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
      name,
      icon,
      sort_order,
    }: {
      id: string;
      householdId: string;
      name?: string;
      icon?: string;
      sort_order?: number;
    }) => {
      const updates: Database['public']['Tables']['categories']['Update'] = {};
      if (name !== undefined) updates.name = name.trim();
      if (icon !== undefined) updates.icon = icon.trim();
      if (sort_order !== undefined) updates.sort_order = sort_order;

      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as CategoryRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'categories', variables.householdId],
      });
    },
  });
}

export function useArchiveCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('categories')
        .update({ archived_at: now })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as CategoryRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'categories', variables.householdId],
      });
    },
  });
}

export function useRestoreCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const { data, error } = await supabase
        .from('categories')
        .update({ archived_at: null })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as CategoryRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'categories', variables.householdId],
      });
    },
  });
}

// ==========================================
// LOCATIONS
// ==========================================

export function useLocations(
  householdId: string | null | undefined,
  options?: { includeArchived?: boolean },
) {
  const includeArchived = options?.includeArchived ?? false;

  return useQuery({
    queryKey: taxonomyKeys.locations(householdId, includeArchived),
    queryFn: async (): Promise<LocationRow[]> => {
      if (!householdId) return [];

      let query = supabase
        .from('locations')
        .select('*')
        .eq('household_id', householdId)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

      if (!includeArchived) {
        query = query.is('archived_at', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as LocationRow[]) ?? [];
    },
    enabled: !!householdId,
  });
}

export function useCreateLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      name,
      icon = 'map-pin',
      sort_order = 0,
    }: {
      householdId: string;
      name: string;
      icon?: string;
      sort_order?: number;
    }) => {
      const { data, error } = await supabase
        .from('locations')
        .insert({
          household_id: householdId,
          name: name.trim(),
          icon: icon.trim() || 'map-pin',
          sort_order,
        })
        .select('*')
        .single();

      if (error) throw error;
      return data as LocationRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'locations', variables.householdId],
      });
    },
  });
}

export function useUpdateLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
      name,
      icon,
      sort_order,
    }: {
      id: string;
      householdId: string;
      name?: string;
      icon?: string;
      sort_order?: number;
    }) => {
      const updates: Database['public']['Tables']['locations']['Update'] = {};
      if (name !== undefined) updates.name = name.trim();
      if (icon !== undefined) updates.icon = icon.trim();
      if (sort_order !== undefined) updates.sort_order = sort_order;

      const { data, error } = await supabase
        .from('locations')
        .update(updates)
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as LocationRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'locations', variables.householdId],
      });
    },
  });
}

export function useArchiveLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('locations')
        .update({ archived_at: now })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as LocationRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'locations', variables.householdId],
      });
    },
  });
}

export function useRestoreLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const { data, error } = await supabase
        .from('locations')
        .update({ archived_at: null })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as LocationRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'locations', variables.householdId],
      });
    },
  });
}

// ==========================================
// PERSONS
// ==========================================

export function usePersons(
  householdId: string | null | undefined,
  options?: { includeArchived?: boolean },
) {
  const includeArchived = options?.includeArchived ?? false;

  return useQuery({
    queryKey: taxonomyKeys.persons(householdId, includeArchived),
    queryFn: async (): Promise<PersonRow[]> => {
      if (!householdId) return [];

      let query = supabase
        .from('persons')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: true });

      if (!includeArchived) {
        query = query.is('archived_at', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as PersonRow[]) ?? [];
    },
    enabled: !!householdId,
  });
}

export function useCreatePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      householdId,
      name,
      kind,
      color = '#64748b',
      linked_user_id = null,
    }: {
      householdId: string;
      name: string;
      kind: PersonKind;
      color?: string;
      linked_user_id?: string | null;
    }) => {
      const { data, error } = await supabase
        .from('persons')
        .insert({
          household_id: householdId,
          name: name.trim(),
          kind,
          color: color.trim() || '#64748b',
          linked_user_id: linked_user_id || null,
        })
        .select('*')
        .single();

      if (error) throw error;
      return data as PersonRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'persons', variables.householdId],
      });
    },
  });
}

export function useUpdatePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
      name,
      kind,
      color,
      linked_user_id,
    }: {
      id: string;
      householdId: string;
      name?: string;
      kind?: PersonKind;
      color?: string;
      linked_user_id?: string | null;
    }) => {
      const updates: Database['public']['Tables']['persons']['Update'] = {};
      if (name !== undefined) updates.name = name.trim();
      if (kind !== undefined) updates.kind = kind;
      if (color !== undefined) updates.color = color.trim();
      if (linked_user_id !== undefined)
        updates.linked_user_id = linked_user_id || null;

      const { data, error } = await supabase
        .from('persons')
        .update(updates)
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as PersonRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'persons', variables.householdId],
      });
    },
  });
}

export function useArchivePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('persons')
        .update({ archived_at: now })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as PersonRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'persons', variables.householdId],
      });
    },
  });
}

export function useRestorePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      householdId,
    }: {
      id: string;
      householdId: string;
    }) => {
      const { data, error } = await supabase
        .from('persons')
        .update({ archived_at: null })
        .eq('id', id)
        .eq('household_id', householdId)
        .select('*')
        .single();

      if (error) throw error;
      return data as PersonRow;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['taxonomy', 'persons', variables.householdId],
      });
    },
  });
}
