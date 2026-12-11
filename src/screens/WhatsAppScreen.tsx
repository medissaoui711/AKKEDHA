import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  Phone,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  MessageDirection,
  OrderStatus,
  type ConversationThread,
} from '../../shared/types.ts';
import { formatTimeOnlyAr, formatTnd, ORDER_STATUS_META } from '../lib/format.ts';

interface WhatsAppScreenProps {
  conversations: ConversationThread[];
  selectedOrderId: string | null;
  onSelectOrderId: (orderId: string | null) => void;
  onOpenOrderDetails: (orderId: string) => void;
  onSendMessage: (orderId: string, body: string) => Promise<void>;
  onSimulateReply: (orderId: string, body: string) => Promise<void>;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export function WhatsAppScreen({
  conversations,
  selectedOrderId,
  onSelectOrderId,
  onOpenOrderDetails,
  onSendMessage,
  onSimulateReply,
  onUpdateStatus,
}: WhatsAppScreenProps) {
  const [search, setSearch] = useState('');
  const [composer, setComposer] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(selectedOrderId));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.customer.name.toLowerCase().includes(q) ||
        c.orderCode.toLowerCase().includes(q) ||
        (c.lastMessage?.body || '').toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const activeThread = useMemo(
    () =>
      conversations.find((c) => c.orderId === selectedOrderId) || filtered[0] || null,
    [conversations, filtered, selectedOrderId],
  );

