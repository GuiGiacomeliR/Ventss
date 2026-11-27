export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      companion_messages: {
        Row: {
          companion_id: string
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          companion_id: string
          content: string
          created_at?: string
          id?: string
          role: string
          user_id?: string
        }
        Update: {
          companion_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_messages_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companions: {
        Row: {
          age: number | null
          appearance: string
          attention: number
          bundle_id: string | null
          cared_at: string
          checkout_session_id: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          energy: number
          extras: Json
          extras_paid_at: string | null
          extras_session_id: string | null
          fullness: number
          fun: number
          gender: string | null
          id: string
          image_path: string | null
          interests: string
          kind: string
          name: string
          paid_at: string | null
          payment_env: string | null
          payment_method: string | null
          personality: string
          pix_payer: string | null
          pix_requested_at: string | null
          price_cents: number
          skip_sessions: string[]
          species: string | null
          status: string
          user_id: string
          xp: number
        }
        Insert: {
          age?: number | null
          appearance?: string
          attention?: number
          bundle_id?: string | null
          cared_at?: string
          checkout_session_id?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          energy?: number
          extras?: Json
          extras_paid_at?: string | null
          extras_session_id?: string | null
          fullness?: number
          fun?: number
          gender?: string | null
          id?: string
          image_path?: string | null
          interests?: string
          kind: string
          name: string
          paid_at?: string | null
          payment_env?: string | null
          payment_method?: string | null
          personality?: string
          pix_payer?: string | null
          pix_requested_at?: string | null
          price_cents?: number
          skip_sessions?: string[]
          species?: string | null
          status?: string
          user_id?: string
          xp?: number
        }
        Update: {
          age?: number | null
          appearance?: string
          attention?: number
          bundle_id?: string | null
          cared_at?: string
          checkout_session_id?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          energy?: number
          extras?: Json
          extras_paid_at?: string | null
          extras_session_id?: string | null
          fullness?: number
          fun?: number
          gender?: string | null
          id?: string
          image_path?: string | null
          interests?: string
          kind?: string
          name?: string
          paid_at?: string | null
          payment_env?: string | null
          payment_method?: string | null
          personality?: string
          pix_payer?: string | null
          pix_requested_at?: string | null
          price_cents?: number
          skip_sessions?: string[]
          species?: string | null
          status?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      conversations: {
        Row: {
          archived_at: string | null
          created_at: string
          deleted_at: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gallery_custom: {
        Row: {
          checkout_session_id: string | null
          created_at: string
          paid_at: string | null
          paid_until: string | null
          payment_env: string | null
          price_cents: number
          status: string
          themes: string[]
          user_id: string
        }
        Insert: {
          checkout_session_id?: string | null
          created_at?: string
          paid_at?: string | null
          paid_until?: string | null
          payment_env?: string | null
          price_cents?: number
          status?: string
          themes?: string[]
          user_id: string
        }
        Update: {
          checkout_session_id?: string | null
          created_at?: string
          paid_at?: string | null
          paid_until?: string | null
          payment_env?: string | null
          price_cents?: number
          status?: string
          themes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          created_at: string
          id: string
          path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          user_id?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      mp_orders: {
        Row: {
          amount: number
          companion_id: string | null
          created_at: string
          currency: string
          id: string
          mp_payment_id: string | null
          paid_at: string | null
          purchase: string
          status: string
          user_id: string
        }
        Insert: {
          amount: number
          companion_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          mp_payment_id?: string | null
          paid_at?: string | null
          purchase: string
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          companion_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          mp_payment_id?: string | null
          paid_at?: string | null
          purchase?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          about: string | null
          avatar_url: string | null
          birth_date: string | null
          country: string | null
          created_at: string
          custom_colors: Json | null
          display_name: string | null
          gender: string | null
          id: string
          language: string
          mode: string
          onboarded: boolean
          settings: Json | null
          theme: string
          updated_at: string
        }
        Insert: {
          about?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          country?: string | null
          created_at?: string
          custom_colors?: Json | null
          display_name?: string | null
          gender?: string | null
          id: string
          language?: string
          mode?: string
          onboarded?: boolean
          settings?: Json | null
          theme?: string
          updated_at?: string
        }
        Update: {
          about?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          country?: string | null
          created_at?: string
          custom_colors?: Json | null
          display_name?: string | null
          gender?: string | null
          id?: string
          language?: string
          mode?: string
          onboarded?: boolean
          settings?: Json | null
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      gallery_active: { Args: { _uid: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_unlimited: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
