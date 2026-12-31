import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  PRESET_GROUP_TAGS,
  ROLE_LABEL_KEYS,
  householdNameSchema,
  householdWizardFormSchema,
  toggleGroupTag,
} from '@/lib/household-validation';
import type { HouseholdRole } from '@/types/database';

describe('household wizard validation and helpers', () => {
  describe('householdNameSchema', () => {
    it('accepts valid household names and trims leading and trailing whitespace', () => {
      const validCases = [
        { input: 'Nhà của tôi', expected: 'Nhà của tôi' },
        { input: '   Tổ ấm nhỏ   ', expected: 'Tổ ấm nhỏ' },
        { input: 'Căn hộ 402 - Vinhomes', expected: 'Căn hộ 402 - Vinhomes' },
        { input: 'Gia đình Ba Mẹ & Bé', expected: 'Gia đình Ba Mẹ & Bé' },
      ];

      for (const { input, expected } of validCases) {
        const result = householdNameSchema.safeParse(input);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(expected);
        }
      }
    });

    it('rejects empty or whitespace-only names with required error key', () => {
      const emptyCases = ['', '   ', '\t\n\r'];

      for (const input of emptyCases) {
        const result = householdNameSchema.safeParse(input);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            'household.wizard.errors.nameRequired',
          );
          expect(i18n.t(result.error.issues[0].message)).toBe(
            'Bạn chưa nhập tên nhà.',
          );
        }
      }
    });

    it('rejects names exceeding 100 characters with nameTooLong error key', () => {
      const longName = 'A'.repeat(101);
      const result = householdNameSchema.safeParse(longName);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          'household.wizard.errors.nameTooLong',
        );
        expect(i18n.t(result.error.issues[0].message)).toBe(
          'Tên nhà không được vượt quá 100 ký tự.',
        );
      }
    });

    it('accepts names with exactly 100 characters', () => {
      const boundaryName = 'A'.repeat(100);
      const result = householdNameSchema.safeParse(boundaryName);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(100);
      }
    });
  });

  describe('householdWizardFormSchema', () => {
    it('validates a complete wizard form with name and preset tags', () => {
      const validPayload = {
        name: 'Nhà Tân Phú',
        groupTags: ['baby', 'pets'],
      };

      const result = householdWizardFormSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          name: 'Nhà Tân Phú',
          groupTags: ['baby', 'pets'],
        });
      }
    });

    it('accepts empty group tags since core categories are always included', () => {
      const payloadWithoutOptionalTags = {
        name: 'Nhà Độc Thân',
        groupTags: [],
      };

      const result = householdWizardFormSchema.safeParse(
        payloadWithoutOptionalTags,
      );
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.groupTags).toEqual([]);
      }
    });

    it('fails when name is missing or invalid', () => {
      const invalidPayload = {
        name: '   ',
        groupTags: ['cosmetics'],
      };

      const result = householdWizardFormSchema.safeParse(invalidPayload);
      expect(result.success).toBe(false);
    });
  });

  describe('toggleGroupTag', () => {
    it('adds a tag if it is not present', () => {
      const initial: string[] = [];
      const updated = toggleGroupTag(initial, 'baby');
      expect(updated).toEqual(['baby']);
      expect(initial).toEqual([]); // ensures purity
    });

    it('removes a tag if it is already present', () => {
      const initial = ['baby', 'pets'];
      const updated = toggleGroupTag(initial, 'baby');
      expect(updated).toEqual(['pets']);
      expect(initial).toEqual(['baby', 'pets']); // ensures purity
    });

    it('handles toggling multiple different tags', () => {
      let tags: string[] = [];
      tags = toggleGroupTag(tags, 'baby');
      tags = toggleGroupTag(tags, 'pets');
      tags = toggleGroupTag(tags, 'cosmetics');
      expect(tags).toEqual(['baby', 'pets', 'cosmetics']);

      tags = toggleGroupTag(tags, 'pets');
      expect(tags).toEqual(['baby', 'cosmetics']);

      tags = toggleGroupTag(tags, 'pets');
      expect(tags).toEqual(['baby', 'cosmetics', 'pets']);
    });
  });

  describe('ROLE_LABEL_KEYS and role mappings', () => {
    it('maps all defined database HouseholdRole values to valid i18n keys', () => {
      const expectedRoles: HouseholdRole[] = [
        'owner',
        'admin',
        'member',
        'viewer',
      ];

      for (const role of expectedRoles) {
        expect(ROLE_LABEL_KEYS[role]).toBe(`household.roles.${role}`);
      }
    });

    it('translates all roles into expected Vietnamese UI labels', () => {
      expect(i18n.t(ROLE_LABEL_KEYS.owner)).toBe('Chủ nhà');
      expect(i18n.t(ROLE_LABEL_KEYS.admin)).toBe('Quản trị');
      expect(i18n.t(ROLE_LABEL_KEYS.member)).toBe('Thành viên');
      expect(i18n.t(ROLE_LABEL_KEYS.viewer)).toBe('Xem');
    });
  });

  describe('PRESET_GROUP_TAGS configuration', () => {
    it('includes all 3 preset tags with valid translation keys', () => {
      const keys = PRESET_GROUP_TAGS.map((t) => t.key);
      expect(keys).toEqual(['baby', 'pets', 'cosmetics']);

      for (const preset of PRESET_GROUP_TAGS) {
        const title = i18n.t(preset.titleKey);
        const description = i18n.t(preset.descriptionKey);

        expect(title).toBeTruthy();
        expect(description).toBeTruthy();
        expect(title).not.toBe(preset.titleKey);
        expect(description).not.toBe(preset.descriptionKey);
      }
    });

    it('translates preset titles to exact specified labels', () => {
      const babyTag = PRESET_GROUP_TAGS.find((t) => t.key === 'baby');
      const petsTag = PRESET_GROUP_TAGS.find((t) => t.key === 'pets');
      const cosmeticsTag = PRESET_GROUP_TAGS.find((t) => t.key === 'cosmetics');

      expect(i18n.t(babyTag!.titleKey)).toBe('Mẹ & Bé');
      expect(i18n.t(petsTag!.titleKey)).toBe('Thú cưng');
      expect(i18n.t(cosmeticsTag!.titleKey)).toBe('Mỹ phẩm');
    });
  });
});
