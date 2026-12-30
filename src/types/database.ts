export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type HouseholdRole = 'owner' | 'admin' | 'member' | 'viewer';
export type InviteRole = 'admin' | 'member' | 'viewer';
export type PersonKind = 'adult' | 'child' | 'baby' | 'pet';
export type StockMovementType =
  | 'purchase'
  | 'consume'
  | 'open'
  | 'discard'
  | 'adjust'
  | 'undo';
export type ShoppingListItemSource = 'auto' | 'manual';
export type ShoppingListItemStatus = 'open' | 'bought' | 'dismissed';

export interface CreateHouseholdWizardResult {
  household_id: string;
  name: string;
  person_id: string;
  categories_count: number;
  locations_count: number;
}

export type InviteAcceptErrorCode =
  | 'rate_limited'
  | 'invalid_token'
  | 'revoked'
  | 'expired'
  | 'max_uses_reached';

export type InviteAcceptResult =
  | {
      ok: true;
      household_id: string;
      role: HouseholdRole;
      already_member: boolean;
    }
  | {
      ok: false;
      error: InviteAcceptErrorCode;
    };

export interface MonthlySpendingStatistics {
  month: string;
  total: number;
  purchases_count: number;
}

export interface CategorySpendingStatistics {
  category_id: string;
  category_name: string;
  total: number;
  percentage: number;
}

export interface StoreSpendingStatistics {
  store_id: string;
  store_name: string;
  total: number;
  percentage: number;
}

export interface ItemUsageStatistics {
  item_id: string;
  item_name: string;
  unit_label: string;
  total_quantity: number;
}

export interface HouseholdStatistics {
  monthly_spending: MonthlySpendingStatistics[];
  category_spending: CategorySpendingStatistics[];
  store_spending: StoreSpendingStatistics[];
  top_consumed: ItemUsageStatistics[];
  top_discarded: ItemUsageStatistics[];
  currency: string;
}

