// Archivo generado con npm run db:types. No lo edites a mano.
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      assessments: {
        Row: {
          assessed_at: string
          case_id: string
          compensation: string
          created_at: string
          decision: string
          decision_action: string
          decision_reason: string
          decision_score: number
          function_status: string
          id: string
          irritability: string
          pain: number
          red_flags: boolean
          response_24h: number | null
          rom: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          assessed_at?: string
          case_id: string
          compensation: string
          created_at?: string
          decision: string
          decision_action: string
          decision_reason: string
          decision_score: number
          function_status: string
          id?: string
          irritability: string
          pain: number
          red_flags?: boolean
          response_24h?: number | null
          rom: string
          trainer_id?: string
        }
        Update: {
          assessed_at?: string
          case_id?: string
          compensation?: string
          created_at?: string
          decision?: string
          decision_action?: string
          decision_reason?: string
          decision_score?: number
          function_status?: string
          id?: string
          irritability?: string
          pain?: number
          red_flags?: boolean
          response_24h?: number | null
          rom?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_case_id_trainer_id_fkey"
            columns: ["case_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      case_events: {
        Row: {
          case_id: string
          happened_at: string
          id: string
          kind: string
          summary: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          happened_at?: string
          id?: string
          kind: string
          summary: string
          trainer_id?: string
        }
        Update: {
          case_id?: string
          happened_at?: string
          id?: string
          kind?: string
          summary?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_events_case_id_trainer_id_fkey"
            columns: ["case_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      cases: {
        Row: {
          client_id: string
          closed_at: string | null
          created_at: string
          id: string
          limitation: string
          notes: string
          opened_at: string
          provoker: string
          region: string
          side: string
          status: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          closed_at?: string | null
          created_at?: string
          id?: string
          limitation?: string
          notes?: string
          opened_at?: string
          provoker?: string
          region: string
          side?: string
          status?: string
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          closed_at?: string | null
          created_at?: string
          id?: string
          limitation?: string
          notes?: string
          opened_at?: string
          provoker?: string
          region?: string
          side?: string
          status?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cases_client_id_trainer_id_fkey"
            columns: ["client_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      clients: {
        Row: {
          archived_at: string | null
          birth_date: string | null
          consent_at: string | null
          created_at: string
          dni: string | null
          full_name: string
          goal: string
          id: string
          notes: string
          phase: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          birth_date?: string | null
          consent_at?: string | null
          created_at?: string
          dni?: string | null
          full_name: string
          goal?: string
          id?: string
          notes?: string
          phase?: string
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          birth_date?: string | null
          consent_at?: string | null
          created_at?: string
          dni?: string | null
          full_name?: string
          goal?: string
          id?: string
          notes?: string
          phase?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string
          created_at: string
          id: string
          image_path: string | null
          image_url: string | null
          legacy_code: string | null
          level: string
          muscles: string
          name: string
          pattern: string
          range_note: string
          region: string
          restrictions: string
          stability: string
          trainer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          image_path?: string | null
          image_url?: string | null
          legacy_code?: string | null
          level?: string
          muscles?: string
          name: string
          pattern?: string
          range_note?: string
          region: string
          restrictions?: string
          stability?: string
          trainer_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_path?: string | null
          image_url?: string | null
          legacy_code?: string | null
          level?: string
          muscles?: string
          name?: string
          pattern?: string
          range_note?: string
          region?: string
          restrictions?: string
          stability?: string
          trainer_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      followups: {
        Row: {
          case_id: string
          created_at: string
          function_status: string
          id: string
          notes: string
          pain: number
          recorded_at: string
          recovery: string
          session_id: string | null
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          function_status?: string
          id?: string
          notes?: string
          pain: number
          recorded_at?: string
          recovery?: string
          session_id?: string | null
          trainer_id?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          function_status?: string
          id?: string
          notes?: string
          pain?: number
          recorded_at?: string
          recovery?: string
          session_id?: string | null
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "followups_case_id_trainer_id_fkey"
            columns: ["case_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "trainer_id"]
          },
          {
            foreignKeyName: "followups_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      load_log: {
        Row: {
          client_id: string
          created_at: string
          exercise_id: string
          id: string
          logged_on: string
          note: string
          reps: number
          sets: number
          trainer_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          exercise_id: string
          id?: string
          logged_on?: string
          note?: string
          reps: number
          sets: number
          trainer_id?: string
          weight_kg: number
        }
        Update: {
          client_id?: string
          created_at?: string
          exercise_id?: string
          id?: string
          logged_on?: string
          note?: string
          reps?: number
          sets?: number
          trainer_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "load_log_client_id_trainer_id_fkey"
            columns: ["client_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "trainer_id"]
          },
          {
            foreignKeyName: "load_log_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      protocol_items: {
        Row: {
          exercise_id: string
          id: string
          load_kg: number | null
          position: number
          protocol_id: string
          reps: string
          rest_seconds: number | null
          rir: number | null
          rom: string
          rpe: number | null
          sets: number | null
          tempo: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          load_kg?: number | null
          position?: number
          protocol_id: string
          reps?: string
          rest_seconds?: number | null
          rir?: number | null
          rom?: string
          rpe?: number | null
          sets?: number | null
          tempo?: string
          trainer_id?: string
        }
        Update: {
          exercise_id?: string
          id?: string
          load_kg?: number | null
          position?: number
          protocol_id?: string
          reps?: string
          rest_seconds?: number | null
          rir?: number | null
          rom?: string
          rpe?: number | null
          sets?: number | null
          tempo?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocol_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_items_protocol_id_trainer_id_fkey"
            columns: ["protocol_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      protocols: {
        Row: {
          applied_at: string | null
          case_id: string
          created_at: string
          id: string
          is_active: boolean
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          case_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          applied_at?: string | null
          case_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocols_case_id_trainer_id_fkey"
            columns: ["case_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      session_items: {
        Row: {
          exercise_id: string
          id: string
          load_kg: number | null
          notes: string
          pain: number | null
          reps: string
          rir: number | null
          rpe: number | null
          session_id: string
          sets: number | null
          technique: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          load_kg?: number | null
          notes?: string
          pain?: number | null
          reps?: string
          rir?: number | null
          rpe?: number | null
          session_id: string
          sets?: number | null
          technique?: string
          trainer_id?: string
        }
        Update: {
          exercise_id?: string
          id?: string
          load_kg?: number | null
          notes?: string
          pain?: number | null
          reps?: string
          rir?: number | null
          rpe?: number | null
          session_id?: string
          sets?: number | null
          technique?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_items_session_id_trainer_id_fkey"
            columns: ["session_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id", "trainer_id"]
          },
        ]
      }
      sessions: {
        Row: {
          case_id: string
          created_at: string
          id: string
          notes: string
          performed_at: string
          protocol_id: string | null
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          notes?: string
          performed_at?: string
          protocol_id?: string | null
          trainer_id?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          notes?: string
          performed_at?: string
          protocol_id?: string | null
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_case_id_trainer_id_fkey"
            columns: ["case_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "trainer_id"]
          },
          {
            foreignKeyName: "sessions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
