-- Accounts, households, invites, and taxonomy schema for homestock (Kho Nhà).
-- Depends on 20261230000001_initial_schema.sql (private schema, set_updated_at, has_role,
-- households, household_members, profiles).

-- =============================================================================
-- 1. Shared template tables (read-only for authenticated, denied to anon)
-- =============================================================================

CREATE TABLE public.category_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.category_templates(id) ON DELETE CASCADE,
  key text NOT NULL UNIQUE CHECK (char_length(trim(key)) > 0),
  name_vi text NOT NULL CHECK (char_length(trim(name_vi)) > 0),
  name_en text NOT NULL CHECK (char_length(trim(name_en)) > 0),
  icon text NOT NULL DEFAULT 'package' CHECK (char_length(trim(icon)) > 0),
  group_tag text NOT NULL DEFAULT 'core' CHECK (char_length(trim(group_tag)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT category_templates_parent_not_self_check CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX category_templates_parent_id_idx
  ON public.category_templates (parent_id)
  WHERE parent_id IS NOT NULL;

CREATE INDEX category_templates_group_tag_idx
  ON public.category_templates (group_tag, sort_order);

CREATE TABLE public.location_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE CHECK (char_length(trim(key)) > 0),
  name_vi text NOT NULL CHECK (char_length(trim(name_vi)) > 0),
  name_en text NOT NULL CHECK (char_length(trim(name_en)) > 0),
  icon text NOT NULL DEFAULT 'map-pin' CHECK (char_length(trim(icon)) > 0),
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE public.item_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_template_id uuid NOT NULL REFERENCES public.category_templates(id) ON DELETE RESTRICT,
  name_vi text NOT NULL CHECK (char_length(trim(name_vi)) > 0),
  name_en text NOT NULL CHECK (char_length(trim(name_en)) > 0),
  unit_label text NOT NULL CHECK (char_length(trim(unit_label)) > 0),
  default_min integer NOT NULL DEFAULT 1 CHECK (default_min >= 0),
  track_expiry boolean NOT NULL DEFAULT false,
  pao_days integer CHECK (pao_days IS NULL OR pao_days > 0),
  group_tag text NOT NULL DEFAULT 'core' CHECK (char_length(trim(group_tag)) > 0)
);

CREATE INDEX item_templates_category_template_id_idx
  ON public.item_templates (category_template_id);

CREATE INDEX item_templates_group_tag_idx
  ON public.item_templates (group_tag);

ALTER TABLE public.category_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_templates FORCE ROW LEVEL SECURITY;

ALTER TABLE public.location_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_templates FORCE ROW LEVEL SECURITY;

ALTER TABLE public.item_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_templates FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.category_templates FROM anon, authenticated;
GRANT SELECT ON public.category_templates TO authenticated;

REVOKE ALL ON public.location_templates FROM anon, authenticated;
GRANT SELECT ON public.location_templates TO authenticated;

REVOKE ALL ON public.item_templates FROM anon, authenticated;
GRANT SELECT ON public.item_templates TO authenticated;

CREATE POLICY category_templates_select ON public.category_templates
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY location_templates_select ON public.location_templates
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY item_templates_select ON public.item_templates
  FOR SELECT TO authenticated
  USING (true);

-- =============================================================================
-- 2. Template seed data (Vietnamese display labels in name_vi / unit_label)
-- =============================================================================

INSERT INTO public.category_templates (id, parent_id, key, name_vi, name_en, icon, group_tag, sort_order) VALUES
  -- Core root categories
  ('10000000-0000-4000-8000-000000000001', NULL, 'food', 'Thực phẩm', 'Food', 'utensils', 'core', 10),
  ('10000000-0000-4000-8000-000000000002', NULL, 'health', 'Sức khỏe', 'Health', 'heart-pulse', 'core', 20),
  ('10000000-0000-4000-8000-000000000003', NULL, 'personal_care', 'Chăm sóc cá nhân', 'Personal care', 'sparkles', 'core', 30),
  ('10000000-0000-4000-8000-000000000004', NULL, 'household', 'Vệ sinh nhà cửa', 'Household', 'home', 'core', 40),
  -- Optional root categories
  ('10000000-0000-4000-8000-000000000005', NULL, 'cosmetics', 'Mỹ phẩm', 'Cosmetics', 'palette', 'cosmetics', 50),
  ('10000000-0000-4000-8000-000000000006', NULL, 'baby', 'Mẹ & Bé', 'Baby', 'baby', 'baby', 60),
  ('10000000-0000-4000-8000-000000000007', NULL, 'pets', 'Thú cưng', 'Pets', 'paw-print', 'pets', 70),
  -- Food children (core)
  ('10000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001', 'food_spices', 'Gia vị', 'Spices', 'flame', 'core', 11),
  ('10000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001', 'food_dry', 'Đồ khô', 'Dry food', 'wheat', 'core', 12),
  ('10000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000001', 'food_snacks', 'Đồ ăn vặt', 'Snacks', 'cookie', 'core', 13),
  ('10000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000001', 'food_drinks', 'Đồ uống', 'Drinks', 'cup-soda', 'core', 14),
  ('10000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000001', 'food_fresh', 'Đồ tươi sống', 'Fresh food', 'carrot', 'core', 15),
  ('10000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000001', 'food_frozen', 'Đồ đông lạnh', 'Frozen food', 'snowflake', 'core', 16),
  ('10000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000001', 'food_dairy', 'Sữa & chế phẩm', 'Dairy', 'milk', 'core', 17),
  -- Health children (core)
  ('10000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000002', 'health_medicine', 'Thuốc', 'Medicine', 'pill', 'core', 21),
  ('10000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000002', 'health_first_aid', 'Sơ cứu', 'First aid', 'bandage', 'core', 22),
  -- Personal care children (core)
  ('10000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000003', 'personal_hair_body', 'Tắm & gội', 'Hair & body', 'droplets', 'core', 31),
  ('10000000-0000-4000-8000-000000000032', '10000000-0000-4000-8000-000000000003', 'personal_oral', 'Chăm sóc răng miệng', 'Oral care', 'smile', 'core', 32),
  ('10000000-0000-4000-8000-000000000033', '10000000-0000-4000-8000-000000000003', 'personal_paper', 'Giấy & khăn', 'Paper & tissues', 'scroll', 'core', 33),
  -- Household children (core)
  ('10000000-0000-4000-8000-000000000041', '10000000-0000-4000-8000-000000000004', 'household_cleaning', 'Chất tẩy rửa', 'Cleaning', 'spray-can', 'core', 41),
  ('10000000-0000-4000-8000-000000000042', '10000000-0000-4000-8000-000000000004', 'household_laundry', 'Giặt giũ', 'Laundry', 'shirt', 'core', 42),
  ('10000000-0000-4000-8000-000000000043', '10000000-0000-4000-8000-000000000004', 'household_kitchen', 'Đồ dùng bếp', 'Kitchen supplies', 'package', 'core', 43),
  -- Cosmetics children (optional)
  ('10000000-0000-4000-8000-000000000051', '10000000-0000-4000-8000-000000000005', 'cosmetics_skincare', 'Chăm sóc da', 'Skincare', 'sun', 'cosmetics', 51),
  ('10000000-0000-4000-8000-000000000052', '10000000-0000-4000-8000-000000000005', 'cosmetics_makeup', 'Trang điểm', 'Makeup', 'brush', 'cosmetics', 52),
  -- Baby children (optional)
  ('10000000-0000-4000-8000-000000000061', '10000000-0000-4000-8000-000000000006', 'baby_food', 'Sữa & ăn dặm', 'Formula & food', 'milk', 'baby', 61),
  ('10000000-0000-4000-8000-000000000062', '10000000-0000-4000-8000-000000000006', 'baby_care', 'Tã & chăm sóc bé', 'Diapers & care', 'heart', 'baby', 62),
  -- Pets children (optional)
  ('10000000-0000-4000-8000-000000000071', '10000000-0000-4000-8000-000000000007', 'pets_food', 'Thức ăn thú cưng', 'Pet food', 'bone', 'pets', 71),
  ('10000000-0000-4000-8000-000000000072', '10000000-0000-4000-8000-000000000007', 'pets_care', 'Chăm sóc thú cưng', 'Pet care', 'paw-print', 'pets', 72);

INSERT INTO public.location_templates (id, key, name_vi, name_en, icon, sort_order) VALUES
  ('20000000-0000-4000-8000-000000000001', 'fridge', 'Tủ lạnh', 'Fridge', 'refrigerator', 10),
  ('20000000-0000-4000-8000-000000000002', 'freezer', 'Ngăn đông', 'Freezer', 'snowflake', 20),
  ('20000000-0000-4000-8000-000000000003', 'kitchen_cabinet', 'Tủ bếp', 'Kitchen cabinet', 'cabinet', 30),
  ('20000000-0000-4000-8000-000000000004', 'spice_rack', 'Kệ gia vị', 'Spice rack', 'flame', 40),
  ('20000000-0000-4000-8000-000000000005', 'bathroom_shelf', 'Kệ phòng tắm', 'Bathroom shelf', 'bath', 50),
  ('20000000-0000-4000-8000-000000000006', 'medicine_box', 'Tủ thuốc', 'Medicine box', 'briefcase-medical', 60),
  ('20000000-0000-4000-8000-000000000007', 'closet', 'Tủ quần áo', 'Closet', 'shirt', 70),
  ('20000000-0000-4000-8000-000000000008', 'storage', 'Kho', 'Storage', 'box', 80),
  ('20000000-0000-4000-8000-000000000009', 'laundry_area', 'Khu giặt', 'Laundry area', 'washing-machine', 90);

INSERT INTO public.item_templates (id, category_template_id, name_vi, name_en, unit_label, default_min, track_expiry, pao_days, group_tag) VALUES
  -- Spices
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000011', 'Nước mắm', 'Fish sauce', 'chai', 1, true, 180, 'core'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000011', 'Nước tương', 'Soy sauce', 'chai', 1, true, 180, 'core'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000011', 'Dầu ăn', 'Cooking oil', 'chai', 1, true, 90, 'core'),
  ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000011', 'Muối', 'Salt', 'gói', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000011', 'Đường', 'Sugar', 'gói', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000011', 'Hạt nêm', 'Seasoning powder', 'gói', 1, true, 90, 'core'),
  -- Dry food
  ('30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000012', 'Gạo', 'Rice', 'túi', 1, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000012', 'Mì gói', 'Instant noodles', 'gói', 5, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000012', 'Bún khô', 'Dry rice vermicelli', 'gói', 1, true, NULL, 'core'),
  -- Snacks & drinks
  ('30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000013', 'Bánh quy', 'Crackers', 'hộp', 1, true, 14, 'core'),
  ('30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000013', 'Hạt điều', 'Cashew nuts', 'hộp', 1, true, 30, 'core'),
  ('30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000014', 'Cà phê hòa tan', 'Instant coffee', 'hộp', 1, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000014', 'Nước suối', 'Bottled water', 'lốc', 1, true, NULL, 'core'),
  -- Fresh, frozen, dairy
  ('30000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000015', 'Trứng gà', 'Chicken eggs', 'vỉ', 1, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000016', 'Há cảo đông lạnh', 'Frozen dumplings', 'gói', 1, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000017', 'Sữa tươi tiệt trùng', 'UHT milk', 'lốc', 1, true, 3, 'core'),
  ('30000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000017', 'Sữa chua', 'Yogurt', 'lốc', 1, true, NULL, 'core'),
  -- Health
  ('30000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000021', 'Thuốc hạ sốt', 'Fever reducer', 'vỉ', 1, true, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000021', 'Nước muối sinh lý', 'Saline solution', 'chai', 1, true, 30, 'core'),
  ('30000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000022', 'Băng cá nhân', 'Adhesive bandages', 'hộp', 1, true, NULL, 'core'),
  -- Personal care
  ('30000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000031', 'Dầu gội', 'Shampoo', 'chai', 1, true, 365, 'core'),
  ('30000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000031', 'Sữa tắm', 'Body wash', 'chai', 1, true, 365, 'core'),
  ('30000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000032', 'Kem đánh răng', 'Toothpaste', 'tuýp', 1, true, 180, 'core'),
  ('30000000-0000-4000-8000-000000000024', '10000000-0000-4000-8000-000000000033', 'Giấy vệ sinh', 'Toilet paper', 'lốc', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000025', '10000000-0000-4000-8000-000000000033', 'Khăn giấy rút', 'Facial tissue', 'gói', 2, false, NULL, 'core'),
  -- Household
  ('30000000-0000-4000-8000-000000000026', '10000000-0000-4000-8000-000000000041', 'Nước rửa chén', 'Dish soap', 'chai', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000027', '10000000-0000-4000-8000-000000000041', 'Nước lau sàn', 'Floor cleaner', 'chai', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000028', '10000000-0000-4000-8000-000000000042', 'Nước giặt', 'Laundry detergent', 'túi', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000029', '10000000-0000-4000-8000-000000000042', 'Nước xả vải', 'Fabric softener', 'túi', 1, false, NULL, 'core'),
  ('30000000-0000-4000-8000-000000000030', '10000000-0000-4000-8000-000000000043', 'Túi rác', 'Trash bags', 'cuộn', 2, false, NULL, 'core'),
  -- Cosmetics (optional)
  ('30000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000051', 'Kem chống nắng', 'Sunscreen', 'tuýp', 1, true, 180, 'cosmetics'),
  ('30000000-0000-4000-8000-000000000032', '10000000-0000-4000-8000-000000000052', 'Mascara', 'Mascara', 'cây', 1, true, 90, 'cosmetics'),
  -- Baby (optional)
  ('30000000-0000-4000-8000-000000000033', '10000000-0000-4000-8000-000000000061', 'Sữa công thức', 'Baby formula', 'lon', 1, true, 21, 'baby'),
  ('30000000-0000-4000-8000-000000000034', '10000000-0000-4000-8000-000000000062', 'Tã dán', 'Diapers', 'bịch', 1, false, NULL, 'baby'),
  -- Pets (optional)
  ('30000000-0000-4000-8000-000000000035', '10000000-0000-4000-8000-000000000071', 'Hạt khô thú cưng', 'Dry pet food', 'túi', 1, true, 60, 'pets'),
  ('30000000-0000-4000-8000-000000000036', '10000000-0000-4000-8000-000000000072', 'Cát vệ sinh mèo', 'Cat litter', 'túi', 1, false, NULL, 'pets');

-- =============================================================================
-- 3. Per-household taxonomy tables (composite FKs + soft delete via archived_at)
-- =============================================================================

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  parent_id uuid,
  template_id uuid REFERENCES public.category_templates(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  icon text NOT NULL DEFAULT 'package' CHECK (char_length(trim(icon)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at timestamptz,
  CONSTRAINT categories_household_id_key UNIQUE (household_id, id),
  CONSTRAINT categories_parent_not_self_check CHECK (parent_id IS NULL OR parent_id <> id),
  CONSTRAINT categories_parent_fk
    FOREIGN KEY (household_id, parent_id)
    REFERENCES public.categories (household_id, id)
);

CREATE INDEX categories_household_parent_idx
  ON public.categories (household_id, parent_id, sort_order);

CREATE INDEX categories_template_id_idx
  ON public.categories (template_id)
  WHERE template_id IS NOT NULL;

CREATE INDEX categories_created_by_idx
  ON public.categories (created_by)
  WHERE created_by IS NOT NULL;

CREATE OR REPLACE FUNCTION private.check_category_max_depth()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_parent_parent_id uuid;
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT c.parent_id
  INTO v_parent_parent_id
  FROM public.categories c
  WHERE c.household_id = NEW.household_id
    AND c.id = NEW.parent_id;

  IF v_parent_parent_id IS NOT NULL THEN
    RAISE EXCEPTION 'categories support at most 2 levels'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'UPDATE' AND EXISTS (
    SELECT 1
    FROM public.categories c
    WHERE c.household_id = NEW.household_id
      AND c.parent_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'category with children cannot become a child category'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.check_category_max_depth() FROM PUBLIC, anon;

CREATE TRIGGER categories_check_max_depth
  BEFORE INSERT OR UPDATE OF parent_id ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION private.check_category_max_depth();

CREATE TRIGGER categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.location_templates(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  icon text NOT NULL DEFAULT 'map-pin' CHECK (char_length(trim(icon)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at timestamptz,
  CONSTRAINT locations_household_id_key UNIQUE (household_id, id)
);

CREATE INDEX locations_household_sort_idx
  ON public.locations (household_id, sort_order);

CREATE INDEX locations_template_id_idx
  ON public.locations (template_id)
  WHERE template_id IS NOT NULL;

CREATE INDEX locations_created_by_idx
  ON public.locations (created_by)
  WHERE created_by IS NOT NULL;

CREATE TRIGGER locations_set_updated_at
  BEFORE UPDATE ON public.locations
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.persons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  kind text NOT NULL CHECK (kind IN ('adult', 'child', 'baby', 'pet')),
  color text NOT NULL DEFAULT '#64748b' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  linked_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at timestamptz,
  CONSTRAINT persons_household_id_key UNIQUE (household_id, id),
  CONSTRAINT persons_linked_member_fk
    FOREIGN KEY (household_id, linked_user_id)
    REFERENCES public.household_members (household_id, user_id)
    ON DELETE SET NULL (linked_user_id)
);

CREATE INDEX persons_household_idx
  ON public.persons (household_id);

CREATE INDEX persons_linked_user_id_idx
  ON public.persons (linked_user_id)
  WHERE linked_user_id IS NOT NULL;

CREATE UNIQUE INDEX persons_household_linked_user_active_idx
  ON public.persons (household_id, linked_user_id)
  WHERE linked_user_id IS NOT NULL AND archived_at IS NULL;

CREATE INDEX persons_created_by_idx
  ON public.persons (created_by)
  WHERE created_by IS NOT NULL;

CREATE TRIGGER persons_set_updated_at
  BEFORE UPDATE ON public.persons
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at timestamptz,
  CONSTRAINT stores_household_id_key UNIQUE (household_id, id)
);

CREATE INDEX stores_household_idx
  ON public.stores (household_id);

CREATE INDEX stores_created_by_idx
  ON public.stores (created_by)
  WHERE created_by IS NOT NULL;

CREATE TRIGGER stores_set_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- RLS and grants for taxonomy tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories FORCE ROW LEVEL SECURITY;

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations FORCE ROW LEVEL SECURITY;

ALTER TABLE public.persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.persons FORCE ROW LEVEL SECURITY;

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.categories FROM anon, authenticated;
GRANT SELECT, INSERT ON public.categories TO authenticated;
GRANT UPDATE (parent_id, name, icon, sort_order, archived_at) ON public.categories TO authenticated;

REVOKE ALL ON public.locations FROM anon, authenticated;
GRANT SELECT, INSERT ON public.locations TO authenticated;
GRANT UPDATE (name, icon, sort_order, archived_at) ON public.locations TO authenticated;

REVOKE ALL ON public.persons FROM anon, authenticated;
GRANT SELECT, INSERT ON public.persons TO authenticated;
GRANT UPDATE (name, kind, color, linked_user_id, archived_at) ON public.persons TO authenticated;

REVOKE ALL ON public.stores FROM anon, authenticated;
GRANT SELECT, INSERT ON public.stores TO authenticated;
GRANT UPDATE (name, archived_at) ON public.stores TO authenticated;

-- categories policies
CREATE POLICY categories_select ON public.categories
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY categories_insert ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'admin'))
    AND (created_by IS NULL OR created_by = (SELECT auth.uid()))
  );

CREATE POLICY categories_update ON public.categories
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'admin')))
  WITH CHECK ((SELECT private.has_role(household_id, 'admin')));

-- locations policies
CREATE POLICY locations_select ON public.locations
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY locations_insert ON public.locations
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'admin'))
    AND (created_by IS NULL OR created_by = (SELECT auth.uid()))
  );

