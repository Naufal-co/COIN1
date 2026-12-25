import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Moon,
  Plus,
  RotateCw,
  Snowflake,
  Sun,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { Category, ThemeMode, Transaction, Wallet } from '../types';
import {
  formatCompactRupiah,
  formatMonthLabel,
  formatRupiah,
  formatShortDateHeader,
  formatTime,
  getDaysUntilChristmasLabel,
  maskValue,
} from '../utils/format';
import { CoinkuEmblem, HollySprig, InteractiveFairyGarland } from './FestiveDecor';
import { CategoryIcon, WalletIconView } from './Icons';

interface HomeViewProps {
  userName: string;
  wallets: Wallet[];
  walletBalances: Record<string, number>;
  totalBalance: number;
  categories: Category[];
  monthTransactions: Transaction[];
  monthIncome: number;
  monthExpense: number;
  budgetedExpense: number;
  totalBudget: number;
  currentYear: number;
  currentMonthIndex: number;
  hideBalances: boolean;
  themeMode: ThemeMode;
  snowEnabled: boolean;
  lightsOn: boolean;
  onToggleHide: () => void;
  onToggleTheme: () => void;
  onToggleSnow: () => void;
  onOpenAllHistory: () => void;
  onOpenReports: () => void;
  onOpenAdd: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onEditWallet: (wallet: Wallet) => void;
}

