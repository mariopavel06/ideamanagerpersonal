import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

export function getOwnerUserId(): string {
  const userId = process.env.MCP_OWNER_USER_ID;
  if (!userId) {
    throw new Error("MCP_OWNER_USER_ID is not configured");
  }
  return userId;
}