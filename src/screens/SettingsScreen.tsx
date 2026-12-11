import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  Link2,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Store as StoreIcon,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ROLE_PERMISSIONS,
  StorePlatform,
  TUNISIAN_CITIES,
  UserRole,
} from '../../shared/types.ts';
import { api, type SettingsResponse } from '../lib/api.ts';
import { PLATFORM_LABELS, ROLE_LABELS } from '../lib/format.ts';

interface SettingsScreenProps {
  settings: SettingsResponse;
  currentUserRole: UserRole;
  onRefresh: () => Promise<void>;
}

export function SettingsScreen({
  settings,
  currentUserRole,
  onRefresh,
}: SettingsScreenProps) {
  const { merchant, store, templates, team, whatsappConfigured } = settings;

  // Store & Timing form state
  const [storeName, setStoreName] = useState(store.name);
  const [city, setCity] = useState(store.city);
  const [whatsappPhone, setWhatsappPhone] = useState(store.whatsappPhone);
  const [platform, setPlatform] = useState<StorePlatform>(store.platform);
  const [returnShippingCostTnd, setReturnShippingCostTnd] = useState(
    String(merchant.returnShippingCostTnd),
  );
  const [reminder2DelayMinutes, setReminder2DelayMinutes] = useState(
    String(store.reminder2DelayMinutes),
  );
  const [reminder3DelayMinutes, setReminder3DelayMinutes] = useState(
    String(store.reminder3DelayMinutes),
  );

  // Template Editor state (with mandatory preview & test gate)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const activeTemplate = templates.find((t) => t.step === activeStep) || templates[0];
  const [tplTitle, setTplTitle] = useState(activeTemplate?.title || '');
  const [tplBody, setTplBody] = useState(activeTemplate?.bodyDarija || '');
  const [testPhone, setTestPhone] = useState(store.whatsappPhone || '+21655123456');
  const [previewVerifiedForStep, setPreviewVerifiedForStep] = useState<boolean>(false);
  const [testResultPreview, setTestResultPreview] = useState<string | null>(null);

  // Team creation state
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [memberRole, setMemberRole] = useState<UserRole>(UserRole.AGENT);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const switchStep = (step: 1 | 2 | 3) => {
    setActiveStep(step);
    const found = templates.find((t) => t.step === step);
    if (found) {
      setTplTitle(found.title);
      setTplBody(found.bodyDarija);
    }
    setPreviewVerifiedForStep(false);
    setTestResultPreview(null);
  };

  const renderLivePreview = (raw: string) =>
    raw
      .replaceAll('{{customerName}}', 'سارة محمد')
      .replaceAll('{{orderCode}}', 'AK-TEST-99')
      .replaceAll('{{productName}}', 'حذاء رياضي كلاسيك')
      .replaceAll('{{totalAmount}}', '185')
      .replaceAll('{{city}}', 'تونس العاصمة')
      .replaceAll('{{storeName}}', storeName || store.name);

  const handleSaveStoreSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.updateSettings({
        storeName: storeName.trim(),
        city,
        whatsappPhone: whatsappPhone.trim(),
        platform,
        returnShippingCostTnd: Number(returnShippingCostTnd),
        reminder2DelayMinutes: Number(reminder2DelayMinutes),
        reminder3DelayMinutes: Number(reminder3DelayMinutes),
      });
      await onRefresh();
      setNotice({ type: 'ok', text: 'تم حفظ إعدادات المتجر وتوقيت التذكير بنجاح.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حفظ الإعدادات' });
    } finally {
      setBusy(false);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setNotice({ type: 'err', text: 'حجم الشعار يجب أن يكون أقل من 1 ميغابايت' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBusy(true);
      try {
        await api.uploadLogo(reader.result);
        await onRefresh();
        setNotice({ type: 'ok', text: 'تم تحديث شعار المتجر وحفظه.' });
      } catch (err) {
        setNotice({ type: 'err', text: err instanceof Error ? err.message : 'تعذر رفع الشعار' });
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTestTemplate = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await api.testTemplate({
        step: activeStep,
        bodyDarija: tplBody,
        testPhone,
      });
      setTestResultPreview(res.renderedPreview);
      setPreviewVerifiedForStep(true);
      await onRefresh();
      setNotice({
        type: 'ok',
        text: `تم إرسال رسالة الاختبار إلى ${testPhone} بنجاح. يمكنك الآن حفظ القالب.`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'تعذر اختبار القالب' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!previewVerifiedForStep) {
      setNotice({
        type: 'err',
        text: 'قاعدة الإعدادات: يجب اختبار الرسالة على رقم تجريبي ومعاينتها قبل الحفظ.',
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await api.saveTemplate({
        step: activeStep,
        title: tplTitle,
        bodyDarija: tplBody,
        previewConfirmed: true,
      });
      await onRefresh();
      setNotice({ type: 'ok', text: `تم حفظ قالب الرسالة ${activeStep} بالدارجة التونسية.` });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حفظ القالب' });
    } finally {
      setBusy(false);
    }
  };

  const storeWebhookUrl = `${window.location.origin}/api/webhooks/store/${store.webhookSecret}`;
  const whatsappWebhookUrl = `${window.location.origin}/api/webhooks/whatsapp`;

  const handleCopy = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    setNotice({ type: 'ok', text: `تم نسخ ${label}` });
  };

  const handleTestStoreWebhook = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/webhooks/store/${store.webhookSecret}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'أحلام بن سالم',
          phone: '+21629876543',
          productName: 'حذاء رياضي Run-TN',
          totalAmountTnd: 195,
          city: 'المنستير',
          address: 'شارع الجمهورية، المنستير',
          merchantNotes: 'طلب وارد عبر اختبار Webhook المتجر',
        }),
      });
      const data = (await res.json()) as { orderCode?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'فشل اختبار Webhook');
      await onRefresh();
      setNotice({
        type: 'ok',
        text: `تم استقبال طلب جديد #${data.orderCode} عبر Webhook وإرسال رسالة التأكيد الأولى.`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'فشل الاختبار' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.addTeamMember({
        name: memberName.trim(),
        email: memberEmail.trim(),
        password: memberPassword,
        role: memberRole,
      });
      setMemberName('');
      setMemberEmail('');
      setMemberPassword('');
      await onRefresh();
      setNotice({ type: 'ok', text: 'تمت إضافة عضو الفريق بنجاح.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'تعذر إضافة العضو' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold ${
            notice.type === 'ok'
              ? 'bg-[#00A651]/10 border-[#00A651]/30 text-[#065F46]'
              : 'bg-[#E30613]/10 border-[#E30613]/30 text-[#E30613]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* 1. معلومات المتجر + 3. توقيت التذكير */}
      <form
        onSubmit={handleSaveStoreSettings}
        className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#0F1F1A]/10">
          <div className="flex items-center gap-2.5">
            <StoreIcon className="w-5 h-5 text-[#00A651]" />
            <div>
              <h2 className="font-display font-bold text-base text-[#0F1F1A]">
                1. معلومات المتجر وتوقيت التذكير
              </h2>
              <p className="text-xs text-[#0F1F1A]/60">
                اسم المتجر، الشعار، رقم الواتساب، المدينة، ومواعيد التذكير التلقائي
              </p>
            </div>
          </div>

          <label className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#0F1F1A]/15 bg-[#F6FBF7] hover:bg-[#0F1F1A]/5 text-xs font-bold text-[#0F1F1A] inline-flex items-center gap-1.5 cursor-pointer self-start">
            <Upload className="w-3.5 h-3.5 text-[#00A651]" />
            <span>رفع شعار المتجر</span>
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
        </div>

        {store.logoUrl && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <img
              src={store.logoUrl}
              alt={store.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg object-cover border border-[#0F1F1A]/10"
            />
            <div className="text-xs text-[#0F1F1A]/75">الشعار الحالي للمتجر</div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">اسم المتجر</label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">رقم الواتساب</label>
            <input
              type="text"
              required
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              dir="ltr"
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">المدينة</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg"
            >
              {TUNISIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">
              تكلفة الشحن المرتجع الموفرة للطلب (ت.د)
            </label>
            <input
              type="number"
              min="1"
              step="0.5"
              required
              value={returnShippingCostTnd}
              onChange={(e) => setReturnShippingCostTnd(e.target.value)}
              dir="ltr"
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">
              توقيت التذكير 2 (بالدقائق بعد الطلب)
            </label>
            <input
              type="number"
              min="5"
              max="1440"
              required
              value={reminder2DelayMinutes}
              onChange={(e) => setReminder2DelayMinutes(e.target.value)}
              dir="ltr"
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg font-mono-num"
            />
            <span className="text-[11px] text-[#0F1F1A]/55">الافتراضي: 120 دقيقة (ساعتان)</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1F1A] mb-1.5">
              توقيت التذكير 3 (بالدقائق — اليوم التالي)
            </label>
            <input
              type="number"
              min="60"
              max="4320"
              required
              value={reminder3DelayMinutes}
              onChange={(e) => setReminder3DelayMinutes(e.target.value)}
              dir="ltr"
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg font-mono-num"
            />
            <span className="text-[11px] text-[#0F1F1A]/55">الافتراضي: 1440 دقيقة (24 ساعة)</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs text-[#0F1F1A]/70">
            توقيت التذكير: الأولى فوراً · الثانية بعد {reminder2DelayMinutes} دقيقة · الثالثة بعد{' '}
            {reminder3DelayMinutes} دقيقة ثم توقف
          </div>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>حفظ إعدادات المتجر</span>
          </button>
        </div>
      </form>

      {/* 2. رسائل التأكيد بالدارجة + المعاينة والاختبار الإجباري */}
      <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base text-[#0F1F1A]">
            2. رسائل التأكيد بالدارجة التونسية
          </h2>
          <p className="text-xs text-[#0F1F1A]/60 mt-0.5">
            قالب الرسالة بالدارجة · معاينة واختبار على رقم تجريبي قبل الحفظ
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([1, 2, 3] as const).map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => switchStep(step)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                activeStep === step
                  ? 'bg-[#0F1F1A] text-white border-[#0F1F1A]'
                  : 'bg-[#F6FBF7] text-[#0F1F1A] border-[#0F1F1A]/15'
              }`}
            >
              {step === 1
                ? 'الرسالة 1 (فوراً)'
                : step === 2
                  ? 'الرسالة 2 (بعد ساعتين)'
                  : 'الرسالة 3 (اليوم التالي)'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#0F1F1A] mb-1">عنوان القالب</label>
              <input
                type="text"
                value={tplTitle}
                onChange={(e) => {
                  setTplTitle(e.target.value);
                  setPreviewVerifiedForStep(false);
                }}
                className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F1F1A] mb-1">
                نص الرسالة بالدارجة التونسية
              </label>
              <textarea
                rows={4}
                value={tplBody}
                onChange={(e) => {
                  setTplBody(e.target.value);
                  setPreviewVerifiedForStep(false);
                }}
                className="w-full p-3 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg leading-relaxed"
              />
              <p className="text-[11px] text-[#0F1F1A]/55 mt-1 font-mono-num" dir="ltr">
                {'{{customerName}} {{orderCode}} {{productName}} {{totalAmount}} {{city}} {{storeName}}'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F6FBF7] border border-[#00A651]/25 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#00A651] mb-2">
                <Eye className="w-4 h-4" />
                <span>معاينة الرسالة كما ستصل للزبون</span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-[#0F1F1A]/10 text-xs text-[#0F1F1A] leading-relaxed">
                {testResultPreview || renderLivePreview(tplBody)}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#0F1F1A]/10">
              <label className="block text-xs font-bold text-[#0F1F1A]">
                رقم تجريبي للاختبار الإجباري قبل الحفظ
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  dir="ltr"
                  className="flex-1 min-h-[40px] px-3 py-1.5 text-xs bg-white border border-[#0F1F1A]/15 rounded-lg font-mono-num"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTestTemplate}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0F1F1A] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>إرسال اختبار</span>
                </button>
              </div>
              <button
                type="button"
                disabled={busy || !previewVerifiedForStep}
                onClick={handleSaveTemplate}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#00A651] hover:bg-[#008f45] disabled:bg-[#0F1F1A]/20 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {previewVerifiedForStep
                    ? 'حفظ القالب بعد المعاينة'
                    : 'قم بإرسال الاختبار أولاً لتفعيل الحفظ'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ربط المتجر وواتساب (Webhook) */}
      <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#00A651]" />
            <div>
              <h2 className="font-display font-bold text-base text-[#0F1F1A]">
                3. ربط المتجر وواتساب Cloud API
              </h2>
              <p className="text-xs text-[#0F1F1A]/60">
                ربط سلة أو Shopify أو متجر إلكتروني عبر Webhook لاستقبال الطلبات فوراً
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#00A651]">
            {whatsappConfigured ? 'متصل بـ WhatsApp Cloud API' : 'وضع المحاكاة المحلي نشط'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F1F1A]">منصة المتجر</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as StorePlatform)}
                className="text-xs font-bold bg-white border border-[#0F1F1A]/15 rounded px-2 py-1"
              >
                {Object.values(StorePlatform).map((p) => (
                  <option key={p} value={p}>
                    {PLATFORM_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] font-bold text-[#0F1F1A]/70">رابط Webhook للمتجر:</div>
            <div
              className="p-2 bg-white border border-[#0F1F1A]/10 rounded font-mono-num text-[11px] break-all"
              dir="ltr"
            >
              {storeWebhookUrl}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleCopy(storeWebhookUrl, 'رابط Webhook المتجر')}
                className="px-3 py-1.5 rounded bg-white border border-[#0F1F1A]/15 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ الرابط</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleTestStoreWebhook}
                className="px-3 py-1.5 rounded bg-[#00A651] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>اختبار استقبال طلب عبر Webhook</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await api.regenerateWebhook();
                  await onRefresh();
                  setNotice({ type: 'ok', text: 'تم تجديد مفتاح Webhook بنجاح.' });
                }}
                className="px-3 py-1.5 rounded bg-white border border-[#0F1F1A]/15 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تجديد المفتاح</span>
              </button>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10 space-y-2">
            <div className="text-xs font-bold text-[#0F1F1A]">
              رابط Webhook الرسمي لواتساب (Meta Cloud API)
            </div>
            <div
              className="p-2 bg-white border border-[#0F1F1A]/10 rounded font-mono-num text-[11px] break-all"
              dir="ltr"
            >
              {whatsappWebhookUrl}
            </div>
            <p className="text-[11px] text-[#0F1F1A]/70 leading-relaxed">
              يستقبل ردود الزبائن بالدارجة التونسية، يوقف سلسلة التذكير فوراً، ويحدث حالة الطلب
              تلقائياً (أكد / ألغى / يحتاج مكالمة).
            </p>
            <button
              type="button"
              onClick={() => handleCopy(whatsappWebhookUrl, 'رابط Webhook واتساب')}
              className="px-3 py-1.5 rounded bg-white border border-[#0F1F1A]/15 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ رابط واتساب</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5. فريق العمل والصلاحيات (RBAC) */}
      <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#00A651]" />
          <div>
            <h2 className="font-display font-bold text-base text-[#0F1F1A]">
              4. فريق العمل والصلاحيات (RBAC)
            </h2>
            <p className="text-xs text-[#0F1F1A]/60">إضافة عضو · صلاحيات من يرى ماذا</p>
          </div>
        </div>

        {/* Team Members List */}
        <div className="divide-y divide-[#0F1F1A]/10 border border-[#0F1F1A]/10 rounded-lg">
          {team.map((member) => {
            const perm = ROLE_PERMISSIONS[member.role];
            return (
              <div
                key={member.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-[#0F1F1A]">{member.name}</div>
                  <div className="text-xs text-[#0F1F1A]/60 font-mono-num" dir="ltr">
                    {member.email}
                  </div>
                  <div className="text-[11px] text-[#0F1F1A]/65 mt-1">
                    {perm.labelAr}:{' '}
                    {[
                      perm.canConfirmOrCancelOrders && 'تأكيد وإلغاء الطلبات',
                      perm.canViewReports && 'التقارير',
                      perm.canEditSettingsAndTemplates && 'الإعدادات والقوالب',
                      perm.canSoftDeleteCustomer && 'أرشفة العملاء',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {currentUserRole === UserRole.OWNER ? (
                    <>
                      <select
                        value={member.role}
                        onChange={async (e) => {
                          await api.updateTeamMember(member.id, {
                            role: e.target.value as UserRole,
                          });
                          await onRefresh();
                        }}
                        className="min-h-[36px] px-2.5 py-1 text-xs font-bold bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg"
                      >
                        {Object.values(UserRole).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.updateTeamMember(member.id, { active: !member.active });
                            await onRefresh();
                          } catch (err) {
                            setNotice({
                              type: 'err',
                              text: err instanceof Error ? err.message : 'تعذر التحديث',
                            });
                          }
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          member.active
                            ? 'bg-[#00A651]/10 text-[#065F46]'
                            : 'bg-[#E30613]/10 text-[#E30613]'
                        }`}
                      >
                        {member.active ? 'نشط' : 'معطل'}
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-[#0F1F1A]">{ROLE_LABELS[member.role]}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Team Member Form (OWNER only) */}
        {currentUserRole === UserRole.OWNER ? (
          <form
            onSubmit={handleAddMember}
            className="p-4 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10 space-y-3"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1F1A]">
              <UserPlus className="w-4 h-4 text-[#00A651]" />
              <span>إضافة عضو جديد إلى الفريق</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="الاسم الكامل"
                className="min-h-[40px] px-3 py-2 text-xs bg-white border border-[#0F1F1A]/15 rounded-lg"
              />
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="email@store.tn"
                dir="ltr"
                className="min-h-[40px] px-3 py-2 text-xs bg-white border border-[#0F1F1A]/15 rounded-lg font-mono-num"
              />
              <input
                type="password"
                required
                minLength={6}
                value={memberPassword}
                onChange={(e) => setMemberPassword(e.target.value)}
                placeholder="كلمة المرور (6+)"
                dir="ltr"
                className="min-h-[40px] px-3 py-2 text-xs bg-white border border-[#0F1F1A]/15 rounded-lg"
              />
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as UserRole)}
                className="min-h-[40px] px-3 py-2 text-xs font-bold bg-white border border-[#0F1F1A]/15 rounded-lg"
              >
                <option value={UserRole.AGENT}>موظف تأكيد</option>
                <option value={UserRole.MANAGER}>مدير العمليات</option>
                <option value={UserRole.OWNER}>مالك المتجر</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F1F1A] text-white text-xs font-bold cursor-pointer"
            >
              إضافة العضو
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#0F1F1A]/65">
            <ShieldCheck className="w-4 h-4 text-[#00A651]" />
            <span>إدارة أعضاء الفريق متاحة لصلاحية مالك المتجر فقط.</span>
          </div>
        )}
      </section>
    </div>
  );
}
