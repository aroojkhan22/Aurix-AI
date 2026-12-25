import { createClient } from "@supabase/supabase-js";
export async function identity(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const header = req.headers.get("authorization");
  if (!url || !key || !header?.startsWith("Bearer ")) return null;
  const db = createClient(url, key, {
    global: { headers: { Authorization: header } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error,
  } = await db.auth.getUser(header.slice(7));
  if (error || !user) return null;
  const name = user.user_metadata?.aurix_display_name;
  return { db, id: user.id, email:user.email, displayName:typeof name==="string"?name.trim().slice(0,48):"" };
}
