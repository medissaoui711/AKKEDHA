import { ArrowLeft, CheckCircle2, Clock, MessageCircle, PhoneCall, ShieldAlert, XCircle } from 'lucide-react';
import { OrderStatus, type DashboardSummary, type User } from '../../shared/types.ts';
import { formatElapsedAr, formatTimeOnlyAr, formatTnd, ORDER_STATUS_META } from '../lib/format.ts';
import type { ScreenId } from '../components/AppShell.tsx';

interface DashboardScreenProps {
  data: DashboardSummary;
  user: User;
  onNavigate: (screen: ScreenId) => void;
  onSelectOrder: (orderId: string) => void;
  onSelectConversation: (orderId: string) => void;
  onQuickStatusChange: (orderId: string, status: OrderStatus) => Promise<void>;
}

export function DashboardScreen({
  data,
  user,
  onNavigate,
  onSelectOrder,
  onSelectConversation,
  onQuickStatusChange,
}: DashboardScreenProps) {
  const { kpis, pendingOrdersOldestFirst, recentConversations } = data;

  // Exact 6 KPI cards in the exact order specified in Akkedha-Dashboard-Screens.pdf (Screen 1)
  const kpiCards = [
    {
      label: 'بانتظار التأكيد',
      value: String(kpis.pendingCount),
      color: '#F59E0B',
      icon: Clock,
      hint: 'يتطلب متابعة قبل الشحن',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'طلبات مؤكدة',
      value: String(kpis.confirmedCount),
      color: '#00A651',
      icon: CheckCircle2,
      hint: 'جاهزة للشحن الآمن',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'طلبات ملغاة',
      value: String(kpis.cancelledCount),
      color: '#E30613',
      icon: XCircle,
      hint: 'تم منع شحنها بالوقت المناسب',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'المبلغ الموفر',
      value: formatTnd(kpis.savedAmountTnd),
      color: '#00A651',
      icon: ShieldAlert,
      hint: 'مصاريف شحن مرتجع تم توفيرها',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'مكالمات مطلوبة',
      value: String(kpis.needsCallCount),
      color: '#0F1F1A',
      icon: PhoneCall,
      hint: 'طلبات تحتاج تواصل هاتفي',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'معدل التأكيد',
      value: `${kpis.confirmationRatePercent}%`,
      color: '#00A651',
      icon: CheckCircle2,
      hint: 'من إجمالي الطلبات المحسومة',
      onClick: () => onNavigate('reports'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1F1A]">
            مرحباً {user.name.split(' ')[0]}، إليك ملخص طلبات اليوم
          </h2>
          <p className="text-xs text-[#0F1F1A]/65 mt-0.5">
            لا تشحن أي طلب قبل التأكيد · الترتيب يعرض الأقدم أولاً لحمايتك من الإلغاء
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-bold text-[#00A651] hover:underline cursor-pointer"
        >
          <span>عرض جميع الطلبات</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 6 KPI Cards — Exact Order & Brand Colors */}
      <section aria-label="ملخص الأرقام">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className="text-right bg-white border border-[#0F1F1A]/10 rounded-xl p-4 sm:p-5 hover:border-[#00A651]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#0F1F1A]/75">
                    {card.label}
                  </span>
                  <Icon className="w-4 h-4 shrink-0" style={{ color: card.color }} />
                </div>
                <div
                  className="font-display font-extrabold text-2xl sm:text-3xl font-mono-num"
                  style={{ color: card.color }}
                >
                  {card.value}
                </div>
                <div className="text-[11px] text-[#0F1F1A]/55 mt-1.5 truncate">{card.hint}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Pending Orders (Oldest First) + Recent WhatsApp Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pending Orders List */}
        <section className="lg:col-span-7 bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0F1F1A]/10 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#0F1F1A]">
                الطلبات بانتظار التأكيد · الأقدم أولاً
              </h3>
              <p className="text-xs text-[#0F1F1A]/60 mt-0.5">
                يتطلب إجراء قبل الشحن ({pendingOrdersOldestFirst.length} طلبات)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-[#00A651] hover:underline whitespace-nowrap cursor-pointer"
            >
              القائمة الكاملة
            </button>
          </div>

          {pendingOrdersOldestFirst.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#00A651] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#0F1F1A]">
                لا توجد طلبات معلقة حالياً
              </p>
              <p className="text-xs text-[#0F1F1A]/60 mt-1">
                جميع الطلبات تمت معالجتها وتأكيدها بنجاح.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#0F1F1A]/10">
              {pendingOrdersOldestFirst.slice(0, 5).map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="p-4 hover:bg-[#F6FBF7]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order.id)}
                      className="text-right flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-xs text-[#0F1F1A]/60 mb-1">
                        <span className="font-mono-num font-bold text-[#0F1F1A]">
                          #{order.orderCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.city}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatElapsedAr(order.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#0F1F1A] truncate">
                          {order.customer.name}
                        </span>
                        {order.customer.isHighCancellationRisk && (
                          <span className="text-[11px] font-bold text-[#E30613]">
                            (تنبيه إلغاء متكرر)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#0F1F1A]/70 truncate mt-0.5">
                        {order.productName} ·{' '}
                        <span className="font-mono-num font-semibold text-[#0F1F1A]">
                          {formatTnd(order.totalAmountTnd)}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs font-bold px-2.5 py-1 rounded-md border whitespace-nowrap"
                        style={{
                          color: statusMeta.color,
                          backgroundColor: statusMeta.bg,
                          borderColor: statusMeta.border,
                        }}
                      >
                        {statusMeta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickStatusChange(order.id, OrderStatus.CONFIRMED)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        أكد
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectOrder(order.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#0F1F1A]/15 hover:bg-[#0F1F1A]/5 text-xs font-semibold text-[#0F1F1A] cursor-pointer whitespace-nowrap"
                      >
                        التفاصيل
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent WhatsApp Conversations */}
        <section className="lg:col-span-5 bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0F1F1A]/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#00A651]" />
              <h3 className="font-display font-bold text-base text-[#0F1F1A]">
                محادثات واتساب الأخيرة
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('whatsapp')}
              className="text-xs font-semibold text-[#00A651] hover:underline whitespace-nowrap cursor-pointer"
            >
              فتح المحادثات
            </button>
          </div>

          {recentConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#0F1F1A]/60">
              لا توجد محادثات واتساب بعد.
            </div>
          ) : (
            <div className="divide-y divide-[#0F1F1A]/10">
              {recentConversations.map((thread) => {
                const statusMeta = ORDER_STATUS_META[thread.orderStatus];
                return (
                  <button
                    key={thread.orderId}
                    type="button"
                    onClick={() => onSelectConversation(thread.orderId)}
                    className="w-full text-right p-4 hover:bg-[#F6FBF7]/70 transition-colors cursor-pointer block"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-sm text-[#0F1F1A] truncate">
                        {thread.customer.name}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#0F1F1A]/55 shrink-0">
                        {thread.lastMessage ? formatTimeOnlyAr(thread.lastMessage.createdAt) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#0F1F1A]/75 line-clamp-2 leading-relaxed">
                      {thread.lastMessage?.body || 'بدأت المحادثة'}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#0F1F1A]/60">
                      <span className="font-mono-num">#{thread.orderCode}</span>
                      <span className="font-semibold" style={{ color: statusMeta.color }}>
                        {statusMeta.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
