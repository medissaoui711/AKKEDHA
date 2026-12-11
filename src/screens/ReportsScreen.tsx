import { AlertTriangle, CheckCircle2, Download, ShieldAlert } from 'lucide-react';
import type { ReportsSummary } from '../../shared/types.ts';
import { formatTnd } from '../lib/format.ts';

interface ReportsScreenProps {
  reports: ReportsSummary;
}

export function ReportsScreen({ reports }: ReportsScreenProps) {
  const {
    confirmedThisWeek,
    cancelledThisWeek,
    savedThisWeekTnd,
    confirmationRatePercent,
    dailyBreakdown,
    highCancellationDays,
  } = reports;

  const maxDayTotal = Math.max(
    1,
    ...dailyBreakdown.map((d) => d.confirmedCount + d.cancelledCount),
  );

  const handleExportCsv = () => {
    const header = ['اليوم', 'التاريخ', 'مؤكد', 'ملغى', 'المبلغ الموفر (ت.د)', 'تنبيه إلغاء مرتفع'];
    const rows = dailyBreakdown.map((d) => [
      d.dayLabelAr,
      d.date,
      String(d.confirmedCount),
      String(d.cancelledCount),
      String(d.savedAmountTnd),
      d.highCancellationAlert ? 'نعم' : 'لا',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `akkedha-weekly-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#0F1F1A]/70">
          أرقام واضحة بلا رسوم معقدة · المبلغ الموفر هذا الأسبوع:{' '}
          <span className="font-mono-num font-bold text-[#00A651]">
            {formatTnd(savedThisWeekTnd)}
          </span>
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          className="self-start sm:self-auto min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#0F1F1A]/15 bg-white hover:bg-[#F6FBF7] text-xs font-bold text-[#0F1F1A] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#00A651]" />
          <span>تصدير التقرير (CSV)</span>
        </button>
      </div>

      {/* 3 Focused KPIs as specified in Screen 8 PDF */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5">
          <div className="text-xs font-semibold text-[#0F1F1A]/70 mb-2">مؤكد هذا الأسبوع</div>
          <div className="font-display font-extrabold text-3xl font-mono-num text-[#00A651]">
            {confirmedThisWeek}
          </div>
          <div className="text-[11px] text-[#0F1F1A]/55 mt-1">طلب مؤكد قبل الشحن</div>
        </div>

        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5">
          <div className="text-xs font-semibold text-[#0F1F1A]/70 mb-2">ملغي هذا الأسبوع</div>
          <div className="font-display font-extrabold text-3xl font-mono-num text-[#E30613]">
            {cancelledThisWeek}
          </div>
          <div className="text-[11px] text-[#0F1F1A]/55 mt-1">
            تم توفير {formatTnd(savedThisWeekTnd)} من الشحن المرتجع
          </div>
        </div>

        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5">
          <div className="text-xs font-semibold text-[#0F1F1A]/70 mb-2">معدل التأكيد</div>
          <div className="font-display font-extrabold text-3xl font-mono-num text-[#00A651]">
            {confirmationRatePercent}%
          </div>
          <div className="text-[11px] text-[#0F1F1A]/55 mt-1">نسبة النجاح الأسبوعية</div>
        </div>
      </section>

      {/* High Cancellation Alert Banner */}
      {highCancellationDays.length > 0 && (
        <div className="p-4 rounded-xl bg-[#E30613]/10 border border-[#E30613]/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E30613] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-[#E30613]">
              تنبيه للتاجر: ارتفاع نسبة الإلغاء في{' '}
              {highCancellationDays.map((d) => d.dayLabelAr).join('، ')}
            </div>
            <p className="text-xs text-[#0F1F1A]/80 mt-0.5">
              تجاوزت نسبة الإلغاء الحد المعتاد (28%+). يُنصح بمراجعة مصدر الإعلانات أو تفعيل رسالة
              التذكير الثانية مبكراً في هذه الأيام.
            </p>
          </div>
        </div>
      )}

      {/* 7-Day Confirmed vs Cancelled Horizontal Bar Chart */}
      <section className="bg-white border border-[#0F1F1A]/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base text-[#0F1F1A]">
            مؤكد مقابل ملغى · آخر سبعة أيام
          </h2>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-[#00A651]">
              <span className="w-3 h-3 rounded-sm bg-[#00A651] inline-block" />
              <span>مؤكد</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#E30613]">
              <span className="w-3 h-3 rounded-sm bg-[#E30613] inline-block" />
              <span>ملغى</span>
            </span>
          </div>
        </div>

        <div className="space-y-3.5">
          {dailyBreakdown.map((day) => {
            const confirmedWidth = (day.confirmedCount / maxDayTotal) * 100;
            const cancelledWidth = (day.cancelledCount / maxDayTotal) * 100;
            return (
              <div key={day.id} className="grid grid-cols-12 items-center gap-3">
                <div className="col-span-3 sm:col-span-2 flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-[#0F1F1A]">
                    {day.dayLabelAr}
                  </span>
                  {day.highCancellationAlert && (
                    <span title="يوم فيه إلغاء مرتفع" className="inline-flex">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#E30613] shrink-0" />
                    </span>
                  )}
                </div>

                <div className="col-span-6 sm:col-span-8 flex items-center gap-1.5 h-7">
                  <div
                    className="h-full rounded bg-[#00A651] transition-all"
                    style={{ width: `${Math.max(4, confirmedWidth)}%` }}
                    title={`مؤكد: ${day.confirmedCount}`}
                  />
                  {day.cancelledCount > 0 && (
                    <div
                      className="h-full rounded bg-[#E30613] transition-all"
                      style={{ width: `${Math.max(3, cancelledWidth)}%` }}
                      title={`ملغى: ${day.cancelledCount}`}
                    />
                  )}
                </div>

                <div className="col-span-3 sm:col-span-2 text-left font-mono-num text-xs font-bold whitespace-nowrap">
                  <span className="text-[#00A651]">{day.confirmedCount}</span>
                  <span className="text-[#0F1F1A]/35 mx-1">/</span>
                  <span className="text-[#E30613]">{day.cancelledCount}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Outcome Banner matching Screen 8 PDF */}
      <div className="rounded-xl bg-[#00A651] text-white p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="font-display font-bold text-sm sm:text-base">
            النتيجة المطلوبة: تاجر يفهم كل شيء في عشر ثوانٍ ويحمي هامش ربحه قبل الشحن
          </span>
        </div>
        <span className="font-mono-num text-sm font-extrabold whitespace-nowrap shrink-0">
          +{formatTnd(savedThisWeekTnd)} موفرة
        </span>
      </div>
    </div>
  );
}
