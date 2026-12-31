import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  HEX_COLOR_REGEX,
  PERSON_KINDS,
  PERSON_KIND_I18N_KEYS,
  PRESET_PERSON_COLORS,
  buildCategoryTree,
  categoryFormSchema,
  categoryNameSchema,
  locationFormSchema,
  locationNameSchema,
  personColorSchema,
  personFormSchema,
  personKindSchema,
  personNameSchema,
  type CategoryRow,
} from '@/lib/taxonomy-validation';

describe('taxonomy validation and tree helpers', () => {
  // ==========================================
  // CATEGORIES
  // ==========================================
  describe('categoryNameSchema and categoryFormSchema', () => {
    it('accepts valid category names and trims whitespace', () => {
      const validCases = [
        { input: 'Thực phẩm', expected: 'Thực phẩm' },
        { input: '   Chăm sóc cá nhân   ', expected: 'Chăm sóc cá nhân' },
        { input: 'Gia vị & Đồ khô', expected: 'Gia vị & Đồ khô' },
      ];

      for (const { input, expected } of validCases) {
        const result = categoryNameSchema.safeParse(input);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(expected);
        }
      }
    });

    it('rejects empty or whitespace-only category names with nameRequired message', () => {
      const emptyCases = ['', '   ', '\t\n'];

      for (const input of emptyCases) {
        const result = categoryNameSchema.safeParse(input);
        expect(result.success).toBe(false);
        if (!result.success) {
          const key = result.error.issues[0].message;
          expect(key).toBe('taxonomy.categories.errors.nameRequired');
          expect(i18n.t(key)).toBe('Bạn chưa nhập tên danh mục.');
        }
      }
    });

    it('rejects category names exceeding 100 characters', () => {
      const longName = 'C'.repeat(101);
      const result = categoryNameSchema.safeParse(longName);
      expect(result.success).toBe(false);
      if (!result.success) {
        const key = result.error.issues[0].message;
        expect(key).toBe('taxonomy.categories.errors.nameTooLong');
        expect(i18n.t(key)).toBe('Tên danh mục không được vượt quá 100 ký tự.');
      }
    });

    it('validates categoryFormSchema with default icon and optional parent_id', () => {
      const validRoot = {
        name: 'Đồ gia dụng',
      };

      const result = categoryFormSchema.safeParse(validRoot);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Đồ gia dụng');
        expect(result.data.icon).toBe('package');
        expect(result.data.parent_id).toBeUndefined();
      }

      const validChild = {
        name: 'Đồ điện tử',
        icon: 'plug',
        parent_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      };

      const childResult = categoryFormSchema.safeParse(validChild);
      expect(childResult.success).toBe(true);
      if (childResult.success) {
        expect(childResult.data.parent_id).toBe(
          'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        );
      }
    });

    it('rejects categoryFormSchema when parent_id is not a valid uuid', () => {
      const invalidChild = {
        name: 'Con không hợp lệ',
        parent_id: 'not-a-uuid',
      };

      const result = categoryFormSchema.safeParse(invalidChild);
      expect(result.success).toBe(false);
    });
  });

  // ==========================================
  // LOCATIONS
  // ==========================================
  describe('locationNameSchema and locationFormSchema', () => {
    it('accepts valid location names and trims whitespace', () => {
      const validCases = [
        { input: 'Tủ lạnh', expected: 'Tủ lạnh' },
        { input: '  Ngăn đông đá  ', expected: 'Ngăn đông đá' },
        { input: 'Kệ bếp tầng 2', expected: 'Kệ bếp tầng 2' },
      ];

      for (const { input, expected } of validCases) {
        const result = locationNameSchema.safeParse(input);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(expected);
        }
      }
    });

    it('rejects empty location names with nameRequired message', () => {
      const result = locationNameSchema.safeParse('   ');
      expect(result.success).toBe(false);
      if (!result.success) {
        const key = result.error.issues[0].message;
        expect(key).toBe('taxonomy.locations.errors.nameRequired');
        expect(i18n.t(key)).toBe('Bạn chưa nhập tên vị trí.');
      }
    });

    it('rejects location names exceeding 100 characters', () => {
      const longName = 'L'.repeat(101);
      const result = locationNameSchema.safeParse(longName);
      expect(result.success).toBe(false);
      if (!result.success) {
        const key = result.error.issues[0].message;
        expect(key).toBe('taxonomy.locations.errors.nameTooLong');
        expect(i18n.t(key)).toBe('Tên vị trí không được vượt quá 100 ký tự.');
      }
    });

    it('validates locationFormSchema with default icon', () => {
      const result = locationFormSchema.safeParse({ name: 'Tủ thuốc' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Tủ thuốc');
        expect(result.data.icon).toBe('map-pin');
      }
    });
  });

  // ==========================================
  // PERSONS
  // ==========================================
  describe('personNameSchema, personColorSchema, and personFormSchema', () => {
    it('accepts valid person names and trims whitespace', () => {
      const result = personNameSchema.safeParse('   Bé Bắp   ');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Bé Bắp');
      }
    });

    it('rejects empty person names with nameRequired message', () => {
      const result = personNameSchema.safeParse('');
      expect(result.success).toBe(false);
      if (!result.success) {
        const key = result.error.issues[0].message;
        expect(key).toBe('taxonomy.persons.errors.nameRequired');
        expect(i18n.t(key)).toBe('Bạn chưa nhập tên người dùng.');
      }
    });

    it('validates all person kinds and their i18n translations', () => {
      for (const kind of PERSON_KINDS) {
        const result = personKindSchema.safeParse(kind);
        expect(result.success).toBe(true);
        expect(i18n.t(PERSON_KIND_I18N_KEYS[kind])).toBeTruthy();
      }

      const invalidKindResult = personKindSchema.safeParse('robot');
      expect(invalidKindResult.success).toBe(false);
      if (!invalidKindResult.success) {
        const key = invalidKindResult.error.issues[0].message;
        expect(key).toBe('taxonomy.persons.errors.kindInvalid');
      }
    });

    it('validates hex color format (#RRGGBB)', () => {
      const validColors = [
        '#0d6b4f',
        '#ffffff',
        '#000000',
        '#A1B2C3',
        '#7C3AED',
      ];

      for (const hex of validColors) {
        expect(HEX_COLOR_REGEX.test(hex)).toBe(true);
        const result = personColorSchema.safeParse(hex);
        expect(result.success).toBe(true);
      }

      const invalidColors = [
        '#fff',
        '#1234567',
        'red',
        'rgb(0,0,0)',
        '0d6b4f',
        '#0d6b4z',
      ];

      for (const hex of invalidColors) {
        expect(HEX_COLOR_REGEX.test(hex)).toBe(false);
        const result = personColorSchema.safeParse(hex);
        expect(result.success).toBe(false);
        if (!result.success) {
          const key = result.error.issues[0].message;
          expect(key).toBe('taxonomy.persons.errors.colorInvalid');
          expect(i18n.t(key)).toBe(
            'Mã màu đại diện không hợp lệ (cần định dạng #RRGGBB).',
          );
        }
      }
    });

    it('all PRESET_PERSON_COLORS satisfy the hex color regex', () => {
      for (const preset of PRESET_PERSON_COLORS) {
        expect(HEX_COLOR_REGEX.test(preset.hex)).toBe(true);
        expect(i18n.t(preset.labelKey)).toBeTruthy();
      }
    });

    it('validates complete personFormSchema with optional linked_user_id', () => {
      const payload = {
        name: 'Mẹ',
        kind: 'adult' as const,
        color: '#b4233b',
        linked_user_id: 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
      };

      const result = personFormSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Mẹ');
        expect(result.data.kind).toBe('adult');
        expect(result.data.color).toBe('#b4233b');
        expect(result.data.linked_user_id).toBe(
          'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        );
      }
    });
  });

  // ==========================================
  // CATEGORY TREE HELPER
  // ==========================================
  describe('buildCategoryTree', () => {
    const mockCategories: CategoryRow[] = [
      {
        id: 'cat-root-2',
        household_id: 'house-1',
        parent_id: null,
        template_id: null,
        name: 'Sức khỏe & Y tế',
        icon: 'heart-pulse',
        sort_order: 20,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        created_by: null,
        archived_at: null,
      },
      {
        id: 'cat-root-1',
        household_id: 'house-1',
        parent_id: null,
        template_id: null,
        name: 'Thực phẩm',
        icon: 'utensils',
        sort_order: 10,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        created_by: null,
        archived_at: null,
      },
      {
        id: 'cat-child-1-2',
        household_id: 'house-1',
        parent_id: 'cat-root-1',
        template_id: null,
        name: 'Đồ uống',
        icon: 'wine',
        sort_order: 2,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        created_by: null,
        archived_at: null,
      },
      {
        id: 'cat-child-1-1',
        household_id: 'house-1',
        parent_id: 'cat-root-1',
        template_id: null,
        name: 'Gia vị',
        icon: 'package',
        sort_order: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        created_by: null,
        archived_at: null,
      },
      {
        id: 'cat-child-2-1',
        household_id: 'house-1',
        parent_id: 'cat-root-2',
        template_id: null,
        name: 'Thuốc hạ sốt',
        icon: 'heart-pulse',
        sort_order: 0,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        created_by: null,
        archived_at: null,
      },
    ];

    it('builds a 2-level hierarchy with sorted roots and sorted children', () => {
      const tree = buildCategoryTree(mockCategories);

      expect(tree).toHaveLength(2);

      // Root 1: Thực phẩm (sort_order: 10)
      expect(tree[0].id).toBe('cat-root-1');
      expect(tree[0].name).toBe('Thực phẩm');
      expect(tree[0].children).toHaveLength(2);
      expect(tree[0].children[0].id).toBe('cat-child-1-1'); // sort_order: 1
      expect(tree[0].children[1].id).toBe('cat-child-1-2'); // sort_order: 2

      // Root 2: Sức khỏe & Y tế (sort_order: 20)
      expect(tree[1].id).toBe('cat-root-2');
      expect(tree[1].name).toBe('Sức khỏe & Y tế');
      expect(tree[1].children).toHaveLength(1);
      expect(tree[1].children[0].id).toBe('cat-child-2-1');
    });

    it('recovers orphaned categories by promoting them to root level', () => {
      const categoriesWithOrphan: CategoryRow[] = [
        ...mockCategories,
        {
          id: 'cat-orphan',
          household_id: 'house-1',
          parent_id: 'non-existent-parent-id',
          template_id: null,
          name: 'Danh mục mồ côi',
          icon: 'package',
          sort_order: 5,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          created_by: null,
          archived_at: null,
        },
      ];

      const tree = buildCategoryTree(categoriesWithOrphan);

      // Should have 3 roots now: orphan (sort_order: 5), root-1 (sort_order: 10), root-2 (sort_order: 20)
      expect(tree).toHaveLength(3);
      expect(tree[0].id).toBe('cat-orphan');
      expect(tree[0].parent_id).toBeNull();
      expect(tree[0].children).toEqual([]);
    });

    it('handles empty category list gracefully', () => {
      const tree = buildCategoryTree([]);
      expect(tree).toEqual([]);
    });
  });
});