  const handleSelectThread = (orderId: string) => {
    onSelectOrderId(orderId);
    setMobileShowThread(true);
    setError(null);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !composer.trim()) return;
    setSending(true);
    setError(null);
    try {
      await onSendMessage(activeThread.orderId, composer.trim());
      setComposer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة');
    } finally {
      setSending(false);
    }
  };

  const handleQuickSimulate = async (replyText: string) => {
    if (!activeThread) return;
    setSending(true);
    setError(null);
    try {
      await onSimulateReply(activeThread.orderId, replyText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر محاكاة الرد');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Conversations List (Left/Right in RTL) */}
        <section
          className={`lg:col-span-4 bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden flex flex-col ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-[#0F1F1A]/10 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F1F1A]">قائمة المحادثات</h2>
              <span className="font-mono-num text-xs font-bold text-[#00A651]">
                {conversations.length} محادثة
              </span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#0F1F1A]/45 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في المحادثات..."
                className="w-full min-h-[38px] pr-9 pl-3 py-1.5 text-xs bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
              />
            </div>
          </div>

          <div className="divide-y divide-[#0F1F1A]/10 overflow-y-auto max-h-[560px]">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#0F1F1A]/55">
                لا توجد محادثات مطابقة.
              </div>
            ) : (
              filtered.map((thread) => {
                const isSelected = activeThread?.orderId === thread.orderId;
                const meta = ORDER_STATUS_META[thread.orderStatus];
                return (
                  <button
                    key={thread.orderId}
                    type="button"
                    onClick={() => handleSelectThread(thread.orderId)}
                    className={`w-full text-right p-4 transition-colors cursor-pointer block ${
                      isSelected ? 'bg-[#00A651]/10' : 'hover:bg-[#F6FBF7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-sm text-[#0F1F1A] truncate">
                        {thread.customer.name}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#0F1F1A]/55 shrink-0">
                        {thread.lastMessage ? formatTimeOnlyAr(thread.lastMessage.createdAt) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#0F1F1A]/75 line-clamp-1 mb-1.5">
                      {thread.lastMessage?.body || '—'}
                    </p>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-num text-[#0F1F1A]/60">
                        #{thread.orderCode} · {formatTnd(thread.totalAmountTnd)}
                      </span>
                      <span className="font-bold" style={{ color: meta.color }}>
                        {meta.label}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Active Chat Thread */}
        <section
          className={`lg:col-span-8 bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden flex flex-col min-h-[540px] ${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeThread ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-[#0F1F1A]/60">
              اختر محادثة من القائمة للرد على الزبون أو تأكيد الطلب.
            </div>
          ) : (
            <>
              {/* Thread Header with Clear Green Confirm & Red Cancel Buttons */}
              <div className="p-4 border-b border-[#0F1F1A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F6FBF7]">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-[#0F1F1A]/15 bg-white cursor-pointer"
                    aria-label="العودة للمحادثات"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base text-[#0F1F1A] truncate">
                        {activeThread.customer.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onOpenOrderDetails(activeThread.orderId)}
                        className="font-mono-num text-xs font-bold text-[#00A651] hover:underline cursor-pointer shrink-0"
                      >
                        #{activeThread.orderCode}
                      </button>
                    </div>
                    <div className="text-xs text-[#0F1F1A]/65 truncate">
                      {activeThread.productName} ·{' '}
                      <span className="font-mono-num font-semibold">
                        {formatTnd(activeThread.totalAmountTnd)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Clear Green Confirm + Red Cancel + Call */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      onUpdateStatus(activeThread.orderId, OrderStatus.CONFIRMED)
                    }
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تأكيد الطلب</span>
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      onUpdateStatus(activeThread.orderId, OrderStatus.CANCELLED)
                    }
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#E30613] hover:bg-[#c50510] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>إلغاء</span>
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      onUpdateStatus(activeThread.orderId, OrderStatus.NEEDS_CALL)
                    }
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#0F1F1A]/15 bg-white hover:bg-[#0F1F1A]/5 text-[#0F1F1A] text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="تحويل لمكالمة"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Business Rules Live Status Bar */}
              <div className="px-4 py-2 bg-white border-b border-[#0F1F1A]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0F1F1A]/75">
                <div className="flex items-center gap-1.5">
                  {activeThread.customerReplied ? (
                    <>
                      <BellOff className="w-3.5 h-3.5 text-[#00A651]" />
                      <span className="font-semibold text-[#00A651]">
                        رد الزبون — توقفت سلسلة التذكير التلقائي فوراً
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>أي رد من الزبون يوقف سلسلة التذكير فوراً</span>
                    </>
                  )}
                </div>
                <span className="font-mono-num font-semibold">
                  رسائل التأكيد: {activeThread.confirmationMessagesSent} / 3 (الحد الأقصى 3)
                </span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px] bg-[#F6FBF7]/50">
                {activeThread.messages.map((msg) => {
                  const isOut = msg.direction === MessageDirection.OUTBOUND;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOut ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-xl p-3.5 border text-xs leading-relaxed ${
                          isOut
                            ? 'bg-[#00A651]/10 border-[#00A651]/25 text-[#0F1F1A]'
                            : 'bg-white border-[#0F1F1A]/15 text-[#0F1F1A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1 text-[11px] font-bold">
                          <span className={isOut ? 'text-[#00A651]' : 'text-[#0F1F1A]'}>
                            {isOut
                              ? `أكدها${msg.templateStep ? ` · تذكير ${msg.templateStep}/3` : ''}`
                              : activeThread.customer.name}
                          </span>
                          <span className="font-mono-num text-[#0F1F1A]/50 flex items-center gap-1">
                            {formatTimeOnlyAr(msg.createdAt)}
                            {isOut &&
                              (msg.deliveryStatus === 'READ' ? (
                                <CheckCheck className="w-3 h-3 text-[#00A651]" />
                              ) : (
                                <Check className="w-3 h-3 text-[#0F1F1A]/45" />
                              ))}
                          </span>
                        </div>
                        <p>{msg.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Simulate Customer Reply Bar (for live Webhook & Darija NLP Testing) */}
              <div className="px-4 py-2.5 bg-white border-t border-[#0F1F1A]/10 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#0F1F1A]/65">
                  اختبار رد الزبون (Webhook):
                </span>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleQuickSimulate('ايه أكد الطلب عيشك')}
                  className="px-2.5 py-1 rounded bg-[#00A651]/10 hover:bg-[#00A651]/20 text-[11px] font-bold text-[#065F46] cursor-pointer"
                >
                  "ايه أكد الطلب"
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleQuickSimulate('سامحني بطلت، إلغاء الطلب')}
                  className="px-2.5 py-1 rounded bg-[#E30613]/10 hover:bg-[#E30613]/20 text-[11px] font-bold text-[#E30613] cursor-pointer"
                >
                  "بطلت إلغاء"
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleQuickSimulate('عندي سؤال كلموني قبل الشحن')}
                  className="px-2.5 py-1 rounded bg-[#0F1F1A]/10 hover:bg-[#0F1F1A]/15 text-[11px] font-bold text-[#0F1F1A] cursor-pointer"
                >
                  "كلموني عندي سؤال"
                </button>
              </div>

              {error && (
                <div className="px-4 py-2 bg-[#E30613]/10 text-xs font-semibold text-[#E30613]">
                  {error}
                </div>
              )}

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="p-3.5 bg-white border-t border-[#0F1F1A]/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={composer}
                  onChange={(e) => setComposer(e.target.value)}
                  placeholder="اكتب رسالة للزبون بالدارجة التونسية..."
                  className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
                />
                <button
                  type="submit"
                  disabled={sending || !composer.trim()}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>إرسال</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
