import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
function normalize(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  const phone = digits.startsWith("20") ? "+" + digits : digits.startsWith("0") ? "+20" + digits.slice(1) : digits ? "+20" + digits : "";
  return /^\+[1-9][0-9]{7,14}$/.test(phone) ? phone : "";
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const allowed = [anonKey, ...Object.values(JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}"))].filter((v) => typeof v === "string");
    if (!url || !serviceKey || !anonKey) return json({ error: "Server configuration is incomplete." }, 500);
    if (!allowed.includes(req.headers.get("apikey") ?? "")) return json({ error: "Unauthorized." }, 401);
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in required." }, 401);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(authorization.slice(7));
    if (authError || !authData.user) return json({ error: "Session expired. Sign in again." }, 401);
    const body = await req.json();
    const rawPhones = Array.isArray(body?.phones) ? body.phones.slice(0, 100) : [];
    const phones = [...new Set(rawPhones.map((value: unknown) => normalize(String(value))).filter(Boolean))];
    if (!phones.length) return json({ matches: [] });
    const { data: directory, error: directoryError } = await admin.from("profile_phone_directory")
      .select("user_id,phone_e164").in("phone_e164", phones).eq("phone_search_enabled", true);
    if (directoryError) return json({ error: "Could not search contacts right now." }, 500);
    const userIds = [...new Set((directory || []).map((row) => row.user_id).filter((id) => id !== authData.user.id))];
    if (!userIds.length) return json({ matches: [] });
    const { data: profiles, error: profileError } = await admin.from("profiles")
      .select("id,full_name,username,avatar_path,is_verified").in("id", userIds);
    if (profileError) return json({ error: "Could not load matching profiles." }, 500);
    const phoneByUser = new Map((directory || []).map((row) => [row.user_id, row.phone_e164]));
    return json({ matches: (profiles || []).map((profile) => ({ ...profile, phone: phoneByUser.get(profile.id) })) });
  } catch {
    return json({ error: "Contact sync failed. Try again." }, 500);
  }
});