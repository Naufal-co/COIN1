import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Category, Transaction, TransactionType, Wallet } from '../types';
import { formatMonthLabel, formatRupiah, formatShortDateHeader, formatTime } from '../utils/format';
import { CategoryIcon } from './Icons';

interface HistoryViewProps {
  transactions: Transaction[];
  categories: Category[];
  wallets: Wallet[];
  currentYear: number;
  currentMonthIndex: number;
  hideBalances: boolean;
  onShiftMonth: (delta: number) => void;
  onSelectTransaction: (tx: Transaction) => void;
}

type FilterType = 'all' | TransactionType;

const FILTER_OPTIONS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'expense', label: 'Pengeluaran' },
  { id: 'income', label: 'Pemasukan' },
  { id: 'transfer', label: 'Transfer' },
];

export function HistoryView({
  transactions,
  categories,
  wallets,
  currentYear,
  currentMonthIndex,
  hideBalances,
  onShiftMonth,
  onSelectTransaction,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );
  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.id, w])),
    [wallets]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...transactions]
      .filter((tx) => (filterType === 'all' ? true : tx.type === filterType))
      .filter((tx) => {
        if (!q) return true;
        const cat = categoryMap[tx.categoryId]?.name.toLowerCase() ?? '';
        const wal = walletMap[tx.walletId]?.name.toLowerCase() ?? '';
        const toWal = tx.toWalletId ? walletMap[tx.toWalletId]?.name.toLowerCase() ?? '' : '';
        return (
          tx.title.toLowerCase().includes(q) ||
          cat.includes(q) ||
          wal.includes(q) ||
          toWal.includes(q) ||
          (tx.note?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.dateTime.localeCompare(a.dateTime));
  }, [transactions, filterType, query, categoryMap, walletMap]);

  const groups = useMemo(() => {
    const map = new Map<string, { date: string; items: Transaction[]; net: number }>();
    for (const tx of filtered) {
      const date = tx.dateTime.split('T')[0];
      if (!map.has(date)) {
        map.set(date, { date, items: [], net: 0 });
      }
      const g = map.get(date)!;
      g.items.push(tx);
      if (tx.type === 'expense') g.net -= tx.amount;
      if (tx.type === 'income') g.net += tx.amount;
    }
    return Array.from(map.values());
  }, [filtered]);

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header + Month Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Riwayat
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {filtered.length} catatan transaksi ditampilkan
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

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div
          className="relative flex-1 flex items-center rounded-xl border px-3.5 h-11"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <Search className="h-4 w-4 shrink-0 mr-2.5" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari catatan, kategori, dompet"
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-70"
            style={{ color: 'var(--text-primary)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="h-8 w-8 flex items-center justify-center"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl border overflow-x-auto"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filterType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterType(opt.id)}
                className="h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-gold-soft)' : 'transparent',
                  color: active ? 'var(--accent-gold-bright)' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Transaction Feed */}
      {groups.length === 0 ? (
        <div
          className="rounded-2xl border p-10 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Tidak ada transaksi ditemukan
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Coba ganti bulan atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.date} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {formatShortDateHeader(group.date)}
                </h2>
                <span
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: group.net < 0 ? 'var(--expense)' : 'var(--income)' }}
                >
                  {hideBalances ? '••••' : formatRupiah(group.net, { sign: true })}
                </span>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {group.items.map((tx) => {
                  const cat = categoryMap[tx.categoryId];
                  const wal = walletMap[tx.walletId];
                  const toWal = tx.toWalletId ? walletMap[tx.toWalletId] : undefined;
                  const isIncome = tx.type === 'income';
                  const isTransfer = tx.type === 'transfer';

                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onSelectTransaction(tx)}
                      className="w-full min-h-[68px] px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors hover:opacity-90"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <span
                        className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center"
                        style={{
                          backgroundColor: isIncome
                            ? 'var(--income-soft)'
                            : isTransfer
                              ? 'var(--accent-gold-soft)'
                              : 'var(--expense-soft)',
                          color: isIncome
                            ? 'var(--income)'
                            : isTransfer
                              ? 'var(--accent-gold)'
                              : 'var(--expense)',
                        }}
                      >
                        <CategoryIcon icon={cat?.icon ?? 'more'} className="h-[18px] w-[18px]" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div
                          className="text-sm font-medium truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {tx.title}
                        </div>
                        <div
                          className="text-xs mt-0.5 truncate flex items-center gap-1.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span className="tabular-nums">{formatTime(tx.dateTime)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{isTransfer ? 'Transfer' : cat?.name ?? 'Lainnya'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {isTransfer && toWal ? `${wal?.name ?? '-'} → ${toWal.name}` : wal?.name ?? '-'}
                          </span>
                        </div>
                      </div>

                      <div
                        className="text-sm sm:text-[15px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                        style={{
                          color: isIncome
                            ? 'var(--income)'
                            : isTransfer
                              ? 'var(--accent-gold)'
                              : 'var(--expense)',
                        }}
                      >
                        {hideBalances
                          ? '••••'
                          : isIncome
                            ? `+ ${formatRupiah(tx.amount, { bare: true })}`
                            : isTransfer
                              ? formatRupiah(tx.amount, { bare: true })
                              : `– ${formatRupiah(tx.amount, { bare: true })}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
