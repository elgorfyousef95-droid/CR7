import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  const normalized = digits.startsWith("20") ? "+" + digits : digits.startsWith("0") ? "+20" + digits.slice(1) : digits ? "+20" + digits : "";
  return /^\+[1-9][0-9]{7,14}$/.test(normalized) ? normalized : "";
}
function base64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}
async function deriveRecoveryHash(code: string, salt: Uint8Array, userId: string) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(userId + ":" + code.normalize("NFKC").trim()), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 160000, hash: "SHA-256" }, material, 256);
  return base64(new Uint8Array(bits));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "طريقة الطلب غير مدعومة." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const publishableSet = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    const allowedKeys = [anonKey, ...Object.values(publishableSet)].filter((value) => typeof value === "string");
    if (!url || !serviceKey || !anonKey) return json({ error: "إعدادات الحساب غير مكتملة على الخادم." }, 500);
    if (!allowedKeys.includes(req.headers.get("apikey") ?? "")) return json({ error: "طلب غير مصرح به." }, 401);

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json();
    const action = String(body.action ?? "");
    const phone = normalizePhone(String(body.phone ?? body.identifier ?? ""));
    const password = String(body.password ?? "");

    if (!phone) return json({ error: "رقم الهاتف غير صحيح. اكتب الرقم المصري مثل 01012345678." }, 400);

    if (action === "signup") {
      const fullName = String(body.full_name ?? "").trim().slice(0, 80);
      const username = String(body.username ?? "").trim().toLowerCase();
      const recoveryCode = String(body.recovery_code ?? "").normalize("NFKC").trim();
      if (fullName.length < 2) return json({ error: "اكتب اسمًا صحيحًا." }, 400);
      if (!/^[a-z0-9_]{3,24}$/.test(username)) return json({ error: "اسم المستخدم من 3 إلى 24 حرفًا إنجليزيًا أو رقمًا أو _." }, 400);
      if (password.length < 8 || password.length > 72) return json({ error: "كلمة المرور يجب أن تكون من 8 إلى 72 حرفًا." }, 400);
      if (recoveryCode.length < 8 || recoveryCode.length > 128) return json({ error: "رمز الاسترداد يجب أن يكون من 8 أحرف على الأقل." }, 400);

      const { data: existingPhone, error: phoneCheckError } = await admin.from("profile_phone_directory").select("user_id").eq("phone_e164", phone).maybeSingle();
      if (phoneCheckError) return json({ error: "تعذر التحقق من رقم الهاتف حاليًا." }, 500);
      if (existingPhone) return json({ error: "رقم الهاتف مسجل بالفعل." }, 409);
      const { data: existingName, error: nameCheckError } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
      if (nameCheckError) return json({ error: "تعذر التحقق من اسم المستخدم حاليًا." }, 500);
      if (existingName) return json({ error: "اسم المستخدم مستخدم بالفعل." }, 409);

      const internalEmail = username + "@login.hanoon.invalid";
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: internalEmail, password, email_confirm: true,
        user_metadata: { full_name: fullName, username },
      });
      if (createError || !created.user) return json({ error: "تعذر إنشاء الحساب. راجع البيانات وحاول مرة أخرى." }, 400);

      const userId = created.user.id;
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const recoveryHash = await deriveRecoveryHash(recoveryCode, salt, userId);
      const { error: profileError } = await admin.from("profiles").update({ full_name: fullName, nickname: fullName, username }).eq("id", userId);
      if (profileError) {
        await admin.auth.admin.deleteUser(userId);
        return json({ error: "تعذر حفظ بيانات الملف الشخصي." }, 500);
      }
      const { error: phoneInsertError } = await admin.from("profile_phone_directory").insert({ user_id: userId, phone_e164: phone, phone_search_enabled: true });
      if (phoneInsertError) {
        await admin.auth.admin.deleteUser(userId);
        return json({ error: phoneInsertError.code === "23505" ? "رقم الهاتف مسجل بالفعل." : "تعذر حفظ رقم الهاتف." }, 409);
      }
      const { error: recoveryInsertError } = await admin.from("lelo_recovery_credentials").insert({ user_id: userId, recovery_hash: base64(salt) + ":" + recoveryHash });
      if (recoveryInsertError) {
        await admin.from("profile_phone_directory").delete().eq("user_id", userId);
        await admin.auth.admin.deleteUser(userId);
        return json({ error: "تعذر إعداد حماية استرداد الحساب." }, 500);
      }
      const { data: signedIn, error: signInError } = await authClient.auth.signInWithPassword({ email: internalEmail, password });
      if (signInError || !signedIn.session) return json({ error: "تم إنشاء الحساب، لكن تعذر فتح الجلسة تلقائيًا. سجّل الدخول برقمك." }, 200);
      return json({ session: signedIn.session, user: { id: userId, username, full_name: fullName } });
    }

    if (action === "signin") {
      if (password.length < 8 || password.length > 72) return json({ error: "كلمة المرور غير صحيحة." }, 400);
      const { data: phoneRow, error: lookupError } = await admin.from("profile_phone_directory").select("user_id").eq("phone_e164", phone).maybeSingle();
      if (lookupError) return json({ error: "تعذر التحقق من رقم الهاتف حاليًا." }, 500);
      if (!phoneRow) return json({ error: "لا يوجد حساب مرتبط بهذا الرقم." }, 404);
      const { data: userData, error: userError } = await admin.auth.admin.getUserById(phoneRow.user_id);
      if (userError || !userData.user?.email) return json({ error: "تعذر التحقق من الحساب حاليًا." }, 500);
      const { data: signedIn, error: signInError } = await authClient.auth.signInWithPassword({ email: userData.user.email, password });
      if (signInError || !signedIn.session) return json({ error: "رقم الهاتف أو كلمة المرور غير صحيحة." }, 401);
      const { data: profile } = await admin.from("profiles").select("id,full_name,username,avatar_path").eq("id", phoneRow.user_id).maybeSingle();
      return json({ session: signedIn.session, user: { ...profile, id: phoneRow.user_id } });
    }

    if (action === "recover") {
      const code = String(body.recovery_code ?? "").normalize("NFKC").trim();
      const newPassword = String(body.new_password ?? "");
      if (code.length < 8 || newPassword.length < 8 || newPassword.length > 72) return json({ error: "تحقق من رمز الاسترداد وكلمة المرور الجديدة." }, 400);
      const { data: phoneRow } = await admin.from("profile_phone_directory").select("user_id").eq("phone_e164", phone).maybeSingle();
      if (!phoneRow) return json({ error: "تعذر التحقق من بيانات الاسترداد." }, 400);
      const { data: credential } = await admin.from("lelo_recovery_credentials").select("recovery_hash,failed_attempts,locked_until").eq("user_id", phoneRow.user_id).maybeSingle();
      if (!credential) return json({ error: "لا يوجد رمز استرداد مضبوط لهذا الحساب. تواصل مع الدعم." }, 400);
      if (credential.locked_until && new Date(credential.locked_until).getTime() > Date.now()) return json({ error: "تم إيقاف محاولات الاسترداد مؤقتًا. حاول لاحقًا." }, 429);
      const [saltText, storedHash] = String(credential.recovery_hash).split(":");
      const actualHash = await deriveRecoveryHash(code, fromBase64(saltText), phoneRow.user_id);
      if (!safeEqual(actualHash, storedHash)) {
        const attempts = Number(credential.failed_attempts || 0) + 1;
        await admin.from("lelo_recovery_credentials").update({
          failed_attempts: Math.min(attempts, 5),
          locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        }).eq("user_id", phoneRow.user_id);
        return json({ error: "رقم الهاتف أو رمز الاسترداد غير صحيح." }, 401);
      }
      const { error: updateError } = await admin.auth.admin.updateUserById(phoneRow.user_id, { password: newPassword });
      if (updateError) return json({ error: "تعذر تحديث كلمة المرور. حاول مرة أخرى." }, 500);
      await admin.from("lelo_recovery_credentials").update({ failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString() }).eq("user_id", phoneRow.user_id);
      return json({ ok: true });
    }

    return json({ error: "عملية غير معروفة." }, 400);
  } catch (error) {
    console.error("lelo-auth:", error);
    return json({ error: "حدث خطأ داخلي. حاول مرة أخرى." }, 500);
  }
});