CREATE POLICY locations_update ON public.locations
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'admin')))
  WITH CHECK ((SELECT private.has_role(household_id, 'admin')));

-- persons policies
CREATE POLICY persons_select ON public.persons
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY persons_insert ON public.persons
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'admin'))
    AND (created_by IS NULL OR created_by = (SELECT auth.uid()))
  );

CREATE POLICY persons_update ON public.persons
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'admin')))
  WITH CHECK ((SELECT private.has_role(household_id, 'admin')));

-- stores policies
CREATE POLICY stores_select ON public.stores
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'viewer')));

CREATE POLICY stores_insert ON public.stores
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_role(household_id, 'admin'))
    AND (created_by IS NULL OR created_by = (SELECT auth.uid()))
  );

CREATE POLICY stores_update ON public.stores
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_role(household_id, 'admin')))
  WITH CHECK ((SELECT private.has_role(household_id, 'admin')));

-- =============================================================================
-- 4. Invites and rate-limiting tables (ADR 0013, ADR 0032, ADR 0033)
-- =============================================================================

CREATE TABLE public.household_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'member', 'viewer')),
  -- Intentional exception to leading household_id index per ADR 0032 (global token lookup).
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  use_count integer NOT NULL DEFAULT 0 CHECK (use_count >= 0 AND (max_uses IS NULL OR use_count <= max_uses)),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  revoked_at timestamptz,
  CONSTRAINT household_invites_household_id_key UNIQUE (household_id, id)
);

