export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Enums: { profile_role: "manager" | "employee" };
    Tables: {
      profiles: {
        Row: { id:string; full_name:string; role:"manager"|"employee"; department:string|null; job_title:string|null; site:string|null; avatar_path:string|null; mobile:string|null; created_at:string };
        Insert: { id:string; full_name:string; role:"manager"|"employee"; department?:string|null; job_title?:string|null; site?:string|null; avatar_path?:string|null; mobile?:string|null };
        Update: { full_name?:string; avatar_path?:string|null; mobile?:string|null };
        Relationships: [];
      };
      team_members: {
        Row: { manager_id:string; employee_id:string; created_at:string; removed_at:string|null };
        Insert: { manager_id:string; employee_id:string };
        Update: never;
        Relationships: [
          { foreignKeyName:"team_members_manager_id_fkey"; columns:["manager_id"]; isOneToOne:false; referencedRelation:"profiles"; referencedColumns:["id"] },
          { foreignKeyName:"team_members_employee_id_fkey"; columns:["employee_id"]; isOneToOne:true; referencedRelation:"profiles"; referencedColumns:["id"] },
        ];
      };
      performance_reviews: {
        Row: { id:string; employee_id:string; manager_id:string; review_month:string; output_quality:number; attendance:number; teamwork:number; comment:string; overall_score:number; revision:number; created_at:string; updated_at:string };
        Insert: { id?:string; employee_id:string; manager_id:string; review_month:string; output_quality:number; attendance:number; teamwork:number; comment:string };
        Update: { output_quality?:number; attendance?:number; teamwork?:number; comment?:string };
        Relationships: [
          { foreignKeyName:"performance_reviews_employee_id_fkey"; columns:["employee_id"]; isOneToOne:false; referencedRelation:"profiles"; referencedColumns:["id"] },
          { foreignKeyName:"performance_reviews_manager_id_fkey"; columns:["manager_id"]; isOneToOne:false; referencedRelation:"profiles"; referencedColumns:["id"] },
          { foreignKeyName:"performance_reviews_manager_id_employee_id_fkey"; columns:["manager_id","employee_id"]; isOneToOne:false; referencedRelation:"team_members"; referencedColumns:["manager_id","employee_id"] },
        ];
      };
      ai_insights: {
        Row: { review_id:string; review_revision:number; strengths:Json; improvement_areas:Json; action_plan:Json; model:string; generated_at:string; approved_at:string|null };
        Insert: { review_id:string; review_revision:number; strengths?:Json; improvement_areas?:Json; action_plan?:Json; model:string };
        Update: { review_revision?:number; strengths?:Json; improvement_areas?:Json; action_plan?:Json; model?:string; approved_at?:string|null };
        Relationships: [{ foreignKeyName:"ai_insights_review_id_fkey"; columns:["review_id"]; isOneToOne:true; referencedRelation:"performance_reviews"; referencedColumns:["id"] }];
      };
    };
    Views: Record<string, never>;
    Functions: {
      consume_ai_feedback_quota: { Args: Record<string, never>; Returns:boolean };
      consume_ai_quota: { Args: Record<string, never>; Returns:boolean };
      consume_invite_quota: { Args: Record<string, never>; Returns:boolean };
      demo_account_ids: { Args: Record<string, never>; Returns:string[] };
      set_team_members_removed: { Args: { p_employee_ids:string[]; p_removed:boolean }; Returns:string[] };
      delete_removed_team_members: { Args: { p_employee_ids:string[] }; Returns:string[] };
    };
    CompositeTypes: Record<string, never>;
  };
};
