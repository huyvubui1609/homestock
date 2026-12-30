import { z } from 'zod';
import type { Database, PersonKind } from '@/types/database';

export type CategoryRow = Database['public']['Tables']['categories']['Row'];
export type LocationRow = Database['public']['Tables']['locations']['Row'];
export type PersonRow = Database['public']['Tables']['persons']['Row'];

export interface CategoryTreeNode extends CategoryRow {
  children: CategoryRow[];
}

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, 'taxonomy.categories.errors.nameRequired')
  .max(100, 'taxonomy.categories.errors.nameTooLong');

export const categoryIconSchema = z
  .string()
  .trim()
  .min(1, 'taxonomy.categories.errors.iconRequired')
  .default('package');

export const categoryFormSchema = z.object({
  name: categoryNameSchema,
  icon: categoryIconSchema,
  parent_id: z.string().uuid().nullable().optional(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const locationNameSchema = z
  .string()
  .trim()
  .min(1, 'taxonomy.locations.errors.nameRequired')
  .max(100, 'taxonomy.locations.errors.nameTooLong');

export const locationIconSchema = z
  .string()
  .trim()
  .min(1, 'taxonomy.locations.errors.iconRequired')
  .default('map-pin');

export const locationFormSchema = z.object({
  name: locationNameSchema,
  icon: locationIconSchema,
});

export type LocationFormValues = z.infer<typeof locationFormSchema>;

export const personNameSchema = z
  .string()
  .trim()
  .min(1, 'taxonomy.persons.errors.nameRequired')
  .max(100, 'taxonomy.persons.errors.nameTooLong');

export const personColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, 'taxonomy.persons.errors.colorInvalid')
  .default('#64748b');

export const personKindSchema = z.enum(['adult', 'child', 'baby', 'pet'], {
  errorMap: () => ({ message: 'taxonomy.persons.errors.kindInvalid' }),
});

export const personFormSchema = z.object({
  name: personNameSchema,
  kind: personKindSchema,
  color: personColorSchema,
  linked_user_id: z.string().uuid().nullable().optional(),
});

export type PersonFormValues = z.infer<typeof personFormSchema>;

export const PERSON_KINDS: PersonKind[] = ['adult', 'child', 'baby', 'pet'];

export const PERSON_KIND_I18N_KEYS: Record<PersonKind, string> = {
  adult: 'taxonomy.persons.kinds.adult',
  child: 'taxonomy.persons.kinds.child',
  baby: 'taxonomy.persons.kinds.baby',
  pet: 'taxonomy.persons.kinds.pet',
};

export interface PresetColor {
  hex: string;
  labelKey: string;
}

export const PRESET_PERSON_COLORS: PresetColor[] = [
  { hex: '#0d6b4f', labelKey: 'taxonomy.persons.colors.emerald' },
  { hex: '#0f6a9e', labelKey: 'taxonomy.persons.colors.sky' },
  { hex: '#b4233b', labelKey: 'taxonomy.persons.colors.rose' },
  { hex: '#a35a08', labelKey: 'taxonomy.persons.colors.amber' },
  { hex: '#7c3aed', labelKey: 'taxonomy.persons.colors.violet' },
  { hex: '#c026d3', labelKey: 'taxonomy.persons.colors.fuchsia' },
  { hex: '#0891b2', labelKey: 'taxonomy.persons.colors.cyan' },
  { hex: '#475569', labelKey: 'taxonomy.persons.colors.slate' },
];

/**
 * Builds a 2-level category tree from flat category records.
 * Roots have parent_id === null.
 * Children have parent_id === root.id.
 * Any orphans (categories with an unknown parent_id) are elevated to root level
 * so no category is hidden or dropped from the UI.
 */
export function buildCategoryTree(categories: CategoryRow[]): CategoryTreeNode[] {
  const rootMap = new Map<string, CategoryTreeNode>();
  const pendingChildren: CategoryRow[] = [];

  // First pass: identify root categories (parent_id is null)
  for (const cat of categories) {
    if (!cat.parent_id) {
      rootMap.set(cat.id, {
        ...cat,
        children: [],
      });
    } else {
      pendingChildren.push(cat);
    }
  }

  // Second pass: attach subcategories to their parents
  for (const child of pendingChildren) {
    const parent = rootMap.get(child.parent_id!);
    if (parent) {
      parent.children.push(child);
    } else {
      // Orphan recovery: if parent does not exist, treat as root category
      rootMap.set(child.id, {
        ...child,
        parent_id: null,
        children: [],
      });
    }
  }

  // Sort roots and their children by sort_order ascending, then name ascending
  const comparator = (a: CategoryRow, b: CategoryRow) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' });
  };

  const roots = Array.from(rootMap.values()).sort(comparator);
  for (const root of roots) {
    root.children.sort(comparator);
  }

  return roots;
}
