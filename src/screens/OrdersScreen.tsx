import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Search } from 'lucide-react';
import { OrderStatus, type OrderWithRelations } from '../../shared/types.ts';
import { formatDateTimeAr, formatElapsedAr, formatTnd, ORDER_STATUS_META } from '../lib/format.ts';

interface OrdersScreenProps {
  orders: OrderWithRelations[];
  onSelectOrder: (orderId: string) => void;
  onCreateNewOrder: () => void;
}

type FilterOption = 'ALL' | OrderStatus;

export function OrdersScreen({
  orders,
  onSelectOrder,
  onCreateNewOrder,
}: OrdersScreenProps) {
  const [statusFilter, setStatusFilter] = useState<FilterOption>('ALL');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest'>('oldest');

  // Exact quick filter buttons order & colors from Screen 2 PDF:
  // الكل (#0F1F1A) | بانتظار التأكيد (#F59E0B) | مؤكدة (#00A651) | ملغاة (#E30613) | يحتاج مكالمة (#0F1F1A)
  const filterTabs: Array<{ id: FilterOption; label: string; activeBg: string }> = [
    { id: 'ALL', label: 'الكل', activeBg: '#0F1F1A' },
    { id: OrderStatus.PENDING_CONFIRMATION, label: 'بانتظار التأكيد', activeBg: '#F59E0B' },
    { id: OrderStatus.CONFIRMED, label: 'مؤكدة', activeBg: '#00A651' },
    { id: OrderStatus.CANCELLED, label: 'ملغاة', activeBg: '#E30613' },
    { id: OrderStatus.NEEDS_CALL, label: 'يحتاج مكالمة', activeBg: '#0F1F1A' },
  ];

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      ALL: orders.length,
      [OrderStatus.PENDING_CONFIRMATION]: 0,
      [OrderStatus.CONFIRMED]: 0,
      [OrderStatus.CANCELLED]: 0,
      [OrderStatus.NEEDS_CALL]: 0,
    };
    for (const o of orders) {
      map[o.status] += 1;
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        if (!q) return true;
        return (
          o.customer.name.toLowerCase().includes(q) ||
          o.orderCode.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q) ||
          o.productName.toLowerCase().includes(q) ||
          o.customer.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortOrder === 'oldest'
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      );
  }, [orders, statusFilter, search, sortOrder]);

  return (
    <div className="space-y-5">
      {/* Quick Filters & Search */}
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base text-[#0F1F1A]">فلاتر سريعة</h2>
          <div className="flex items-center gap-2 text-xs text-[#0F1F1A]/65">
            <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>قاعدة الترتيب: الأقدم أولاً لأن الأقدم أقرب للإلغاء</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 border ${
                  isActive
                    ? 'text-white border-transparent'
                    : 'bg-[#F6FBF7] text-[#0F1F1A] border-[#0F1F1A]/15 hover:bg-[#0F1F1A]/5'
                }`}
                style={isActive ? { backgroundColor: tab.activeBg } : undefined}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-[#0F1F1A]/70'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#0F1F1A]/45 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم الزبون أو رقم الطلب أو المدينة..."
              className="w-full min-h-[42px] pr-10 pl-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] placeholder:text-[#0F1F1A]/45 focus:outline-none focus:border-[#00A651]"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'oldest' | 'newest')}
            aria-label="ترتيب الطلبات"
            className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651] cursor-pointer"
          >
            <option value="oldest">الترتيب: الأقدم أولاً (موصى به)</option>
            <option value="newest">الترتيب: الأحدث أولاً</option>
          </select>
        </div>
      </div>

      {/* Orders List (Mobile Cards + Desktop Table) */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-10 text-center">
          <p className="font-display font-bold text-base text-[#0F1F1A]">
            لا توجد طلبات مطابقة للبحث الحالي
          </p>
          <p className="text-xs text-[#0F1F1A]/60 mt-1 mb-4">
            جرب تغيير الفلتر أو إضافة طلب جديد للبدء.
          </p>
          <button
            type="button"
            onClick={onCreateNewOrder}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00A651] text-white text-xs font-bold cursor-pointer"
          >
            إضافة طلب جديد
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#F6FBF7] border-b border-[#0F1F1A]/10 text-xs font-bold text-[#0F1F1A]/70">
                  <th className="py-3 px-4">رقم الطلب</th>
                  <th className="py-3 px-4">الزبون</th>
                  <th className="py-3 px-4">المنتج</th>
                  <th className="py-3 px-4">المدينة</th>
                  <th className="py-3 px-4">المبلغ</th>
                  <th className="py-3 px-4">التوقيت</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F1F1A]/10 text-sm">
                {filteredOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order.id)}
                      className="hover:bg-[#F6FBF7]/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-mono-num font-bold text-xs text-[#0F1F1A] whitespace-nowrap">
                        #{order.orderCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F1F1A] flex items-center gap-1.5">
                          <span>{order.customer.name}</span>
                          {order.customer.isHighCancellationRisk && (
                            <span title="زبون كثير الإلغاء" className="inline-flex">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#E30613] shrink-0" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#0F1F1A]/55" dir="ltr">
                          {order.customer.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#0F1F1A]/85 max-w-[220px] truncate">
                        {order.productName}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#0F1F1A]/80 whitespace-nowrap">
                        {order.city}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num font-bold text-[#0F1F1A] whitespace-nowrap">
                        {formatTnd(order.totalAmountTnd)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#0F1F1A]/65 whitespace-nowrap">
                        <div>{formatElapsedAr(order.createdAt)}</div>
                        <div className="text-[10px] opacity-75">
                          {formatDateTimeAr(order.createdAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="inline-block text-xs font-bold px-2.5 py-1 rounded-md border"
                          style={{
                            color: statusMeta.color,
                            backgroundColor: statusMeta.bg,
                            borderColor: statusMeta.border,
                          }}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-[#0F1F1A]/10">
            {filteredOrders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className="w-full text-right p-4 hover:bg-[#F6FBF7]/70 transition-colors cursor-pointer block"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono-num text-xs font-bold text-[#0F1F1A]">
                      #{order.orderCode}
                    </span>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded border"
                      style={{
                        color: statusMeta.color,
                        backgroundColor: statusMeta.bg,
                        borderColor: statusMeta.border,
                      }}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0F1F1A] flex items-center gap-1.5">
                      <span>{order.customer.name}</span>
                      {order.customer.isHighCancellationRisk && (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#E30613]" />
                      )}
                    </span>
                    <span className="font-mono-num font-bold text-sm text-[#00A651]">
                      {formatTnd(order.totalAmountTnd)}
                    </span>
                  </div>
                  <div className="text-xs text-[#0F1F1A]/70 mt-1 truncate">
                    {order.productName} · {order.city} · {formatElapsedAr(order.createdAt)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