CREATE INDEX household_invites_household_idx
  ON public.household_invites (household_id);

CREATE INDEX household_invites_created_by_idx
  ON public.household_invites (created_by)
  WHERE created_by IS NOT NULL;

CREATE TABLE public.invite_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  success boolean NOT NULL
);

CREATE INDEX invite_attempts_user_time_idx
  ON public.invite_attempts (user_id, attempted_at DESC);

ALTER TABLE public.household_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_invites FORCE ROW LEVEL SECURITY;

ALTER TABLE public.invite_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invite_attempts FORCE ROW LEVEL SECURITY;

-- Never grant SELECT on token_hash to clients (SEC-05). All writes go through RPCs.
REVOKE ALL ON public.household_invites FROM anon, authenticated;
GRANT SELECT (
  id,
  household_id,
  role,
  expires_at,
  max_uses,
  use_count,
  created_at,
  created_by,
  revoked_at
) ON public.household_invites TO authenticated;

-- No direct client access to invite_attempts; managed exclusively by invite_accept RPC.
REVOKE ALL ON public.invite_attempts FROM anon, authenticated;

CREATE POLICY household_invites_select ON public.household_invites
  FOR SELECT TO authenticated
  USING ((SELECT private.has_role(household_id, 'admin')));

-- =============================================================================
-- 5. RPC functions
-- =============================================================================

