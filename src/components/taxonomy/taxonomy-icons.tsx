import type { ComponentType } from 'react';
import {
  Apple,
  Archive,
  Baby,
  Bath,
  Bed,
  Book,
  Box,
  Briefcase,
  Building,
  Car,
  Carrot,
  Cat,
  Coffee,
  CookingPot,
  Dog,
  DoorClosed,
  Flower2,
  Hammer,
  HeartPulse,
  Home,
  Layers,
  MapPin,
  Package,
  Plug,
  Refrigerator,
  Scissors,
  Shirt,
  ShoppingBag,
  Snowflake,
  Sofa,
  Sparkles,
  Sun,
  Tag,
  Utensils,
  Warehouse,
  Wine,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export interface IconOption {
  key: string;
  icon: ComponentType<{ className?: string }>;
  labelKey: string;
}

export const CATEGORY_ICON_OPTIONS: IconOption[] = [
  { key: 'package', icon: Package, labelKey: 'taxonomy.icons.package' },
  { key: 'utensils', icon: Utensils, labelKey: 'taxonomy.icons.utensils' },
  { key: 'apple', icon: Apple, labelKey: 'taxonomy.icons.apple' },
  { key: 'carrot', icon: Carrot, labelKey: 'taxonomy.icons.carrot' },
  { key: 'coffee', icon: Coffee, labelKey: 'taxonomy.icons.coffee' },
  { key: 'wine', icon: Wine, labelKey: 'taxonomy.icons.wine' },
  {
    key: 'heart-pulse',
    icon: HeartPulse,
    labelKey: 'taxonomy.icons.heartPulse',
  },
  { key: 'sparkles', icon: Sparkles, labelKey: 'taxonomy.icons.sparkles' },
  { key: 'bath', icon: Bath, labelKey: 'taxonomy.icons.bath' },
  { key: 'shirt', icon: Shirt, labelKey: 'taxonomy.icons.shirt' },
  { key: 'baby', icon: Baby, labelKey: 'taxonomy.icons.baby' },
  { key: 'dog', icon: Dog, labelKey: 'taxonomy.icons.dog' },
  { key: 'cat', icon: Cat, labelKey: 'taxonomy.icons.cat' },
  { key: 'home', icon: Home, labelKey: 'taxonomy.icons.home' },
  { key: 'hammer', icon: Hammer, labelKey: 'taxonomy.icons.hammer' },
  { key: 'plug', icon: Plug, labelKey: 'taxonomy.icons.plug' },
  { key: 'book', icon: Book, labelKey: 'taxonomy.icons.book' },
  { key: 'scissors', icon: Scissors, labelKey: 'taxonomy.icons.scissors' },
  { key: 'flower-2', icon: Flower2, labelKey: 'taxonomy.icons.flower' },
  {
    key: 'shopping-bag',
    icon: ShoppingBag,
    labelKey: 'taxonomy.icons.shoppingBag',
  },
  { key: 'tag', icon: Tag, labelKey: 'taxonomy.icons.tag' },
];

export const LOCATION_ICON_OPTIONS: IconOption[] = [
  { key: 'map-pin', icon: MapPin, labelKey: 'taxonomy.icons.mapPin' },
  {
    key: 'refrigerator',
    icon: Refrigerator,
    labelKey: 'taxonomy.icons.refrigerator',
  },
  { key: 'snowflake', icon: Snowflake, labelKey: 'taxonomy.icons.snowflake' },
  { key: 'archive', icon: Archive, labelKey: 'taxonomy.icons.archive' },
  { key: 'box', icon: Box, labelKey: 'taxonomy.icons.box' },
  { key: 'layers', icon: Layers, labelKey: 'taxonomy.icons.layers' },
  {
    key: 'door-closed',
    icon: DoorClosed,
    labelKey: 'taxonomy.icons.doorClosed',
  },
  {
    key: 'cooking-pot',
    icon: CookingPot,
    labelKey: 'taxonomy.icons.cookingPot',
  },
  { key: 'sofa', icon: Sofa, labelKey: 'taxonomy.icons.sofa' },
  { key: 'bed', icon: Bed, labelKey: 'taxonomy.icons.bed' },
  { key: 'bath', icon: Bath, labelKey: 'taxonomy.icons.bath' },
  { key: 'warehouse', icon: Warehouse, labelKey: 'taxonomy.icons.warehouse' },
  { key: 'car', icon: Car, labelKey: 'taxonomy.icons.car' },
  { key: 'briefcase', icon: Briefcase, labelKey: 'taxonomy.icons.briefcase' },
  { key: 'building', icon: Building, labelKey: 'taxonomy.icons.building' },
  { key: 'sun', icon: Sun, labelKey: 'taxonomy.icons.sun' },
];

const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  package: Package,
  utensils: Utensils,
  apple: Apple,
  carrot: Carrot,
  coffee: Coffee,
  wine: Wine,
  'heart-pulse': HeartPulse,
  sparkles: Sparkles,
  bath: Bath,
  shirt: Shirt,
  baby: Baby,
  dog: Dog,
  cat: Cat,
  home: Home,
  hammer: Hammer,
  plug: Plug,
  book: Book,
  scissors: Scissors,
  'flower-2': Flower2,
  'shopping-bag': ShoppingBag,
  tag: Tag,
  'map-pin': MapPin,
  refrigerator: Refrigerator,
  snowflake: Snowflake,
  archive: Archive,
  box: Box,
  layers: Layers,
  'door-closed': DoorClosed,
  'cooking-pot': CookingPot,
  sofa: Sofa,
  bed: Bed,
  warehouse: Warehouse,
  car: Car,
  briefcase: Briefcase,
  building: Building,
  sun: Sun,
};

export interface TaxonomyIconProps {
  iconName: string;
  fallback?: 'package' | 'map-pin';
  className?: string;
}

export function TaxonomyIcon({
  iconName,
  fallback = 'package',
  className = 'size-5',
}: TaxonomyIconProps) {
  const IconComponent =
    ICON_MAP[iconName] ?? (fallback === 'map-pin' ? MapPin : Package);
  return <IconComponent className={className} aria-hidden="true" />;
}

export interface IconPickerProps {
  value: string;
  onChange: (iconKey: string) => void;
  options: IconOption[];
  label?: string;
}

export function IconPicker({
  value,
  onChange,
  options,
  label,
}: IconPickerProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div
        role="radiogroup"
        aria-label={label ?? t('taxonomy.icons.pickerLabel')}
        className="grid max-h-44 grid-cols-5 gap-2 overflow-y-auto rounded-control border border-line bg-canvas p-1.5 sm:grid-cols-7"
      >
        {options.map((opt) => {
          const isSelected = value === opt.key;
          const IconComp = opt.icon;
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={isSelected}
              title={t(opt.labelKey)}
              onClick={() => onChange(opt.key)}
              className={cn(
                'flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control border transition-colors',
                isSelected
                  ? 'border-accent bg-accent-soft font-semibold text-accent ring-2 ring-accent'
                  : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink',
              )}
            >
              <IconComp className="size-5" />
              <span className="sr-only">{t(opt.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
