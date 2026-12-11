import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send, ShieldAlert } from 'lucide-react';
import { TUNISIAN_CITIES } from '../../shared/types.ts';

interface NewOrderScreenProps {
  onCreateOrder: (payload: {
    customerName: string;
    phone: string;
    productName: string;
    totalAmountTnd: number;
    city: string;
    address: string;
    merchantNotes: string;
  }) => Promise<void>;
}

export function NewOrderScreen({ onCreateOrder }: NewOrderScreenProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [productName, setProductName] = useState('');
  const [totalAmountTnd, setTotalAmountTnd] = useState('');
  const [city, setCity] = useState(TUNISIAN_CITIES[0]);
  const [address, setAddress] = useState('');
  const [merchantNotes, setMerchantNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onCreateOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        productName: productName.trim(),
        totalAmountTnd: Number(totalAmountTnd),
        city: city.trim(),
        address: address.trim(),
        merchantNotes: merchantNotes.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة الطلب');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="new-customer-name"
                className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
              >
                اسم الزبون
              </label>
              <input
                id="new-customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثال: سارة بن يوسف"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
              />
            </div>

            <div>
              <label
                htmlFor="new-phone"
                className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
              >
                رقم الهاتف
              </label>
              <input
                id="new-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+216 23 456 789"
                dir="ltr"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] font-mono-num focus:outline-none focus:border-[#00A651]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="new-product"
                className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
              >
                المنتج
              </label>
              <input
                id="new-product"
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="مثال: حذاء رياضي كلاسيك - مقاس 42"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
              />
            </div>

            <div>
              <label
                htmlFor="new-total"
                className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
              >
                المبلغ الكامل شامل الشحن (ت.د)
              </label>
              <input
                id="new-total"
                type="number"
                step="0.5"
                min="1"
                required
                value={totalAmountTnd}
                onChange={(e) => setTotalAmountTnd(e.target.value)}
                placeholder="185"
                dir="ltr"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] font-mono-num focus:outline-none focus:border-[#00A651]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-city"
              className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
            >
              المدينة (الولاية)
            </label>
            <select
              id="new-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651] cursor-pointer"
            >
              {TUNISIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="new-address"
              className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
            >
              العنوان الكامل
            </label>
            <input
              id="new-address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="النهج، رقم العمارة، الحي..."
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
            />
          </div>

          <div>
            <label
              htmlFor="new-notes"
              className="block text-sm font-bold text-[#0F1F1A] mb-1.5"
            >
              ملاحظات للتاجر
            </label>
            <textarea
              id="new-notes"
              rows={2}
              value={merchantNotes}
              onChange={(e) => setMerchantNotes(e.target.value)}
              placeholder="مثال: الزبون طلب التوصيل في الفترة المسائية..."
              className="w-full p-3 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#E30613]/10 border border-[#E30613]/25 text-xs font-bold text-[#E30613]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'جاري الإضافة وإرسال رسالة الواتساب...' : 'إضافة طلب وإرسال التأكيد'}</span>
          </button>
        </form>
      </div>

      {/* Screen 6 Rules */}
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F1A]">
          <ShieldAlert className="w-4 h-4 text-[#00A651]" />
          <span>سير العمل التلقائي بعد الإضافة</span>
        </div>
        <ul className="text-xs text-[#0F1F1A]/75 space-y-1.5">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00A651] shrink-0" />
            <span>بعد الإضافة تخرج رسالة التأكيد للزبون بالدارجة التونسية فوراً</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00A651] shrink-0" />
            <span>الطلب الجديد يدخل مباشرة في قائمة بانتظار التأكيد</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00A651] shrink-0" />
            <span>لا تشحن قبل التأكيد حتى لو كان الطلب يدوياً</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
