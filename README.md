# AKKEDHA | أكدها

نظام لتأكيد طلبات الدفع عند الاستلام (COD) في تونس عبر واتساب.

> **حالة التقنية الحالية:** الواجهة React + Vite، والخادم Express/TypeScript. في النسخة الحالية يعملان داخل عملية Express واحدة؛ هذا ليس تطبيق Next.js + NestJS + Turborepo ولا يمثل فصل نشر مستقل بين client وserver. لا تعتبر هذه البنية مطابقة للستاك المطلوب قبل قرار هندسي موثق وتنفيذ الفصل.

## المتطلبات

- Bun 1.x
- Docker Engine و Docker Compose (للتشغيل بالحاويات)
- لاستخدام واتساب الحقيقي: بيانات اعتماد Meta WhatsApp Cloud API صالحة محفوظة محلياً في `.env` فقط.

## التشغيل المحلي باستخدام Bun

استخدم Bun حصراً لإدارة الحزم وتشغيل scripts. ملف القفل المعتمد هو `bun.lock`.

```bash
cp .env.example .env
bun install --frozen-lockfile
bun run dev
```

افتح `http://localhost:3000`.

## التشغيل عبر Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

## Seed Data — للتجربة المحلية فقط

الحسابات التالية جزء من بيانات Seed الحالية لتسهيل التقييم المحلي:

- OWNER: `mohamed@akkedha.tn`
- MANAGER: `amine@akkedha.tn`
- AGENT: `salma@akkedha.tn`
- كلمة المرور المحلية التجريبية: `Akkedha2026!`

**تنبيه أمني: للتجربة المحلية فقط، ممنوع في الإنتاج.** يجب تغيير/إزالة بيانات Seed التجريبية قبل أي نشر عام. لا تستخدم هذه الحسابات أو كلمة المرور في بيئة إنتاج.

## API و OpenAPI

- Health: `GET /api/health`
- OpenAPI JSON: `GET /api/openapi.json`

يجب التحقق من المسار على خادم يعمل فعلياً؛ وجود route في المصدر لا يثبت نجاح استدعائه في بيئة التشغيل.

## الاختبارات

```bash
bun run test
bun run lint
```

## تكامل واتساب

عند غياب `WHATSAPP_ACCESS_TOKEN` أو `WHATSAPP_PHONE_NUMBER_ID` يستخدم التطبيق محاكي Sandbox محلياً. سجلات المحاكي لا تثبت إرسالاً أو تسليماً حقيقياً عبر Meta. ضع بيانات Meta الحقيقية في `.env` خارج Git، ولا تضعها في المستودع أو الصور أو السجلات.

## التوثيق

تقرير التدقيق والإثبات الحالي: `docs/ACCEPTANCE-AUDIT.md`.
