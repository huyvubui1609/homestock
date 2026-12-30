import { z } from 'zod';
import type { HouseholdRole } from '@/types/database';

export const householdNameSchema = z
  .string()
  .trim()
  .min(1, 'household.wizard.errors.nameRequired')
  .max(100, 'household.wizard.errors.nameTooLong');

export const householdWizardFormSchema = z.object({
  name: householdNameSchema,
  groupTags: z.array(z.string()),
});

export type HouseholdWizardFormValues = z.infer<
  typeof householdWizardFormSchema
>;

export interface PresetGroupTag {
  key: 'baby' | 'pets' | 'cosmetics';
  titleKey: string;
  descriptionKey: string;
}

export const PRESET_GROUP_TAGS: PresetGroupTag[] = [
  {
    key: 'baby',
    titleKey: 'household.wizard.tags.baby.title',
    descriptionKey: 'household.wizard.tags.baby.description',
  },
  {
    key: 'pets',
    titleKey: 'household.wizard.tags.pets.title',
    descriptionKey: 'household.wizard.tags.pets.description',
  },
  {
    key: 'cosmetics',
    titleKey: 'household.wizard.tags.cosmetics.title',
    descriptionKey: 'household.wizard.tags.cosmetics.description',
  },
];

export const ROLE_LABEL_KEYS: Record<HouseholdRole, string> = {
  owner: 'household.roles.owner',
  admin: 'household.roles.admin',
  member: 'household.roles.member',
  viewer: 'household.roles.viewer',
};

export function toggleGroupTag(
  currentTags: string[],
  tagToToggle: string,
): string[] {
  if (currentTags.includes(tagToToggle)) {
    return currentTags.filter((t) => t !== tagToToggle);
  }
  return [...currentTags, tagToToggle];
}
