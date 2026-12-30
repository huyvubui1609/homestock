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

export interface Database {
  public: {
    Tables: {
      households: {
        Row: {
          id: string;
          name: string;
          currency: string;
          timezone: string;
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
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          name?: string;
          currency?: string;
          timezone?: string;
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
