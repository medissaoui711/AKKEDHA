import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  MessageDirection,
  OrderStatus,
  ReminderJobStatus,
  type OrderWithRelations,
  type RolePermissionMatrix,
} from '../../shared/types.ts';
import { formatDateTimeAr, formatTnd, ORDER_STATUS_META } from '../lib/format.ts';

interface OrderDetailsScreenProps {
  order: OrderWithRelations | null;
  allOrders: OrderWithRelations[];
  permissions: RolePermissionMatrix;
  onSelectOrderId: (id: string) => void;
  onBackToOrders: () => void;
  onOpenChat: (orderId: string) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onSaveNotes: (orderId: string, notes: string) => Promise<void>;
  onTriggerReminder: (orderId: string) => Promise<void>;
  onSoftDeleteOrder: (orderId: string) => Promise<void>;
}

export function OrderDetailsScreen({
  order,
  allOrders,
  permissions,
  onSelectOrderId,
  onBackToOrders,
  onOpenChat,
  onUpdateStatus,
  onSaveNotes,
  onTriggerReminder,
  onSoftDeleteOrder,
}: OrderDetailsScreenProps) {
  const [notesDraft, setNotesDraft] = useState(order?.merchantNotes || '');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Keep notes draft synced when switching orders
  const [syncedOrderId, setSyncedOrderId] = useState(order?.id || '');
  if (order && order.id !== syncedOrderId) {
    setSyncedOrderId(order.id);
    setNotesDraft(order.merchantNotes);
    setFeedback(null);
    setConfirmDeleteOpen(false);
  }

  if (!order) {
    return (
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-8 text-center">
        <p className="font-display font-bold text-base text-[#0F1F1A]">
          لا يوجد طلب محدد حالياً
        </p>
        <p className="text-xs text-[#0F1F1A]/60 mt-1 mb-4">
          اختر طلباً من قائمة الطلبات لعرض بياناته الكاملة.
        </p>
        <button
          type="button"
          onClick={onBackToOrders}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00A651] text-white text-xs font-bold cursor-pointer"
        >
          الذهاب إلى الطلبات
        </button>
      </div>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.status];

  const runAction = async (fn: () => Promise<void>, okText: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: 'ok', text: okText });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تنفيذ العملية',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Back + Order Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOrders}
          className="self-start inline-flex items-center gap-1.5 text-xs font-bold text-[#0F1F1A] hover:text-[#00A651] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى قائمة الطلبات</span>
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="order-switcher" className="text-xs font-semibold text-[#0F1F1A]/70">
            تبديل الطلب:
          </label>
          <select
            id="order-switcher"
            value={order.id}
            onChange={(e) => onSelectOrderId(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 bg-white border border-[#0F1F1A]/15 rounded-lg text-xs font-semibold text-[#0F1F1A] cursor-pointer"
          >
            {allOrders.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.orderCode} — {o.customer.name} ({ORDER_STATUS_META[o.status].label})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* High Cancellation Risk Alert */}
      {order.customer.isHighCancellationRisk && (
        <div className="p-4 rounded-xl bg-[#E30613]/10 border border-[#E30613]/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E30613] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-[#E30613]">
              تنبيه قبل الشحن: هذا الزبون لديه نسبة إلغاء مرتفعة ({order.customer.cancellationRate}%)
            </div>
            <p className="text-xs text-[#0F1F1A]/80 mt-0.5">
              ألغى {order.customer.cancelledOrders} من أصل {order.customer.totalOrders} طلبات سابقة.
              يُرجى التحقق عبر مكالمة أو تأكيد واضح في واتساب قبل تسليم الطرد لشركة التوصيل.
            </p>
          </div>
        </div>
      )}

      {/* Feedback Notice */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'bg-[#00A651]/10 border-[#00A651]/30 text-[#065F46]'
              : 'bg-[#E30613]/10 border-[#E30613]/30 text-[#E30613]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Order & Customer Details Card */}
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#0F1F1A]/10">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-extrabold text-[#0F1F1A]">
                {order.customer.name}
              </h2>
              <span className="font-mono-num text-sm font-bold text-[#0F1F1A]/70">
                #{order.orderCode}
              </span>
            </div>
            <p className="text-xs text-[#0F1F1A]/60 mt-0.5">
              طلب واحد · كل شيء في صفحة واحدة · أُنشئ {formatDateTimeAr(order.createdAt)}
            </p>
          </div>
          <span
            className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-lg border"
            style={{
              color: statusMeta.color,
              backgroundColor: statusMeta.bg,
              borderColor: statusMeta.border,
            }}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Key Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="p-3.5 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <div className="text-xs text-[#0F1F1A]/60 mb-1">المنتج</div>
            <div className="font-bold text-[#0F1F1A]">{order.productName}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <div className="text-xs text-[#0F1F1A]/60 mb-1">المبلغ الكامل (شامل الشحن)</div>
            <div className="font-mono-num font-extrabold text-base text-[#00A651]">
              {formatTnd(order.totalAmountTnd)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <div className="text-xs text-[#0F1F1A]/60 mb-1">الهاتف</div>
            <a
              href={`tel:${order.customer.phone}`}
              className="font-mono-num font-bold text-[#0F1F1A] hover:text-[#00A651] inline-flex items-center gap-1.5"
              dir="ltr"
            >
              <Phone className="w-3.5 h-3.5 text-[#00A651]" />
              <span>{order.customer.phone}</span>
            </a>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <div className="text-xs text-[#0F1F1A]/60 mb-1">المدينة</div>
            <div className="font-bold text-[#0F1F1A]">{order.city}</div>
          </div>
          <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10">
            <div className="text-xs text-[#0F1F1A]/60 mb-1">العنوان الكامل</div>
            <div className="font-semibold text-[#0F1F1A]">{order.address}</div>
          </div>
        </div>

        {/* Merchant Notes */}
        <div className="pt-2">
          <label
            htmlFor="order-merchant-notes"
            className="block text-xs font-bold text-[#0F1F1A]/75 mb-1.5"
          >
            ملاحظات للتاجر
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="order-merchant-notes"
              type="text"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="أضف ملاحظة داخلية للتوصيل أو التأكيد..."
              className="flex-1 min-h-[40px] px-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => onSaveNotes(order.id, notesDraft), 'تم حفظ الملاحظة')}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#0F1F1A]/15 bg-white hover:bg-[#F6FBF7] text-xs font-bold text-[#0F1F1A] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ الملاحظة</span>
            </button>
          </div>
        </div>

        {/* Primary Action Buttons: أكد الطلب | إلغاء الطلب | مكالمة */}
        {permissions.canConfirmOrCancelOrders && (
          <div className="pt-4 border-t border-[#0F1F1A]/10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#0F1F1A]">اتخاذ الإجراء</h3>
              <span className="text-[11px] text-[#0F1F1A]/60">
                سجل الحالات · كل تغيير يبقى مسجلاً بالتوقيت
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => onUpdateStatus(order.id, OrderStatus.CONFIRMED),
                    'تم تأكيد الطلب وإيقاف التذكير التلقائي',
                  )
                }
                className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>أكد الطلب</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => onUpdateStatus(order.id, OrderStatus.CANCELLED),
                    'تم إلغاء الطلب قبل الشحن واحتساب المبلغ الموفر',
                  )
                }
                className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#E30613] hover:bg-[#c50510] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                <span>إلغاء الطلب</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => onUpdateStatus(order.id, OrderStatus.NEEDS_CALL),
                    'تم تحويل الطلب إلى قائمة يحتاج مكالمة',
                  )
                }
                className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#0F1F1A] hover:bg-[#1a332b] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Phone className="w-4 h-4" />
                <span>مكالمة</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Split: Order Path Timeline + WhatsApp Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* مسار الطلب (OrderStatusHistory) */}
        <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#0F1F1A]">مسار الطلب</h3>
            <span className="font-mono-num text-xs text-[#0F1F1A]/60">
              رسائل التأكيد: {order.confirmationMessagesSent} / 3
            </span>
          </div>

          <div className="space-y-3">
            {order.history.map((item) => {
              const meta = ORDER_STATUS_META[item.toStatus];
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-[#F6FBF7] border border-[#0F1F1A]/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F1F1A]">{item.reason}</div>
                    <div className="text-[11px] text-[#0F1F1A]/60 mt-1">
                      بواسطة: {item.actorName} ·{' '}
                      <span style={{ color: meta.color }} className="font-semibold">
                        {meta.label}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#0F1F1A]/55 shrink-0">
                    {formatDateTimeAr(item.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Reminder Jobs Status */}
          <div className="pt-3 border-t border-[#0F1F1A]/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1F1A]">
                <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>جدول التذكير التلقائي</span>
              </div>
              {order.status === OrderStatus.PENDING_CONFIRMATION &&
                !order.customerReplied &&
                order.confirmationMessagesSent < 3 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => onTriggerReminder(order.id),
                        'تم إرسال رسالة التذكير التالية عبر واتساب',
                      )
                    }
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-[#00A651]/40 bg-[#00A651]/10 hover:bg-[#00A651]/20 text-xs font-bold text-[#0F1F1A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5 text-[#00A651]" />
                    <span>إرسال التذكير التالي الآن</span>
                  </button>
                )}
            </div>

            {order.reminders.length === 0 ? (
              <p className="text-xs text-[#0F1F1A]/55">لا توجد مهام تذكير مجدولة.</p>
            ) : (
              <div className="space-y-1.5">
                {order.reminders.map((rem) => {
                  const statusLabel =
                    rem.status === ReminderJobStatus.SENT
                      ? 'تم الإرسال'
                      : rem.status === ReminderJobStatus.SCHEDULED
                        ? 'مجدول'
                        : rem.status === ReminderJobStatus.CANCELLED_ON_REPLY
                          ? 'توقف بعد رد الزبون'
                          : 'متوقف';
                  return (
                    <div
                      key={rem.id}
                      className="text-xs flex items-center justify-between gap-2 py-1.5 px-2.5 rounded bg-[#F6FBF7]"
                    >
                      <span className="font-medium text-[#0F1F1A]">
                        الرسالة {rem.step}/3 · {rem.note}
                      </span>
                      <span className="font-bold text-[11px] text-[#0F1F1A]/75 shrink-0">
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* سجل الرسائل (WhatsAppMessage) */}
        <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#0F1F1A]">سجل الرسائل</h3>
              <button
                type="button"
                onClick={() => onOpenChat(order.id)}
                className="text-xs font-bold text-[#00A651] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>فتح نافذة المحادثة</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
              {order.messages.map((msg) => {
                const isOutbound = msg.direction === MessageDirection.OUTBOUND;
                return (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                      isOutbound
                        ? 'bg-[#F6FBF7] border-[#00A651]/25 text-[#0F1F1A]'
                        : 'bg-white border-[#0F1F1A]/15 text-[#0F1F1A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 text-[11px] font-bold">
                      <span className={isOutbound ? 'text-[#00A651]' : 'text-[#0F1F1A]'}>
                        {isOutbound
                          ? `أكدها ${msg.templateStep ? `(رسالة ${msg.templateStep}/3)` : ''}`
                          : order.customer.name}
                      </span>
                      <span className="font-mono-num text-[#0F1F1A]/50">
                        {formatDateTimeAr(msg.createdAt)}
                      </span>
                    </div>
                    <p>{msg.body}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {permissions.canSoftDeleteCustomer && (
            <div className="pt-3 border-t border-[#0F1F1A]/10 flex items-center justify-between">
              {!confirmDeleteOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="text-xs font-semibold text-[#E30613] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>أرشفة الطلب (حذف مرن)</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 w-full justify-between bg-[#E30613]/10 p-2.5 rounded-lg">
                  <span className="text-xs font-bold text-[#E30613]">
                    تأكيد أرشفة الطلب؟ (تبقى البيانات محفوظة)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSoftDeleteOrder(order.id)}
                      className="px-3 py-1 rounded bg-[#E30613] text-white text-xs font-bold cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="px-3 py-1 rounded bg-white text-xs font-semibold cursor-pointer"
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
