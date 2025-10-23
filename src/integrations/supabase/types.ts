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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      address: {
        Row: {
          city: string
          id: number
          is_default: boolean
          label: string | null
          line1: string
          line2: string | null
          postal_code: string
          state: string | null
          user_id: number
        }
        Insert: {
          city: string
          id?: number
          is_default?: boolean
          label?: string | null
          line1: string
          line2?: string | null
          postal_code: string
          state?: string | null
          user_id: number
        }
        Update: {
          city?: string
          id?: number
          is_default?: boolean
          label?: string | null
          line1?: string
          line2?: string | null
          postal_code?: string
          state?: string | null
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "address_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
        ]
      }
      cart: {
        Row: {
          created_at: string
          id: number
          user_id: number
        }
        Insert: {
          created_at?: string
          id?: number
          user_id: number
        }
        Update: {
          created_at?: string
          id?: number
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_item: {
        Row: {
          cart_id: number
          id: number
          product_id: number
          qty: number
          unit_price: number
        }
        Insert: {
          cart_id: number
          id?: number
          product_id: number
          qty: number
          unit_price: number
        }
        Update: {
          cart_id?: number
          id?: number
          product_id?: number
          qty?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_item_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "cart"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_item_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_item_v2: {
        Row: {
          cart_id: number
          id: number
          product_id: number
          qty: number
          unit_price: number
        }
        Insert: {
          cart_id: number
          id?: number
          product_id: number
          qty: number
          unit_price: number
        }
        Update: {
          cart_id?: number
          id?: number
          product_id?: number
          qty?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_item_v2_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "cart_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_item_v2_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_v2: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_v2_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      category: {
        Row: {
          id: number
          name: string
          parent_id: number | null
        }
        Insert: {
          id?: number
          name: string
          parent_id?: number | null
        }
        Update: {
          id?: number
          name?: string
          parent_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "category_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
        ]
      }
      order: {
        Row: {
          address_id: number
          id: number
          placed_at: string
          status: string
          total_amount: number
          user_id: number
        }
        Insert: {
          address_id: number
          id?: number
          placed_at?: string
          status?: string
          total_amount: number
          user_id: number
        }
        Update: {
          address_id?: number
          id?: number
          placed_at?: string
          status?: string
          total_amount?: number
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "address"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item: {
        Row: {
          id: number
          line_total: number | null
          order_id: number
          product_id: number
          qty: number
          unit_price: number
        }
        Insert: {
          id?: number
          line_total?: number | null
          order_id: number
          product_id: number
          qty: number
          unit_price: number
        }
        Update: {
          id?: number
          line_total?: number | null
          order_id?: number
          product_id?: number
          qty?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_item_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "order"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      payment: {
        Row: {
          amount: number
          id: number
          order_id: number
          paid_at: string | null
          status: string
        }
        Insert: {
          amount: number
          id?: number
          order_id: number
          paid_at?: string | null
          status?: string
        }
        Update: {
          amount?: number
          id?: number
          order_id?: number
          paid_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "order"
            referencedColumns: ["id"]
          },
        ]
      }
      product: {
        Row: {
          created_at: string
          description: string | null
          id: number
          image_url: string | null
          price: number
          stock: number
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          price: number
          stock?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          price?: number
          stock?: number
          title?: string
        }
        Relationships: []
      }
      product_category: {
        Row: {
          category_id: number
          product_id: number
        }
        Insert: {
          category_id: number
          product_id: number
        }
        Update: {
          category_id?: number
          product_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_category_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_category_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      profile: {
        Row: {
          faculty: string | null
          full_name: string
          id: number
          university: string | null
          user_id: number
          year: number | null
        }
        Insert: {
          faculty?: string | null
          full_name: string
          id?: number
          university?: string | null
          user_id: number
          year?: number | null
        }
        Update: {
          faculty?: string | null
          full_name?: string
          id?: number
          university?: string | null
          user_id?: number
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          email: string | null
          full_name: string | null
          id: string
          role: string | null
          updated_at: string | null
        }
        Insert: {
          email?: string | null
          full_name?: string | null
          id: string
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      shipment: {
        Row: {
          carrier: string | null
          created_at: string
          id: number
          order_id: number
          status: string
          tracking_no: string | null
          updated_at: string
        }
        Insert: {
          carrier?: string | null
          created_at?: string
          id?: number
          order_id: number
          status?: string
          tracking_no?: string | null
          updated_at?: string
        }
        Update: {
          carrier?: string | null
          created_at?: string
          id?: number
          order_id?: number
          status?: string
          tracking_no?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "order"
            referencedColumns: ["id"]
          },
        ]
      }
      user: {
        Row: {
          created_at: string
          email: string
          id: number
          password_hash: string
          role: string
        }
        Insert: {
          created_at?: string
          email?: string
          id?: number
          password_hash?: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: number
          password_hash?: string
          role?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_owns_cart:
        | {
            Args: { p_cart_id: number }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.current_user_owns_cart(p_cart_id => int8), public.current_user_owns_cart(p_cart_id => int4). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
        | {
            Args: { p_cart_id: number }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.current_user_owns_cart(p_cart_id => int8), public.current_user_owns_cart(p_cart_id => int4). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
      did_you_mean: {
        Args: { max_suggestions?: number; q: string; threshold?: number }
        Returns: {
          sim: number
          suggestion: string
        }[]
      }
      get_current_user_id: { Args: never; Returns: number }
      get_my_user_id: { Args: never; Returns: number }
      get_user_bigint_id: { Args: never; Returns: number }
      is_users_cart_item: { Args: { item_id: number }; Returns: boolean }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      sign_up_user:
        | {
            Args: {
              p_email: string
              p_full_name: string
              p_password: string
              p_role?: string
            }
            Returns: {
              created_at: string
              email: string
              id: number
              password_hash: string
              role: string
            }[]
            SetofOptions: {
              from: "*"
              to: "user"
              isOneToOne: false
              isSetofReturn: true
            }
          }
        | {
            Args: { p_email: string; p_password: string; p_role?: string }
            Returns: {
              created_at: string
              email: string
              id: number
              role: string
            }[]
          }
      unaccent: { Args: { "": string }; Returns: string }
      verify_user: {
        Args: { p_email: string; p_password: string }
        Returns: {
          created_at: string
          email: string
          id: number
          password_hash: string
          role: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      user_role: "buyer" | "admin"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["buyer", "admin"],
    },
  },
} as const
