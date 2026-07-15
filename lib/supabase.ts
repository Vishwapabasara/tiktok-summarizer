import { createClient } from "@supabase/supabase-js";
import type { Summary } from "./summarize";

export type SummaryRow = {
  video_id: string;
  url: string;
  summary: Summary;
  comment_count: number;
  total_count: number;
  replies_count: number;
  created_at: string;
};

type Database = {
  public: {
    Tables: {
      summaries: {
        Row: SummaryRow;
        Insert: SummaryRow;
        Update: Partial<SummaryRow>;
        Relationships: [];
      };
    };
    Views: {};
    Functions: {};
  };
};

let client: ReturnType<typeof createClient<Database>> | null = null;

/** Server-only admin client (service role key). Never import this from a client component. */
export function getSupabaseAdmin() {
  if (client) return client;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Supabase environment variables are not set (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_KEY)");
  }

  client = createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