export interface Database {
  public: {
    Tables: {
      households: {
        Row: {
          id: string;
          name: string;
          currency: string;
          timezone: string;
          digest_hour: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          currency?: string;
          timezone?: string;
          digest_hour?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          name?: string;
          currency?: string;
          timezone?: string;
          digest_hour?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      household_members: {
        Row: {
          id: string;
          household_id: string;
          user_id: string;
          role: HouseholdRole;
          nickname: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          user_id: string;
          role: HouseholdRole;
          nickname?: string | null;
          joined_at?: string;
        };
        Update: {
          role?: HouseholdRole;
          nickname?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'household_members_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          last_household_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          last_household_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          last_household_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_last_household_id_fkey';
            columns: ['last_household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      category_templates: {
        Row: {
          id: string;
          parent_id: string | null;
          key: string;
          name_vi: string;
          name_en: string;
          icon: string;
          group_tag: string;
          sort_order: number;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'category_templates_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'category_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      location_templates: {
        Row: {
          id: string;
          key: string;
          name_vi: string;
          name_en: string;
          icon: string;
          sort_order: number;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      item_templates: {
        Row: {
          id: string;
          category_template_id: string;
          name_vi: string;
          name_en: string;
          unit_label: string;
          default_min: number;
          track_expiry: boolean;
          pao_days: number | null;
          group_tag: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'item_templates_category_template_id_fkey';
            columns: ['category_template_id'];
            isOneToOne: false;
            referencedRelation: 'category_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          household_id: string;
          parent_id: string | null;
          template_id: string | null;
          name: string;
          icon: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          parent_id?: string | null;
          template_id?: string | null;
          name: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          icon?: string;
          sort_order?: number;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'categories_parent_fk';
            columns: ['household_id', 'parent_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['household_id', 'id'];
          },
          {
            foreignKeyName: 'categories_template_id_fkey';
            columns: ['template_id'];
            isOneToOne: false;
            referencedRelation: 'category_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      locations: {
        Row: {
          id: string;
          household_id: string;
          template_id: string | null;
          name: string;
          icon: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          template_id?: string | null;
          name: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          name?: string;
          icon?: string;
          sort_order?: number;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'locations_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'locations_template_id_fkey';
            columns: ['template_id'];
            isOneToOne: false;
            referencedRelation: 'location_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      persons: {
        Row: {
          id: string;
          household_id: string;
          name: string;
          kind: PersonKind;
          color: string;
          linked_user_id: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          name: string;
          kind: PersonKind;
          color?: string;
          linked_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          name?: string;
          kind?: PersonKind;
          color?: string;
          linked_user_id?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'persons_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'persons_linked_member_fk';
            columns: ['household_id', 'linked_user_id'];
            isOneToOne: false;
            referencedRelation: 'household_members';
            referencedColumns: ['household_id', 'user_id'];
          },
        ];
      };
      stores: {
        Row: {
          id: string;
          household_id: string;
          name: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          name: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          name?: string;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'stores_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      items: {
        Row: {
          id: string;
          household_id: string;
          category_id: string;
          location_id: string | null;
          name: string;
          brand: string | null;
          size_value: number | null;
          size_unit: string | null;
          unit_label: string;
          quantity: number;
          min_quantity: number | null;
          restock_to: number | null;
          track_expiry: boolean;
          pao_days: number | null;
          barcode: string | null;
          image_path: string | null;
          note: string | null;
          version: number;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          category_id: string;
          location_id?: string | null;
          name: string;
          brand?: string | null;
          size_value?: number | null;
          size_unit?: string | null;
          unit_label: string;
          quantity?: number;
          min_quantity?: number | null;
          restock_to?: number | null;
          track_expiry?: boolean;
          pao_days?: number | null;
          barcode?: string | null;
          image_path?: string | null;
          note?: string | null;
          version?: number;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by: string;
        };
        Update: {
          name?: string;
          brand?: string | null;
          size_value?: number | null;
          size_unit?: string | null;
          unit_label?: string;
          category_id?: string;
          location_id?: string | null;
          min_quantity?: number | null;
          restock_to?: number | null;
          track_expiry?: boolean;
          pao_days?: number | null;
          barcode?: string | null;
          image_path?: string | null;
          note?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'items_household_category_fk';
            columns: ['household_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['household_id', 'id'];
          },
          {
            foreignKeyName: 'items_household_location_fk';
            columns: ['household_id', 'location_id'];
            isOneToOne: false;
            referencedRelation: 'locations';
            referencedColumns: ['household_id', 'id'];
          },
        ];
      };
      item_persons: {
        Row: {
          item_id: string;
          person_id: string;
          household_id: string;
        };
        Insert: {
          item_id: string;
          person_id: string;
          household_id: string;
        };
        Update: never;
        Relationships: [];
      };
      purchases: {
        Row: {
          id: string;
          household_id: string;
          store_id: string | null;
          total_paid: number | null;
          purchased_at: string;
          created_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          store_id?: string | null;
          total_paid?: number | null;
          purchased_at?: string;
          created_at?: string;
          created_by: string;
        };
        Update: {
          store_id?: string | null;
          total_paid?: number | null;
          purchased_at?: string;
        };
        Relationships: [];
      };
      shopping_list_items: {
        Row: {
          id: string;
          household_id: string;
          item_id: string | null;
          text: string | null;
          quantity: number;
          source: ShoppingListItemSource;
          status: ShoppingListItemStatus;
          added_by: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          item_id?: string | null;
          text?: string | null;
          quantity?: number;
          source: ShoppingListItemSource;
          status?: ShoppingListItemStatus;
          added_by?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          item_id?: string | null;
          text?: string | null;
          quantity?: number;
          source?: ShoppingListItemSource;
          status?: ShoppingListItemStatus;
          resolved_by?: string | null;
          resolved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'shopping_list_items_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shopping_list_items_household_item_fk';
            columns: ['household_id', 'item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['household_id', 'id'];
          },
        ];
      };
      stock_lots: {
        Row: {
          id: string;
          household_id: string;
          item_id: string;
          quantity: number;
          expiry_date: string | null;
          opened_at: string | null;
          effective_expiry: string | null;
          brand: string | null;
          size_value: number | null;
          size_unit: string | null;
          unit_price: number | null;
          store_id: string | null;
          purchase_id: string | null;
          purchased_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      stock_movements: {
        Row: {
          id: string;
          household_id: string;
          item_id: string;
          lot_id: string | null;
          type: StockMovementType;
          delta: number;
          reason: string | null;
          reverts_id: string | null;
          client_op_id: string;
          occurred_at: string;
          created_by: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      // token_hash is intentionally omitted from Row because SELECT on token_hash is revoked from clients (SEC-05).
      household_invites: {
        Row: {
          id: string;
          household_id: string;
          role: InviteRole;
          expires_at: string;
          max_uses: number | null;
          use_count: number;
          created_at: string;
          created_by: string | null;
          revoked_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'household_invites_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      // Clients have no direct privileges; managed exclusively by invite_accept RPC (ADR 0033).
      invite_attempts: {
        Row: {
          user_id: string;
          attempted_at: string;
          success: boolean;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          created_at: string;
          last_used_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          created_at?: string;
          last_used_at?: string;
        };
        Update: {
          endpoint?: string;
          p256dh?: string;
          auth?: string;
          user_agent?: string | null;
          last_used_at?: string;
        };
        Relationships: [];
      };
      notification_prefs: {
        Row: {
          user_id: string;
          household_id: string;
          expiry_soon: boolean;
          expired: boolean;
          low_stock: boolean;
          expiry_days_before: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          household_id: string;
          expiry_soon?: boolean;
          expired?: boolean;
          low_stock?: boolean;
          expiry_days_before?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          expiry_soon?: boolean;
          expired?: boolean;
          low_stock?: boolean;
          expiry_days_before?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      notification_log: {
        Row: {
          id: string;
          household_id: string;
          user_id: string;
          kind: 'expired' | 'expiry_soon' | 'low_stock';
          ref_id: string;
          sent_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          user_id: string;
          kind: 'expired' | 'expiry_soon' | 'low_stock';
          ref_id: string;
          sent_on?: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_household_wizard: {
        Args: {
          p_name: string;
          p_currency?: string;
          p_timezone?: string;
          p_group_tags?: string[];
        };
        Returns: CreateHouseholdWizardResult;
      };
      create_invite: {
        Args: {
          p_household_id: string;
          p_role: InviteRole;
          p_token_hash: string;
          p_expires_at?: string | null;
          p_max_uses?: number | null;
        };
        Returns: string;
      };
      invite_accept: {
        Args: {
          p_token_hash: string;
        };
        Returns: InviteAcceptResult;
      };
      revoke_invite: {
        Args: {
          p_invite_id: string;
        };
        Returns: undefined;
      };
      update_member_role: {
        Args: {
          p_household_id: string;
          p_target_user_id: string;
          p_new_role: InviteRole;
        };
        Returns: undefined;
      };
      remove_member: {
        Args: {
          p_household_id: string;
          p_target_user_id: string;
        };
        Returns: undefined;
      };
      get_my_households: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          household_id: string;
          name: string;
          currency: string;
          timezone: string;
          role: HouseholdRole;
          member_count: number;
          joined_at: string;
        }>;
      };
      stock_purchase: {
        Args: {
          p_household_id: string;
          p_item_id: string;
          p_quantity: number;
          p_client_op_id: string;
          p_expiry_date?: string | null;
          p_unit_price?: number | null;
          p_store_id?: string | null;
          p_purchase_id?: string | null;
          p_brand?: string | null;
          p_size_value?: number | null;
          p_size_unit?: string | null;
          p_purchased_at?: string;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      stock_consume: {
        Args: {
          p_household_id: string;
          p_item_id: string;
          p_quantity: number;
          p_client_op_id: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      stock_open: {
        Args: {
          p_household_id: string;
          p_item_id: string;
          p_client_op_id: string;
          p_lot_id?: string | null;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      stock_discard: {
        Args: {
          p_household_id: string;
          p_item_id: string;
          p_lot_id: string;
          p_quantity: number;
          p_client_op_id: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      stock_adjust: {
        Args: {
          p_household_id: string;
          p_item_id: string;
          p_new_quantity: number;
          p_client_op_id: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      stock_undo: {
        Args: {
          p_household_id: string;
          p_movement_id: string;
          p_client_op_id: string;
        };
        Returns: Database['public']['Tables']['stock_movements']['Row'];
      };
      complete_shopping_trip: {
        Args: {
          p_household_id: string;
          p_purchase_id: string;
          p_store_id?: string | null;
          p_total_paid?: number | null;
          p_purchased_at?: string;
          p_items?: Json;
        };
        Returns: Json;
      };
      get_household_snapshot: {
        Args: {
          p_household_id: string;
        };
        Returns: Json;
      };
      get_needs_attention: {
        Args: {
          p_household_id: string;
        };
        Returns: Json;
      };
      get_household_statistics: {
        Args: {
          p_household_id: string;
          p_months_back?: number;
        };
        Returns: Json;
      };
      delete_household: {
        Args: {
          p_household_id: string;
        };
        Returns: undefined;
      };
      restore_household: {
        Args: {
          p_household_id: string;
        };
        Returns: undefined;
      };
      transfer_household_ownership: {
        Args: {
          p_household_id: string;
          p_new_owner_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Household = Database['public']['Tables']['households']['Row'];
export type HouseholdMember =
  Database['public']['Tables']['household_members']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type CategoryTemplate =
  Database['public']['Tables']['category_templates']['Row'];
export type LocationTemplate =
  Database['public']['Tables']['location_templates']['Row'];
export type ItemTemplate =
  Database['public']['Tables']['item_templates']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Location = Database['public']['Tables']['locations']['Row'];
export type Person = Database['public']['Tables']['persons']['Row'];
export type Store = Database['public']['Tables']['stores']['Row'];
export type HouseholdInvite =
  Database['public']['Tables']['household_invites']['Row'];
export type MyHouseholdSummary =
  Database['public']['Functions']['get_my_households']['Returns'][number];
export type Item = Database['public']['Tables']['items']['Row'];
export type ItemPerson =
  Database['public']['Tables']['item_persons']['Row'];
export type Purchase = Database['public']['Tables']['purchases']['Row'];
export type StockLot = Database['public']['Tables']['stock_lots']['Row'];
export type StockMovement =
  Database['public']['Tables']['stock_movements']['Row'];
