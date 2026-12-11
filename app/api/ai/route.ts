import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!authHeader.startsWith("Bearer ") || !supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: "يجب تسجيل الدخول لاستخدام LELO AI." }, { status: 401 });
  }
  const authClient = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "انتهت جلسة الدخول. سجّل الدخول مرة أخرى." }, { status: 401 });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    return NextResponse.json(
      { error: "خدمة LELO AI تحتاج إعداد اتصال الذكاء الاصطناعي على الخادم أولًا." },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const prompt = String(body?.prompt || "").trim().slice(0, 6000);
    if (!prompt) return NextResponse.json({ error: "اكتب سؤالك أولًا." }, { status: 400 });

    const upstream = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/meta/llama-3.1-8b-instruct`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: "أنت LELO AI، مساعد عربي داخل تطبيق LELO CHAT. أجب بوضوح واختصار، ولا تدّع تنفيذ أفعال داخل التطبيق." },
            { role: "user", content: prompt },
          ],
        }),
        cache: "no-store",
      },
    );
    const data = await upstream.json();
    if (!upstream.ok || data?.success === false) {
      return NextResponse.json({ error: "تعذر الوصول إلى LELO AI حاليًا." }, { status: 502 });
    }
    const answer = data?.result?.response || data?.result?.output || "";
    if (!answer) return NextResponse.json({ error: "لم يصل رد صالح من خدمة الذكاء الاصطناعي." }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "حدث خطأ أثناء الاتصال بـ LELO AI." }, { status: 500 });
  }
}
