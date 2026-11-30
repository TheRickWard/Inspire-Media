
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "dancers": {
                  Row: {
                    "created_at": string,"date_of_birth": string,"full_name": string,"id": string,"owner_id": string,"studio_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_of_birth": string,"full_name": string,"id"?: string,"owner_id": string,"studio_name"?: string
                  }
                  Update: {
                    "created_at"?: string,"date_of_birth"?: string,"full_name"?: string,"id"?: string,"owner_id"?: string,"studio_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dancers_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"entries": {
                  Row: {
                    "created_at": string,"entered_by": string | null,"event_id": string,"id": string,"is_late_entry": boolean,"item_number": string | null,"performer_name": string,"position": number,"routine_title": string,"section_id": string,"status": Database["public"]['Enums']["entry_status"],"studio_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entered_by"?: string | null,"event_id": string,"id"?: string,"is_late_entry"?: boolean,"item_number"?: string | null,"performer_name": string,"position"?: number,"routine_title"?: string,"section_id": string,"status"?: Database["public"]['Enums']["entry_status"],"studio_name"?: string
                  }
                  Update: {
                    "created_at"?: string,"entered_by"?: string | null,"event_id"?: string,"id"?: string,"is_late_entry"?: boolean,"item_number"?: string | null,"performer_name"?: string,"position"?: number,"routine_title"?: string,"section_id"?: string,"status"?: Database["public"]['Enums']["entry_status"],"studio_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entries_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entries_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entries_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"entry_critiques": {
                  Row: {
                    "adjudicator": string,"content_type": string,"entry_id": string,"event_id": string,"file_name": string,"id": string,"size_bytes": number,"storage_path": string,"uploaded_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "adjudicator"?: string,"content_type": string,"entry_id": string,"event_id": string,"file_name": string,"id"?: string,"size_bytes": number,"storage_path": string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "adjudicator"?: string,"content_type"?: string,"entry_id"?: string,"event_id"?: string,"file_name"?: string,"id"?: string,"size_bytes"?: number,"storage_path"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "entry_critiques_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entry_critiques_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entry_critiques_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"entry_dancers": {
                  Row: {
                    "dancer_id": string,"entry_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dancer_id": string,"entry_id": string
                  }
                  Update: {
                    "dancer_id"?: string,"entry_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entry_dancers_dancer_id_fkey"
      columns: ["dancer_id"]
isOneToOne: false
      referencedRelation: "dancers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entry_dancers_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "entries"
      referencedColumns: ["id"]
    }
                  ]
                },"entry_music": {
                  Row: {
                    "content_type": string,"entry_id": string,"event_id": string,"file_name": string,"size_bytes": number,"storage_path": string,"uploaded_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content_type": string,"entry_id": string,"event_id": string,"file_name": string,"size_bytes": number,"storage_path": string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "content_type"?: string,"entry_id"?: string,"event_id"?: string,"file_name"?: string,"size_bytes"?: number,"storage_path"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "entry_music_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: true
      referencedRelation: "entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entry_music_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "entry_music_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_sessions": {
                  Row: {
                    "created_at": string,"critiques_released_at": string | null,"event_id": string,"id": string,"name": string,"position": number,"session_date": string | null,"starts_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"critiques_released_at"?: string | null,"event_id": string,"id"?: string,"name": string,"position"?: number,"session_date"?: string | null,"starts_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"critiques_released_at"?: string | null,"event_id"?: string,"id"?: string,"name"?: string,"position"?: number,"session_date"?: string | null,"starts_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_sessions_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "age_as_at": string | null,"contact_email": string,"contact_phone": string,"created_at": string,"critiques_released_at": string | null,"description": string,"ends_on": string,"entries_close_on": string | null,"entries_open_on": string | null,"entries_override": string,"id": string,"music_due_on": string | null,"name": string,"organisation_id": string,"schedule_public": boolean,"starts_on": string,"status": Database["public"]['Enums']["event_status"],"venue_address": string,"venue_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_as_at"?: string | null,"contact_email"?: string,"contact_phone"?: string,"created_at"?: string,"critiques_released_at"?: string | null,"description"?: string,"ends_on": string,"entries_close_on"?: string | null,"entries_open_on"?: string | null,"entries_override"?: string,"id"?: string,"music_due_on"?: string | null,"name": string,"organisation_id": string,"schedule_public"?: boolean,"starts_on": string,"status"?: Database["public"]['Enums']["event_status"],"venue_address"?: string,"venue_name"?: string
                  }
                  Update: {
                    "age_as_at"?: string | null,"contact_email"?: string,"contact_phone"?: string,"created_at"?: string,"critiques_released_at"?: string | null,"description"?: string,"ends_on"?: string,"entries_close_on"?: string | null,"entries_open_on"?: string | null,"entries_override"?: string,"id"?: string,"music_due_on"?: string | null,"name"?: string,"organisation_id"?: string,"schedule_public"?: boolean,"starts_on"?: string,"status"?: Database["public"]['Enums']["event_status"],"venue_address"?: string,"venue_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "created_at": string,"dancer_count": number | null,"dancer_ids": (string)[],"entry_id": string | null,"fee_cents": number,"id": string,"order_id": string,"section_id": string,"studio_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dancer_count"?: number | null,"dancer_ids"?: (string)[],"entry_id"?: string | null,"fee_cents": number,"id"?: string,"order_id": string,"section_id": string,"studio_name"?: string
                  }
                  Update: {
                    "created_at"?: string,"dancer_count"?: number | null,"dancer_ids"?: (string)[],"entry_id"?: string | null,"fee_cents"?: number,"id"?: string,"order_id"?: string,"section_id"?: string,"studio_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "checkout_amount_cents": number | null,"checkout_group": string | null,"checkout_group_cents": number | null,"checkout_provider": string | null,"checkout_reference": string | null,"created_at": string,"event_id": string,"id": string,"paid_amount_cents": number | null,"paid_at": string | null,"payment_provider": string | null,"payment_reference": string | null,"provider_receipt_url": string | null,"receipt_number": string | null,"status": Database["public"]['Enums']["order_status"],"total_cents": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checkout_amount_cents"?: number | null,"checkout_group"?: string | null,"checkout_group_cents"?: number | null,"checkout_provider"?: string | null,"checkout_reference"?: string | null,"created_at"?: string,"event_id": string,"id"?: string,"paid_amount_cents"?: number | null,"paid_at"?: string | null,"payment_provider"?: string | null,"payment_reference"?: string | null,"provider_receipt_url"?: string | null,"receipt_number"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"total_cents"?: number,"user_id": string
                  }
                  Update: {
                    "checkout_amount_cents"?: number | null,"checkout_group"?: string | null,"checkout_group_cents"?: number | null,"checkout_provider"?: string | null,"checkout_reference"?: string | null,"created_at"?: string,"event_id"?: string,"id"?: string,"paid_amount_cents"?: number | null,"paid_at"?: string | null,"payment_provider"?: string | null,"payment_reference"?: string | null,"provider_receipt_url"?: string | null,"receipt_number"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"total_cents"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organisation_members": {
                  Row: {
                    "created_at": string,"organisation_id": string,"role": Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organisation_id": string,"role"?: Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"organisation_id"?: string,"role"?: Database["public"]['Enums']["org_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organisation_members_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organisation_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organisations": {
                  Row: {
                    "contact_email": string | null,"created_at": string,"id": string,"logo_path": string | null,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"created_at"?: string,"id"?: string,"logo_path"?: string | null,"name": string
                  }
                  Update: {
                    "contact_email"?: string | null,"created_at"?: string,"id"?: string,"logo_path"?: string | null,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"is_platform_admin": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"is_platform_admin"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_platform_admin"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"refunds": {
                  Row: {
                    "amount_cents": number,"created_at": string,"created_by": string | null,"error": string | null,"event_id": string,"finished_at": string | null,"id": string,"method": string,"order_id": string,"order_item_ids": (string)[],"provider_refund_id": string | null,"reason": string,"scratch_entries": boolean,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"created_by"?: string | null,"error"?: string | null,"event_id": string,"finished_at"?: string | null,"id"?: string,"method": string,"order_id": string,"order_item_ids"?: (string)[],"provider_refund_id"?: string | null,"reason"?: string,"scratch_entries"?: boolean,"status"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"created_by"?: string | null,"error"?: string | null,"event_id"?: string,"finished_at"?: string | null,"id"?: string,"method"?: string,"order_id"?: string,"order_item_ids"?: (string)[],"provider_refund_id"?: string | null,"reason"?: string,"scratch_entries"?: boolean,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sections": {
                  Row: {
                    "age_group": string,"code": string | null,"created_at": string,"entry_fee_cents": number,"event_id": string,"genre": string,"id": string,"max_age": number | null,"max_dancers": number | null,"min_age": number | null,"min_dancers": number,"name": string,"position": number,"session_id": string | null,"sponsor_logo_path": string | null,"sponsor_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_group"?: string,"code"?: string | null,"created_at"?: string,"entry_fee_cents"?: number,"event_id": string,"genre"?: string,"id"?: string,"max_age"?: number | null,"max_dancers"?: number | null,"min_age"?: number | null,"min_dancers"?: number,"name": string,"position"?: number,"session_id"?: string | null,"sponsor_logo_path"?: string | null,"sponsor_name"?: string
                  }
                  Update: {
                    "age_group"?: string,"code"?: string | null,"created_at"?: string,"entry_fee_cents"?: number,"event_id"?: string,"genre"?: string,"id"?: string,"max_age"?: number | null,"max_dancers"?: number | null,"min_age"?: number | null,"min_dancers"?: number,"name"?: string,"position"?: number,"session_id"?: string | null,"sponsor_logo_path"?: string | null,"sponsor_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sections_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sections_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "event_sessions"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_late_entry":
{ Args: { "p_item_number": string,"p_performer_name": string,"p_routine_title": string,"p_studio_name": string,"sec": string }; Returns: string
                           },
"add_organisation_member":
{ Args: { "member_email": string,"member_role": Database["public"]['Enums']["org_role"],"org": string }; Returns: undefined
                           },
"add_to_cart":
{ Args: { "p_dancer_count"?: number,"p_dancer_ids": (string)[],"p_studio_name": string,"sec": string }; Returns: string
                           },
"age_on":
{ Args: { "dob": string,"on_date": string }; Returns: number
                           },
"can_manage_event":
{ Args: { "ev": string }; Returns: boolean
                           },
"can_refund_event":
{ Args: { "ev": string }; Returns: boolean
                           },
"complete_checkout_group":
{ Args: { "p_group": string,"p_paid_cents": number,"p_provider": string,"p_receipt_url": string,"p_reference": string }; Returns: (string)[]
                           },
"complete_order":
{ Args: { "p_order": string,"p_paid_cents": number,"p_provider": string,"p_receipt_url": string,"p_reference": string }; Returns: string
                           },
"critique_released":
{ Args: { "entry": string }; Returns: boolean
                           },
"dancer_entered_in_my_event":
{ Args: { "dancer": string }; Returns: boolean
                           },
"delete_dancer":
{ Args: { "dancer": string }; Returns: undefined
                           },
"entries_are_open":
{ Args: { "ev": string }; Returns: boolean
                           },
"event_logo_path":
{ Args: { "ev": string }; Returns: string
                           },
"finish_refund":
{ Args: { "p_error": string,"p_ok": boolean,"p_provider_refund_id": string,"p_refund": string }; Returns: undefined
                           },
"import_program":
{ Args: { "ev": string,"rows": Json }; Returns: number
                           },
"is_event_published":
{ Args: { "ev": string }; Returns: boolean
                           },
"is_org_member":
{ Args: { "org": string }; Returns: boolean
                           },
"is_org_owner":
{ Args: { "org": string }; Returns: boolean
                           },
"is_platform_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"move_entry":
{ Args: { "direction": string,"entry": string }; Returns: undefined
                           },
"music_upload_check":
{ Args: { "entry": string }; Returns: string
                           },
"number_entries":
{ Args: { "ev": string,"p_mode": string }; Returns: number
                           },
"owns_dancer":
{ Args: { "dancer": string }; Returns: boolean
                           },
"owns_entry":
{ Args: { "entry": string }; Returns: boolean
                           },
"record_checkout":
{ Args: { "p_amount_cents": number,"p_order": string,"p_provider": string,"p_reference": string }; Returns: undefined
                           },
"record_checkout_group":
{ Args: { "p_amount_cents": number,"p_orders": (string)[],"p_provider": string,"p_reference": string }; Returns: undefined
                           },
"remove_from_cart":
{ Args: { "item": string }; Returns: undefined
                           },
"start_refund":
{ Args: { "p_amount_cents": number,"p_item_ids": (string)[],"p_method": string,"p_order": string,"p_reason": string,"p_scratch": boolean,"p_user": string }; Returns: string
                           }
          }
          Enums: {
            "entry_status": "entered"|"scratched","event_status": "draft"|"published","order_status": "open"|"paid"|"cancelled","org_role": "owner"|"staff"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "entry_status": ["entered", "scratched"],"event_status": ["draft", "published"],"order_status": ["open", "paid", "cancelled"],"org_role": ["owner", "staff"]
          }
        }
} as const