export function HomeView({
  userName,
  wallets,
  walletBalances,
  totalBalance,
  categories,
  monthTransactions,
  monthIncome,
  monthExpense,
  budgetedExpense,
  totalBudget,
  currentYear,
  currentMonthIndex,
  hideBalances,
  themeMode,
  snowEnabled,
  lightsOn,
  onToggleHide,
  onToggleTheme,
  onToggleSnow,
  onOpenAllHistory,
  onOpenReports,
  onOpenAdd,
  onSelectTransaction,
  onEditWallet,
}: HomeViewProps) {
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; px: number; py: number }>({
    rx: 0,
    ry: 0,
    px: 50,
    py: 50,
  });
  const cardRef = useRef<HTMLDivElement>(null);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );
  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.id, w])),
    [wallets]
  );

  const activeTransactions = useMemo(() => {
    if (!selectedWalletId) return monthTransactions;
    return monthTransactions.filter(
      (tx) => tx.walletId === selectedWalletId || tx.toWalletId === selectedWalletId
    );
  }, [monthTransactions, selectedWalletId]);

  const recentGroups = useMemo(() => {
    const sorted = [...activeTransactions]
      .sort((a, b) => b.dateTime.localeCompare(a.dateTime))
      .slice(0, 6);

    const groups: { date: string; items: Transaction[]; net: number }[] = [];
    for (const tx of sorted) {
      const date = tx.dateTime.split('T')[0];
      let g = groups.find((x) => x.date === date);
      if (!g) {
        g = { date, items: [], net: 0 };
        groups.push(g);
      }
      g.items.push(tx);
      if (tx.type === 'expense') g.net -= tx.amount;
      if (tx.type === 'income') g.net += tx.amount;
    }
    return groups;
  }, [activeTransactions]);

  const largestWallet = useMemo(() => {
    return [...wallets].sort(
      (a, b) => (walletBalances[b.id] ?? 0) - (walletBalances[a.id] ?? 0)
    )[0];
  }, [wallets, walletBalances]);

  const savingsRate = useMemo(() => {
    if (monthIncome <= 0) return 0;
    return Math.max(0, Math.round(((monthIncome - monthExpense) / monthIncome) * 100));
  }, [monthIncome, monthExpense]);

  const budgetPct = totalBudget > 0 ? Math.min(100, (budgetedExpense / totalBudget) * 100) : 0;
  const heroBgSrc =
    themeMode === 'dark'
      ? '/src/assets/images/winter_hero_arctic_dark_1798198852097.jpg'
      : '/src/assets/images/winter_hero_white_blue_green_1798198850623.jpg';
  const greetingTag = getDaysUntilChristmasLabel('2026-12-25');
  const monthShort = formatMonthLabel(currentYear, currentMonthIndex).split(' ')[0].slice(0, 3);
  const selectedWallet = selectedWalletId ? walletMap[selectedWalletId] : null;

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || flipped) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const ry = ((px - 50) / 50) * 3.5;
    const rx = ((50 - py) / 50) * 3.5;
    setTilt({ rx, ry, px, py });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 50, py: 50 });
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Mobile Header */}
      <header className="flex lg:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CoinkuEmblem size="md" />
          <div className="min-w-0">
            <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              Jum, 25 Des · 16.17
            </div>
            <h1
              className="font-display text-lg font-semibold leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Coinku
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSnow}
            className="h-11 w-11 rounded-xl border flex items-center justify-center transition-all active:scale-95"
            style={{
              backgroundColor: snowEnabled ? 'var(--accent-secondary-soft)' : 'var(--bg-surface)',
              borderColor: snowEnabled ? 'var(--accent-secondary)' : 'var(--border-hairline)',
              color: snowEnabled ? 'var(--accent-secondary)' : 'var(--text-muted)',
            }}
            aria-label={snowEnabled ? 'Matikan salju' : 'Aktifkan salju'}
            title={snowEnabled ? 'Matikan salju' : 'Aktifkan salju'}
          >
            <Snowflake className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-11 w-11 rounded-xl border flex items-center justify-center transition-all active:scale-95"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--accent-primary)',
            }}
            aria-label="Ubah mode Salju atau Arktik"
          >
            {themeMode === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </header>

      {/* Greeting Row with Desktop Top-Right Snowflake Toggle */}
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-medium" style={{ color: 'var(--accent-secondary)' }}>
            {greetingTag} · Jum, 25 Des 2026
          </p>
          <h2
            className="font-display text-2xl sm:text-[30px] font-semibold tracking-tight leading-snug"
            style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
          >
            Halo, {userName}
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium"
            style={{ color: 'var(--income)' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Tersimpan lokal</span>
          </div>

          <button
            type="button"
            onClick={onToggleSnow}
            className="hidden lg:flex h-10 w-10 rounded-xl border items-center justify-center transition-all active:scale-95 shadow-xs"
            style={{
              backgroundColor: snowEnabled ? 'var(--accent-secondary-soft)' : 'var(--bg-surface)',
              borderColor: snowEnabled ? 'var(--accent-secondary)' : 'var(--border-hairline)',
              color: snowEnabled ? 'var(--accent-secondary)' : 'var(--text-muted)',
            }}
            aria-label={snowEnabled ? 'Matikan salju' : 'Aktifkan salju'}
            title={snowEnabled ? 'Matikan salju' : 'Aktifkan salju'}
          >
            <Snowflake className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Column */}
        <div className="lg:col-span-7 space-y-7">
          {/* Interactive 3D Flip + Tilt Holiday Balance Card */}
          <div
            ref={cardRef}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            data-snow-ledge={flipped ? undefined : 'true'}
            data-snow-id="hero-card"
            data-snow-radius="24"
            data-snow-init="13"
            data-snow-max="28"
            className="card-flip-scene relative mt-8 sm:mt-9"
            style={{
              transform: flipped
                ? undefined
                : `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.35s ease' : 'transform 0.08s linear',
            }}
          >
            <div className={`card-flip-inner ${flipped ? 'is-flipped' : ''}`}>
              {/* FRONT FACE */}
              <section
                className="card-face relative overflow-hidden rounded-3xl border p-5 sm:p-7 shadow-[0_14px_38px_-16px_rgba(14,84,112,0.2)]"
                style={{
                  backgroundColor: themeMode === 'dark' ? '#071a24' : '#f8fbfd',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <img
                  src={heroBgSrc}
                  alt="Dekorasi pinus Natal putih, hijau, dan biru es"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right select-none"
                />
                {/* Subtle glare tracking pointer */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-200"
                  style={{
                    background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, ${
                      themeMode === 'dark'
                        ? 'rgba(138, 208, 245, 0.14)'
                        : 'rgba(255, 255, 255, 0.55)'
                    }, transparent 52%)`,
                  }}
                />
                {/* Measured contrast scrim */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      themeMode === 'dark'
                        ? 'linear-gradient(95deg, rgba(6,22,31,0.92) 0%, rgba(6,22,31,0.72) 56%, rgba(6,22,31,0.26) 100%)'
                        : 'linear-gradient(95deg, rgba(248,251,253,0.95) 0%, rgba(248,251,253,0.82) 58%, rgba(248,251,253,0.2) 100%)',
                  }}
                />

                {/* Clickable Interactive Fairy Lights */}
                <div className="absolute top-0 left-0 right-0 z-20">
                  <InteractiveFairyGarland lightsOn={lightsOn} isDark={themeMode === 'dark'} />
                </div>

                <div className="relative z-10 pt-5 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div
                        className="flex items-center gap-2 text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>Total saldo</span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: 'var(--accent-primary)' }}>Natal 2026</span>
                      </div>
                      <div
                        className="font-display text-[28px] sm:text-[40px] font-semibold tracking-tight leading-tight tabular-nums whitespace-nowrap"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {maskValue(formatRupiah(totalBalance), hideBalances)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFlipped(true)}
                        className="h-10 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-medium backdrop-blur-sm transition-all active:scale-95 whitespace-nowrap"
                        style={{
                          backgroundColor:
                            themeMode === 'dark' ? 'rgba(13,37,49,0.74)' : 'rgba(255,255,255,0.86)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--accent-secondary)',
                        }}
                        aria-label="Putar kartu untuk lihat ringkasan"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Putar</span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleHide}
                        className="h-10 w-10 shrink-0 rounded-xl border flex items-center justify-center backdrop-blur-sm transition-all active:scale-95"
                        style={{
                          backgroundColor:
                            themeMode === 'dark' ? 'rgba(13,37,49,0.74)' : 'rgba(255,255,255,0.86)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                        aria-label={hideBalances ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                      >
                        {hideBalances ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    </div>
                  </div>

                  {/* Clean Income / Expense pair */}
                  <div
                    className="grid grid-cols-2 gap-4 pt-5 border-t"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--income)' }} />
                        <span className="truncate">Pemasukan {monthShort}</span>
                      </div>
                      <div
                        className="text-base sm:text-lg font-semibold tabular-nums truncate"
                        style={{ color: 'var(--income)' }}
                      >
                        {hideBalances ? 'Rp •••••' : formatRupiah(monthIncome, { sign: true })}
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--expense)' }} />
                        <span className="truncate">Pengeluaran {monthShort}</span>
                      </div>
                      <div
                        className="text-base sm:text-lg font-semibold tabular-nums truncate"
                        style={{ color: 'var(--expense)' }}
                      >
                        {hideBalances ? 'Rp •••••' : `– ${formatRupiah(monthExpense)}`}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* BACK FACE: Ringkasan Natal */}
              <section
                className="card-face card-face-back absolute inset-0 rounded-3xl border p-6 sm:p-7 flex flex-col justify-between shadow-[0_14px_38px_-16px_rgba(14,84,112,0.2)]"
                style={{
                  background:
                    themeMode === 'dark'
                      ? 'linear-gradient(135deg, #0b2633 0%, #0e332a 100%)'
                      : 'linear-gradient(135deg, #ffffff 0%, #eaf4fa 55%, #eaf6f1 100%)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <HollySprig className="h-5 w-7" />
                    <div>
                      <div className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Kartu Ringkasan Natal
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatMonthLabel(currentYear, currentMonthIndex)}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFlipped(false)}
                    className="h-10 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-medium transition-all active:scale-95"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Kembali</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div
                    className="rounded-2xl border p-3.5"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Rasio hemat
                    </div>
                    <div
                      className="mt-1 font-display text-xl sm:text-2xl font-semibold tabular-nums"
                      style={{ color: 'var(--income)' }}
                    >
                      {savingsRate}%
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-3.5"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      Dompet utama
                    </div>
                    <div
                      className="mt-1 text-sm sm:text-base font-semibold truncate"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      {largestWallet?.name ?? '-'}
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-3.5"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Sisa budget
                    </div>
                    <div
                      className="mt-1 text-sm sm:text-base font-semibold tabular-nums truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {hideBalances ? '••••' : formatCompactRupiah(Math.max(0, totalBudget - budgetedExpense))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                    Ringkasan otomatis bulan ini
                  </span>
                  <button
                    type="button"
                    onClick={onOpenReports}
                    className="font-semibold whitespace-nowrap hover:underline"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Lihat laporan
                  </button>
                </div>
              </section>
            </div>
          </div>

          {/* Interactive Wallets Grid */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Dompet aktif
                </h3>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  · ketuk untuk filter
                </span>
              </div>
              {selectedWallet && (
                <button
                  type="button"
                  onClick={() => onEditWallet(selectedWallet)}
                  className="text-xs font-medium hover:underline whitespace-nowrap"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  Ubah {selectedWallet.name}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {wallets.map((w) => {
                const bal = walletBalances[w.id] ?? 0;
                const isNeg = bal < 0;
                const active = selectedWalletId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWalletId((prev) => (prev === w.id ? null : w.id))}
                    className="group text-left rounded-2xl border p-4 transition-all active:scale-[0.97] flex flex-col justify-between min-h-[108px]"
                    style={{
                      backgroundColor: active ? 'var(--accent-secondary-soft)' : 'var(--bg-surface)',
                      borderColor: active ? 'var(--accent-secondary)' : 'var(--border-hairline)',
                      boxShadow: active ? '0 10px 24px -12px rgba(27,114,168,0.28)' : 'none',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-9 w-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-secondary)'
                            : isNeg
                              ? 'var(--expense-soft)'
                              : 'var(--accent-primary-soft)',
                          color: active
                            ? '#ffffff'
                            : isNeg
                              ? 'var(--expense)'
                              : 'var(--accent-primary)',
                        }}
                      >
                        <WalletIconView kind={w.kind} className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="mt-3 min-w-0">
                      <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {w.name}
                      </div>
                      <div
                        className="mt-0.5 text-sm sm:text-[15px] font-semibold tabular-nums truncate"
                        style={{ color: isNeg ? 'var(--expense)' : 'var(--text-primary)' }}
                      >
                        {hideBalances ? '••••' : formatCompactRupiah(bal)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* December Budget Card with rounded snow ledge */}
          <section
            data-snow-ledge="true"
            data-snow-id="budget-card"
            data-snow-radius="16"
            data-snow-init="8"
            data-snow-max="22"
            className="relative mt-7 rounded-2xl border p-5 space-y-3.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <HollySprig className="h-5 w-7 shrink-0" />
                <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  Budget {formatMonthLabel(currentYear, currentMonthIndex).split(' ')[0]}
                </h3>
              </div>

              <button
                type="button"
                onClick={onOpenReports}
                className="text-xs font-medium tabular-nums whitespace-nowrap shrink-0 hover:underline"
                style={{ color: 'var(--text-secondary)' }}
              >
                {hideBalances
                  ? '•••• / ••••'
                  : `${formatCompactRupiah(budgetedExpense)} / ${formatCompactRupiah(totalBudget)}`}
              </button>
            </div>

            <div
              className="h-3 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              role="progressbar"
              aria-valuenow={Math.round(budgetPct)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full festive-progress-fill transition-transform duration-300 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.02, budgetPct / 100)})`,
                  width: '100%',
                }}
              />
            </div>

            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>{Math.round(budgetPct)}% terpakai</span>
              <span>
                Sisa{' '}
                <span className="font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                  {hideBalances ? '••••' : formatCompactRupiah(Math.max(0, totalBudget - budgetedExpense))}
                </span>
              </span>
            </div>
          </section>
        </div>

        {/* Secondary Column: Recent Transactions */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {selectedWallet ? `Transaksi ${selectedWallet.name}` : 'Transaksi terbaru'}
              </h3>
              {selectedWallet && (
                <button
                  type="button"
                  onClick={() => setSelectedWalletId(null)}
                  className="h-6 w-6 rounded-full flex items-center justify-center transition-colors"
                  style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-secondary)' }}
                  aria-label="Hapus filter dompet"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenAllHistory}
              className="inline-flex items-center gap-0.5 text-xs font-medium whitespace-nowrap hover:underline"
              style={{ color: 'var(--accent-secondary)' }}
            >
              <span>Lihat semua</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            data-snow-ledge="true"
            data-snow-id="recent-card"
            data-snow-radius="16"
            data-snow-init="8"
            data-snow-max="22"
            className="relative mt-5 rounded-2xl border shadow-[0_10px_30px_-18px_rgba(14,84,112,0.16)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="overflow-hidden rounded-2xl">
            {recentGroups.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {selectedWallet
                    ? `Belum ada transaksi di ${selectedWallet.name} bulan ini.`
                    : 'Belum ada transaksi bulan ini.'}
                </p>
                <button
                  type="button"
                  onClick={onOpenAdd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-95"
                  style={{
                    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                    color: '#ffffff',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Catat sekarang</span>
                </button>
              </div>
            ) : (
              <div>
                {recentGroups.map((group, gi) => (
                  <div key={group.date}>
                    <div
                      className={`flex items-center justify-between px-4 py-2.5 text-[11px] font-semibold ${
                        gi > 0 ? 'border-t' : ''
                      }`}
                      style={{
                        backgroundColor: 'var(--bg-surface-elevated)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{formatShortDateHeader(group.date)}</span>
                      <span
                        className="tabular-nums font-semibold"
                        style={{ color: group.net < 0 ? 'var(--expense)' : 'var(--income)' }}
                      >
                        {hideBalances ? '••••' : formatRupiah(group.net, { sign: true })}
                      </span>
                    </div>

                    <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                      {group.items.map((tx) => {
                        const cat = categoryMap[tx.categoryId];
                        const wal = walletMap[tx.walletId];
                        const isIncome = tx.type === 'income';
                        const isTransfer = tx.type === 'transfer';

                        return (
                          <button
                            key={tx.id}
                            type="button"
                            onClick={() => onSelectTransaction(tx)}
                            className="w-full min-h-[64px] px-4 py-3 flex items-center gap-3.5 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60 active:scale-[0.99]"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <span
                              className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center"
                              style={{
                                backgroundColor: isIncome
                                  ? 'var(--income-soft)'
                                  : isTransfer
                                    ? 'var(--accent-primary-soft)'
                                    : 'var(--expense-soft)',
                                color: isIncome
                                  ? 'var(--income)'
                                  : isTransfer
                                    ? 'var(--accent-primary)'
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
                                className="text-xs truncate flex items-center gap-1.5"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <span className="tabular-nums">{formatTime(tx.dateTime)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{isTransfer ? 'Transfer' : cat?.name ?? 'Lainnya'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{wal?.name ?? '-'}</span>
                              </div>
                            </div>

                            <div
                              className="text-sm font-semibold tabular-nums whitespace-nowrap shrink-0"
                              style={{
                                color: isIncome
                                  ? 'var(--income)'
                                  : isTransfer
                                    ? 'var(--accent-primary)'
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
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
