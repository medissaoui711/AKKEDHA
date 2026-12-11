import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type { RolePermissionMatrix } from '../../shared/types.ts';
import type { CustomerWithOrders } from '../lib/api.ts';
import { formatDateTimeAr, formatTnd, ORDER_STATUS_META } from '../lib/format.ts';

interface CustomersScreenProps {
  customers: CustomerWithOrders[];
  permissions: RolePermissionMatrix;
  onSelectOrder: (orderId: string) => void;
  onSoftDeleteCustomer: (customerId: string) => Promise<void>;
}

export function CustomersScreen({
  customers,
  permissions,
  onSelectOrder,
  onSoftDeleteCustomer,
}: CustomersScreenProps) {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const handleConfirmDelete = async (id: string) => {
    setDeleting(true);
    try {
      await onSoftDeleteCustomer(id);
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  const getRateLabel = (c: CustomerWithOrders) => {
    if (c.isHighCancellationRisk) {
      return { text: 'نسبة إلغاء مرتفعة', color: '#E30613' };
    }
    if (c.confirmationRate >= 80) {
      return { text: 'نسبة تأكيد عالية', color: '#00A651' };
    }
    return { text: 'نسبة تأكيد متوسطة', color: '#F59E0B' };
  };

  return (
    <div className="space-y-5">
      {/* Search & Business Rules */}
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#0F1F1A]/45 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم الزبون أو رقم الهاتف أو المدينة..."
            className="w-full min-h-[42px] pr-10 pl-3 py-2 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651]"
          />
        </div>
        <div className="text-xs text-[#0F1F1A]/70 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#00A651] shrink-0" />
          <span>إجمالي العملاء المحفوظين: {customers.length}</span>
        </div>
      </div>

      {/* Customer Cards List */}
      <div className="space-y-3">
        {filtered.map((customer) => {
          const rate = getRateLabel(customer);
          const isExpanded = expandedId === customer.id;
          return (
            <div
              key={customer.id}
              className="bg-white border border-[#0F1F1A]/10 rounded-xl overflow-hidden"
            >
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-base text-[#0F1F1A]">
                      {customer.name}
                    </h3>
                    {customer.isHighCancellationRisk && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E30613]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>تنبيه قبل الشحن</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#0F1F1A]/65 flex flex-wrap items-center gap-2">
                    <span className="font-mono-num" dir="ltr">
                      {customer.phone}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{customer.city}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <div className="text-right sm:text-left">
                    <div className="font-mono-num font-extrabold text-sm text-[#0F1F1A]">
                      {customer.totalOrders} طلبات ({customer.confirmedOrders} مؤكد ·{' '}
                      {customer.cancelledOrders} ملغى)
                    </div>
                    <div className="text-xs font-bold mt-0.5" style={{ color: rate.color }}>
                      {rate.text} ({customer.confirmationRate}%)
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : customer.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#0F1F1A]/15 bg-[#F6FBF7] hover:bg-[#0F1F1A]/5 text-xs font-bold text-[#0F1F1A] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>الطلبات المرتبطة</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {permissions.canSoftDeleteCustomer && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(customer.id)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#E30613]/25 text-[#E30613] hover:bg-[#E30613]/10 cursor-pointer"
                        title="أرشفة الزبون بإذن التاجر"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Delete Confirmation Gate */}
              {confirmDeleteId === customer.id && (
                <div className="px-5 py-3 bg-[#E30613]/10 border-t border-[#E30613]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#E30613]">
                    تأكيد أرشفة بيانات الزبون "{customer.name}"؟ (لا تحذف البيانات بدون إذن التاجر — تبقى الطلبات محفوظة في السجل)
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => handleConfirmDelete(customer.id)}
                      className="px-3 py-1.5 rounded bg-[#E30613] text-white text-xs font-bold cursor-pointer"
                    >
                      تأكيد الأرشفة
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1.5 rounded bg-white text-xs font-semibold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {/* Expanded Linked Orders */}
              {isExpanded && (
                <div className="border-t border-[#0F1F1A]/10 bg-[#F6FBF7]/60 p-4 space-y-2">
                  <div className="text-xs font-bold text-[#0F1F1A]/70 mb-2">
                    سجل الطلبات المرتبط بـ {customer.name}:
                  </div>
                  {customer.orders.length === 0 ? (
                    <p className="text-xs text-[#0F1F1A]/55">لا توجد طلبات مسجلة.</p>
                  ) : (
                    <div className="divide-y divide-[#0F1F1A]/10 bg-white rounded-lg border border-[#0F1F1A]/10">
                      {customer.orders.map((ord) => {
                        const meta = ORDER_STATUS_META[ord.status];
                        return (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => onSelectOrder(ord.id)}
                            className="w-full text-right p-3 hover:bg-[#F6FBF7] flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div>
                              <span className="font-mono-num text-xs font-bold text-[#0F1F1A]">
                                #{ord.orderCode}
                              </span>
                              <span className="text-xs text-[#0F1F1A]/75 mr-2">
                                {ord.productName}
                              </span>
                              <div className="text-[11px] text-[#0F1F1A]/55 mt-0.5">
                                {formatDateTimeAr(ord.createdAt)}
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono-num text-xs font-bold text-[#0F1F1A]">
                                {formatTnd(ord.totalAmountTnd)}
                              </span>
                              <span
                                className="text-[11px] font-bold px-2 py-0.5 rounded border"
                                style={{
                                  color: meta.color,
                                  backgroundColor: meta.bg,
                                  borderColor: meta.border,
                                }}
                              >
                                {meta.label}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Business Rules Footer Card from Screen 5 PDF */}
      <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 space-y-2">
        <h3 className="font-display font-bold text-sm text-[#0F1F1A]">قاعدة العمل</h3>
        <ul className="text-xs text-[#0F1F1A]/75 space-y-1.5 list-disc list-inside">
          <li>الزبون الذي يلغي كثيراً يظهر له تنبيه واضح قبل الشحن</li>
          <li>سجل كل زبون يبقى مرتبطاً بكل طلباته</li>
          <li>لا تُحذف بيانات الزبون بدون إذن التاجر (استعمال Soft Delete للأرشفة الآمنة)</li>
        </ul>
      </div>
    </div>
  );
}
