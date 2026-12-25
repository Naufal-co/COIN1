import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Category, Transaction } from '../types';
import { formatCompactRupiah, formatMonthLabel, formatRupiah } from '../utils/format';
import { HollySprig } from './FestiveDecor';

interface ReportsViewProps {
  monthTransactions: Transaction[];
  prevMonthExpense: number;
  prevMonthLabel: string;
  categories: Category[];
  budgets: Record<string, number>;
  currentYear: number;
  currentMonthIndex: number;
  hideBalances: boolean;
  onShiftMonth: (delta: number) => void;
  onOpenBudgetEditor: () => void;
}

const DONUT_COLORS = ['#0e6b4f', '#1b72a8', '#2aa37b', '#48a4db', '#0b4f3a', '#7cc2eb'];

export function ReportsView({
  monthTransactions,
  prevMonthExpense,
  prevMonthLabel,
  categories,
  budgets,
  currentYear,
  currentMonthIndex,
  hideBalances,
  onShiftMonth,
  onOpenBudgetEditor,
}: ReportsViewProps) {
  const [selectedWeek, setSelectedWeek] = useState<number>(3);
  const [chartTab, setChartTab] = useState<'weekly' | 'donut'>('weekly');
  const [activeSliceId, setActiveSliceId] = useState<string | null>(null);

  const monthIncome = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
    [monthTransactions]
  );

  const monthExpense = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    [monthTransactions]
  );

  const pctChange = useMemo(() => {
    if (prevMonthExpense <= 0) return monthExpense > 0 ? 100 : 0;
    return Math.round(((monthExpense - prevMonthExpense) / prevMonthExpense) * 100);
  }, [monthExpense, prevMonthExpense]);

  const weeklyTotals = useMemo(() => {
    const buckets = [
      { label: '1–7', total: 0 },
      { label: '8–14', total: 0 },
      { label: '15–21', total: 0 },
      { label: '22–31', total: 0 },
    ];
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      const day = Number(tx.dateTime.split('T')[0].split('-')[2]);
      if (day <= 7) buckets[0].total += tx.amount;
      else if (day <= 14) buckets[1].total += tx.amount;
      else if (day <= 21) buckets[2].total += tx.amount;
      else buckets[3].total += tx.amount;
    }
    return buckets;
  }, [monthTransactions]);

  const maxWeekly = useMemo(
    () => Math.max(1, ...weeklyTotals.map((w) => w.total)),
    [weeklyTotals]
  );

  const categoryExpenses = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      map[tx.categoryId] = (map[tx.categoryId] ?? 0) + tx.amount;
    }
    return map;
  }, [monthTransactions]);

  const donutData = useMemo(() => {
    const items = categories
      .filter((c) => c.type === 'expense' && (categoryExpenses[c.id] ?? 0) > 0)
      .map((c) => ({
        id: c.id,
        name: c.name,
        amount: categoryExpenses[c.id] ?? 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const total = items.reduce((s, i) => s + i.amount, 0) || 1;
    let cumulative = 0;
    return items.map((item, idx) => {
      const fraction = item.amount / total;
      const start = cumulative;
      cumulative += fraction;
      return {
        ...item,
        fraction,
        pct: Math.round(fraction * 100),
        start,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
      };
    });
  }, [categories, categoryExpenses]);

  const activeSlice = useMemo(
    () => donutData.find((d) => d.id === activeSliceId) ?? donutData[0] ?? null,
    [donutData, activeSliceId]
  );

  const budgetedCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense' && (c.budgeted || (budgets[c.id] ?? 0) > 0)),
    [categories, budgets]
  );

  const unbudgetedExpenseCats = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.type === 'expense' &&
          !budgetedCategories.some((b) => b.id === c.id) &&
          (categoryExpenses[c.id] ?? 0) > 0
      ),
    [categories, budgetedCategories, categoryExpenses]
  );

  const isIncrease = pctChange > 0;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-6">
      {/* Header + Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Laporan
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Ringkasan arus kas dan grafik interaktif bulanan
          </p>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl border p-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            className="h-9 w-9 rounded-lg flex items-center justify-center transition-colors hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span
            className="min-w-[128px] text-center text-sm font-medium whitespace-nowrap"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatMonthLabel(currentYear, currentMonthIndex)}
          </span>
          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            className="h-9 w-9 rounded-lg flex items-center justify-center transition-colors hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Summary Pair */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          className="rounded-2xl border p-5 space-y-1 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Pemasukan
          </div>
          <div
            className="font-display text-xl sm:text-2xl font-semibold tabular-nums truncate"
            style={{ color: 'var(--income)' }}
          >
            {hideBalances ? 'Rp •••••' : formatRupiah(monthIncome)}
          </div>
        </div>

        <div
          className="rounded-2xl border p-5 space-y-1 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Pengeluaran
          </div>
          <div
            className="font-display text-xl sm:text-2xl font-semibold tabular-nums truncate"
            style={{ color: 'var(--expense)' }}
          >
            {hideBalances ? 'Rp •••••' : formatRupiah(monthExpense)}
          </div>
        </div>
      </div>

      {/* Comparison Callout Banner */}
      <div
        className="rounded-2xl border p-4 flex items-center gap-3.5"
        style={{
          backgroundColor: isIncrease ? 'var(--warning-bg)' : 'var(--income-soft)',
          borderColor: isIncrease ? 'var(--warning-border)' : 'var(--border-hairline)',
        }}
      >
        <div
          className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center"
          style={{
            backgroundColor: isIncrease ? 'var(--accent-secondary)' : 'var(--income)',
            color: '#ffffff',
          }}
        >
          {isIncrease ? <ArrowUp className="h-5 w-5" /> : <ArrowDown className="h-5 w-5" />}
        </div>

        <div className="min-w-0">
          <div
            className="text-sm font-semibold"
            style={{ color: isIncrease ? 'var(--warning-text)' : 'var(--income)' }}
          >
            {pctChange === 0
              ? 'Pengeluaran stabil'
              : `Pengeluaran ${isIncrease ? 'naik' : 'turun'} ${Math.abs(pctChange)}%`}
          </div>
          <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            dibanding {prevMonthLabel} ({hideBalances ? 'Rp •••••' : formatRupiah(prevMonthExpense)})
          </div>
        </div>
      </div>

      {/* Desktop 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Chart Card (Weekly Bar / Donut Toggle) */}
        <section
          className="lg:col-span-6 rounded-2xl border p-5 sm:p-6 space-y-5 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HollySprig className="h-5 w-7 shrink-0" />
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {chartTab === 'weekly' ? 'Pengeluaran mingguan' : 'Distribusi kategori'}
              </h2>
            </div>

            <div
              className="flex items-center gap-1 p-1 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={() => setChartTab('weekly')}
                className="h-8 px-3 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor: chartTab === 'weekly' ? 'var(--accent-primary)' : 'transparent',
                  color: chartTab === 'weekly' ? '#ffffff' : 'var(--text-muted)',
                }}
              >
                Mingguan
              </button>
              <button
                type="button"
                onClick={() => setChartTab('donut')}
                className="h-8 px-3 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor: chartTab === 'donut' ? 'var(--accent-secondary)' : 'transparent',
                  color: chartTab === 'donut' ? '#ffffff' : 'var(--text-muted)',
                }}
              >
                Kategori
              </button>
            </div>
          </div>

          {chartTab === 'weekly' ? (
            <div className="space-y-4">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Tanggal {weeklyTotals[selectedWeek].label}:{' '}
                <span className="font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                  {hideBalances ? '••••' : formatRupiah(weeklyTotals[selectedWeek].total)}
                </span>
              </p>

              <div className="grid grid-cols-4 gap-3 sm:gap-4 items-end h-[200px] pt-4">
                {weeklyTotals.map((week, idx) => {
                  const isPeak = week.total > 0 && week.total === maxWeekly;
                  const isSelected = idx === selectedWeek;
                  const barPct =
                    week.total > 0 ? Math.max(12, Math.round((week.total / maxWeekly) * 100)) : 4;

                  return (
                    <button
                      key={week.label}
                      type="button"
                      onClick={() => setSelectedWeek(idx)}
                      className="h-full flex flex-col items-center justify-end gap-2 group transition-transform active:scale-95"
                    >
                      <span
                        className="text-xs font-semibold tabular-nums whitespace-nowrap"
                        style={{
                          color: isPeak || isSelected ? 'var(--accent-primary)' : 'var(--text-muted)',
                        }}
                      >
                        {hideBalances ? '••' : formatCompactRupiah(week.total, false)}
                      </span>

                      <div className="w-full flex-1 flex items-end">
                        <div
                          className="w-full rounded-xl transition-all duration-300"
                          style={{
                            height: `${barPct}%`,
                            background: isPeak
                              ? 'linear-gradient(180deg, var(--accent-secondary-bright), var(--accent-primary))'
                              : isSelected && week.total > 0
                                ? 'var(--accent-secondary)'
                                : week.total > 0
                                  ? 'var(--bg-surface-muted)'
                                  : 'var(--border-hairline)',
                            boxShadow: isPeak ? '0 8px 20px -8px rgba(14, 107, 79, 0.35)' : 'none',
                          }}
                        />
                      </div>

                      <span
                        className="text-xs font-medium tabular-nums"
                        style={{ color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)' }}
                      >
                        {week.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : donutData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Belum ada pengeluaran bulan ini.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
              <div className="relative h-44 w-44 shrink-0">
                <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="var(--bg-surface-muted)"
                    strokeWidth="22"
                  />
                  {donutData.map((slice) => {
                    const dash = slice.fraction * circumference;
                    const offset = -slice.start * circumference;
                    const active = activeSlice?.id === slice.id;
                    return (
                      <circle
                        key={slice.id}
                        cx="80"
                        cy="80"
                        r={radius}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={active ? 26 : 21}
                        strokeDasharray={`${Math.max(4, dash - 2)} ${circumference}`}
                        strokeDashoffset={offset}
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setActiveSliceId(slice.id)}
                        onClick={() => setActiveSliceId(slice.id)}
                      />
                    );
                  })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-[11px] truncate max-w-full" style={{ color: 'var(--text-muted)' }}>
                    {activeSlice?.name ?? 'Total'}
                  </span>
                  <span
                    className="font-display text-lg font-semibold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {activeSlice ? `${activeSlice.pct}%` : '0%'}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                {donutData.map((slice) => {
                  const active = activeSlice?.id === slice.id;
                  return (
                    <button
                      key={slice.id}
                      type="button"
                      onClick={() => setActiveSliceId(slice.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-colors text-left"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface-elevated)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                          {slice.name}
                        </span>
                      </div>
                      <span className="text-xs font-semibold tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {hideBalances ? '••••' : formatCompactRupiah(slice.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Category Budget Breakdown */}
        <section
          className="lg:col-span-6 rounded-2xl border p-5 sm:p-6 space-y-5 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Budget per kategori
            </h2>
            <button
              type="button"
              onClick={onOpenBudgetEditor}
              className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap hover:underline"
              style={{ color: 'var(--accent-secondary)' }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Atur budget</span>
            </button>
          </div>

          <div className="space-y-4">
            {budgetedCategories.map((cat) => {
              const spent = categoryExpenses[cat.id] ?? 0;
              const limit = budgets[cat.id] ?? 0;
              const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
              const over = limit > 0 && spent > limit;

              return (
                <div key={cat.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {cat.name}
                    </span>
                    <span className="tabular-nums whitespace-nowrap shrink-0 text-xs sm:text-sm">
                      <span
                        className="font-semibold"
                        style={{ color: over ? 'var(--accent-secondary)' : 'var(--text-primary)' }}
                      >
                        {hideBalances ? '••' : formatCompactRupiah(spent, false)}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {' '}
                        / {hideBalances ? '••' : formatCompactRupiah(limit, false)}
                      </span>
                    </span>
                  </div>

                  <div
                    className="h-2.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-transform duration-300 origin-left"
                      style={{
                        width: '100%',
                        transform: `scaleX(${spent > 0 ? Math.max(0.02, pct / 100) : 0})`,
                        background: over
                          ? 'var(--accent-secondary)'
                          : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary-bright))',
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {unbudgetedExpenseCats.map((cat) => {
              const spent = categoryExpenses[cat.id] ?? 0;
              const sharePct = monthExpense > 0 ? Math.max(1, Math.round((spent / monthExpense) * 100)) : 0;

              return (
                <div
                  key={cat.id}
                  className="pt-3 border-t space-y-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {cat.name}
                    </span>
                    <span className="tabular-nums whitespace-nowrap shrink-0 text-xs sm:text-sm">
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {hideBalances ? '••••' : formatRupiah(spent)}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}> · {sharePct}%</span>
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-transform duration-300 origin-left"
                      style={{
                        width: '100%',
                        transform: `scaleX(${Math.max(0.02, sharePct / 100)})`,
                        backgroundColor: 'var(--accent-secondary)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