CREATE OR REPLACE FUNCTION public.create_household_wizard(
  p_name text,
  p_currency text DEFAULT 'VND',
  p_timezone text DEFAULT 'Asia/Ho_Chi_Minh',
  p_group_tags text[] DEFAULT ARRAY['core']::text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_name text := trim(COALESCE(p_name, ''));
  v_currency text := upper(trim(COALESCE(NULLIF(p_currency, ''), 'VND')));
  v_timezone text := trim(COALESCE(NULLIF(p_timezone, ''), 'Asia/Ho_Chi_Minh'));
  v_tags text[];
  v_household_id uuid;
  v_person_id uuid;
  v_person_name text;
  v_categories_count integer;
  v_locations_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_name) = 0 THEN
    RAISE EXCEPTION 'household name cannot be blank' USING ERRCODE = '22023';
  END IF;

  IF v_currency !~ '^[A-Z]{3}$' THEN
    RAISE EXCEPTION 'currency must be a 3-letter ISO code' USING ERRCODE = '22023';
  END IF;

  v_tags := ARRAY(
    SELECT DISTINCT trim(tag)
    FROM pg_catalog.unnest(COALESCE(p_group_tags, ARRAY[]::text[]) || ARRAY['core']::text[]) AS tag
    WHERE tag IS NOT NULL AND char_length(trim(tag)) > 0
  );

  INSERT INTO public.households (name, currency, timezone, created_by)
  VALUES (v_name, v_currency, v_timezone, v_uid)
  RETURNING id INTO v_household_id;

  INSERT INTO public.household_members (household_id, user_id, role)
  VALUES (v_household_id, v_uid, 'owner');

  -- Copy root categories first so child rows can map parent_id to the new household UUIDs.
  INSERT INTO public.categories (household_id, parent_id, template_id, name, icon, sort_order, created_by)
  SELECT v_household_id, NULL, ct.id, ct.name_vi, ct.icon, ct.sort_order, v_uid
  FROM public.category_templates ct
  WHERE ct.parent_id IS NULL
    AND ct.group_tag = ANY(v_tags)
  ORDER BY ct.sort_order, ct.id;

  INSERT INTO public.categories (household_id, parent_id, template_id, name, icon, sort_order, created_by)
  SELECT v_household_id, parent_cat.id, ct.id, ct.name_vi, ct.icon, ct.sort_order, v_uid
  FROM public.category_templates ct
  JOIN public.categories parent_cat
    ON parent_cat.household_id = v_household_id
   AND parent_cat.template_id = ct.parent_id
  WHERE ct.parent_id IS NOT NULL
    AND ct.group_tag = ANY(v_tags)
  ORDER BY ct.sort_order, ct.id;

  SELECT count(*)::integer
  INTO v_categories_count
  FROM public.categories
  WHERE household_id = v_household_id;

  INSERT INTO public.locations (household_id, template_id, name, icon, sort_order, created_by)
  SELECT v_household_id, lt.id, lt.name_vi, lt.icon, lt.sort_order, v_uid
  FROM public.location_templates lt
  ORDER BY lt.sort_order, lt.id;

  SELECT count(*)::integer
  INTO v_locations_count
  FROM public.locations
  WHERE household_id = v_household_id;

  -- Fallback label is Vietnamese because it is stored as end-user data.
  SELECT COALESCE(NULLIF(trim(p.display_name), ''), 'Thành viên')
  INTO v_person_name
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF v_person_name IS NULL THEN
    v_person_name := 'Thành viên';
  END IF;

  INSERT INTO public.persons (household_id, name, kind, color, linked_user_id, created_by)
  VALUES (v_household_id, v_person_name, 'adult', '#2563eb', v_uid, v_uid)
  RETURNING id INTO v_person_id;

  UPDATE public.profiles
  SET last_household_id = v_household_id
  WHERE id = v_uid;

  RETURN pg_catalog.jsonb_build_object(
    'household_id', v_household_id,
    'name', v_name,
    'person_id', v_person_id,
    'categories_count', v_categories_count,
    'locations_count', v_locations_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_household_wizard(text, text, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_household_wizard(text, text, text, text[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_invite(
  p_household_id uuid,
  p_role text,
  p_token_hash text,
  p_expires_at timestamptz DEFAULT NULL,
  p_max_uses integer DEFAULT 1
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_token_hash text := lower(trim(COALESCE(p_token_hash, '')));
  v_expires_at timestamptz := COALESCE(p_expires_at, pg_catalog.now() + interval '7 days');
  v_invite_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.has_role(p_household_id, 'admin') THEN
    RAISE EXCEPTION 'insufficient privileges' USING ERRCODE = '42501';
  END IF;

  IF p_role = 'owner' THEN
    RAISE EXCEPTION 'owner invites are not allowed' USING ERRCODE = '42501';
  END IF;

  IF p_role IS NULL OR p_role NOT IN ('admin', 'member', 'viewer') THEN
    RAISE EXCEPTION 'invalid invite role' USING ERRCODE = '22023';
  END IF;

  IF p_role = 'admin' AND NOT private.has_role(p_household_id, 'owner') THEN
    RAISE EXCEPTION 'only owner can create admin invites' USING ERRCODE = '42501';
  END IF;

  IF v_token_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'token_hash must be a 64-character lowercase SHA-256 hex digest'
      USING ERRCODE = '22023';
  END IF;

  IF v_expires_at <= pg_catalog.now() THEN
    RAISE EXCEPTION 'invite expiry must be in the future' USING ERRCODE = '22023';
  END IF;

  IF p_max_uses IS NOT NULL AND p_max_uses <= 0 THEN
    RAISE EXCEPTION 'max_uses must be positive or null' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.household_invites (
    household_id,
    role,
    token_hash,
    expires_at,
    max_uses,
    created_by
  )
  VALUES (
    p_household_id,
    p_role,
    v_token_hash,
    v_expires_at,
    p_max_uses,
    v_uid
  )
  RETURNING id INTO v_invite_id;

  RETURN v_invite_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_invite(uuid, text, text, timestamptz, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_invite(uuid, text, text, timestamptz, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.invite_accept(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_token_hash text := lower(trim(COALESCE(p_token_hash, '')));
  v_failed_count integer;
  v_invite record;
  v_existing_role text;
  v_inserted_rows integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  -- Return structured errors instead of raising so failed attempts commit for rate limiting.
  SELECT count(*)::integer
  INTO v_failed_count
  FROM public.invite_attempts ia
  WHERE ia.user_id = v_uid
    AND ia.success = false
    AND ia.attempted_at > pg_catalog.now() - interval '1 hour';

  IF v_failed_count >= 10 THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'rate_limited'
    );
  END IF;

  IF v_token_hash !~ '^[0-9a-f]{64}$' THEN
    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, false);
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'invalid_token'
    );
  END IF;

  SELECT
    i.id,
    i.household_id,
    i.role,
    i.expires_at,
    i.max_uses,
    i.use_count,
    i.revoked_at,
    h.deleted_at AS household_deleted_at
  INTO v_invite
  FROM public.household_invites i
  JOIN public.households h ON h.id = i.household_id
  WHERE i.token_hash = v_token_hash
  FOR UPDATE OF i;

  IF NOT FOUND OR v_invite.household_deleted_at IS NOT NULL THEN
    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, false);
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'invalid_token'
    );
  END IF;

  SELECT hm.role
  INTO v_existing_role
  FROM public.household_members hm
  WHERE hm.household_id = v_invite.household_id
    AND hm.user_id = v_uid;

  IF FOUND THEN
    UPDATE public.profiles
    SET last_household_id = v_invite.household_id
    WHERE id = v_uid;

    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, true);

    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'household_id', v_invite.household_id,
      'role', v_existing_role,
      'already_member', true
    );
  END IF;

  IF v_invite.revoked_at IS NOT NULL THEN
    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, false);
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'revoked'
    );
  END IF;

  IF v_invite.expires_at <= pg_catalog.now() THEN
    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, false);
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'expired'
    );
  END IF;

  IF v_invite.max_uses IS NOT NULL AND v_invite.use_count >= v_invite.max_uses THEN
    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, false);
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'error', 'max_uses_reached'
    );
  END IF;

  INSERT INTO public.household_members (household_id, user_id, role)
  VALUES (v_invite.household_id, v_uid, v_invite.role)
  ON CONFLICT (household_id, user_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted_rows = ROW_COUNT;

  IF v_inserted_rows = 0 THEN
    SELECT hm.role
    INTO v_existing_role
    FROM public.household_members hm
    WHERE hm.household_id = v_invite.household_id
      AND hm.user_id = v_uid;

    UPDATE public.profiles
    SET last_household_id = v_invite.household_id
    WHERE id = v_uid;

    INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, true);

    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'household_id', v_invite.household_id,
      'role', v_existing_role,
      'already_member', true
    );
  END IF;

  UPDATE public.household_invites
  SET use_count = use_count + 1
  WHERE id = v_invite.id;

  UPDATE public.profiles
  SET last_household_id = v_invite.household_id
  WHERE id = v_uid;

  INSERT INTO public.invite_attempts (user_id, success) VALUES (v_uid, true);

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'household_id', v_invite.household_id,
    'role', v_invite.role,
    'already_member', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.invite_accept(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invite_accept(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_invite(p_invite_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_household_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT i.household_id
  INTO v_household_id
  FROM public.household_invites i
  WHERE i.id = p_invite_id;

  IF NOT FOUND OR NOT private.has_role(v_household_id, 'admin') THEN
    RAISE EXCEPTION 'invite not found or insufficient privileges' USING ERRCODE = '42501';
  END IF;

  UPDATE public.household_invites
  SET revoked_at = COALESCE(revoked_at, pg_catalog.now())
  WHERE id = p_invite_id;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_invite(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_invite(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_member_role(
  p_household_id uuid,
  p_target_user_id uuid,
  p_new_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_owner boolean;
  v_target_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.has_role(p_household_id, 'admin') THEN
    RAISE EXCEPTION 'insufficient privileges' USING ERRCODE = '42501';
  END IF;

  IF p_new_role = 'owner' THEN
    RAISE EXCEPTION 'owner role can only be changed by ownership transfer' USING ERRCODE = '42501';
  END IF;

  IF p_new_role IS NULL OR p_new_role NOT IN ('admin', 'member', 'viewer') THEN
    RAISE EXCEPTION 'invalid member role' USING ERRCODE = '22023';
  END IF;

  SELECT hm.role
  INTO v_target_role
  FROM public.household_members hm
  WHERE hm.household_id = p_household_id
    AND hm.user_id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'member not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'owner role can only be changed by ownership transfer' USING ERRCODE = '42501';
  END IF;

  v_is_owner := private.has_role(p_household_id, 'owner');

  IF NOT v_is_owner AND (v_target_role = 'admin' OR p_new_role = 'admin') THEN
    RAISE EXCEPTION 'only owner can manage admin roles' USING ERRCODE = '42501';
  END IF;

  UPDATE public.household_members
  SET role = p_new_role
  WHERE household_id = p_household_id
    AND user_id = p_target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_member_role(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_member_role(uuid, uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_member(
  p_household_id uuid,
  p_target_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_target_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.has_role(p_household_id, 'viewer') THEN
    RAISE EXCEPTION 'insufficient privileges' USING ERRCODE = '42501';
  END IF;

  SELECT hm.role
  INTO v_target_role
  FROM public.household_members hm
  WHERE hm.household_id = p_household_id
    AND hm.user_id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'member not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'owner must transfer ownership or delete household before leaving'
      USING ERRCODE = '42501';
  END IF;

  IF p_target_user_id <> v_uid THEN
    IF private.has_role(p_household_id, 'owner') THEN
      -- Owner may remove admin, member, or viewer.
      NULL;
    ELSIF private.has_role(p_household_id, 'admin') AND v_target_role IN ('member', 'viewer') THEN
      -- Admin may remove member or viewer only (ADR 0033).
      NULL;
    ELSE
      RAISE EXCEPTION 'insufficient privileges' USING ERRCODE = '42501';
    END IF;
  END IF;

  DELETE FROM public.household_members
  WHERE household_id = p_household_id
    AND user_id = p_target_user_id;

  UPDATE public.profiles
  SET last_household_id = NULL
  WHERE id = p_target_user_id
    AND last_household_id = p_household_id;
END;
$$;

REVOKE ALL ON FUNCTION public.remove_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_member(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_households()
RETURNS TABLE (
  household_id uuid,
  name text,
  currency text,
  timezone text,
  role text,
  member_count bigint,
  joined_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    h.id AS household_id,
    h.name,
    h.currency,
    h.timezone,
    hm_me.role,
    (
      SELECT count(*)
      FROM public.household_members hm_all
      WHERE hm_all.household_id = h.id
    ) AS member_count,
    hm_me.joined_at
  FROM public.household_members hm_me
  JOIN public.households h ON h.id = hm_me.household_id
  WHERE hm_me.user_id = (SELECT auth.uid())
    AND h.deleted_at IS NULL
  ORDER BY hm_me.joined_at ASC, h.id ASC;
$$;

REVOKE ALL ON FUNCTION public.get_my_households() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_households() TO authenticated;
