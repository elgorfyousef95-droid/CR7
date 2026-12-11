# LELO CHAT

تطبيق مراسلة عربي RTL، مبني على Next.js، ويستخدم قاعدة Supabase الحالية المسماة HANOON بدل إنشاء قاعدة جديدة.

## المبدأ
- Offline-first: حفظ تفضيلات الواجهة والرسائل المحلية المعلّقة على الجهاز.
- Online: تسجيل الدخول عبر Edge Function الحالية، ثم استخدام جداول المحادثات والرسائل وجهات الاتصال والإشعارات الموجودة.
- لا توجد مفاتيح خدمة أو أسرار داخل كود المتصفح.
- LELO AI يتصل بخدمة Cloudflare Workers AI من مسار خادمي فقط، عند ضبط متغيرات البيئة.

## الإعداد
1. انسخ `.env.example` إلى `.env.local`.
2. أضف مفتاح Supabase publishable إلى `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. ثبّت الاعتمادات عبر `npm install`.
4. شغّل `npm run dev` ثم اختبر `npm run build`.

## متغيرات البيئة
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `CLOUDFLARE_ACCOUNT_ID` (خادمي فقط)
- `CLOUDFLARE_API_TOKEN` (خادمي فقط)

## ملاحظة التنفيذ
خدمات المكالمات، الإشعارات الخارجية، استرداد كلمة المرور، ومزامنة الرسائل تحتاج إعدادات خادمية واختبارًا مستقلًا. لا تُعد جاهزة لمجرد وجود واجهتها. لا تعدّل قاعدة HANOON أو تنفّذ migrations تلقائيًا من هذا المستودع.


## GitHub Pages

The `github-pages` branch is configured for a static export and automatic deployment through GitHub Actions. The hosted build is a static frontend; server-only LELO AI is unavailable on GitHub Pages.
