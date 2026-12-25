import {
  CheckCircle2,
  ChevronRight,
  Download,
  LayoutGrid,
  Lightbulb,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { AccentVariant, AppSettings, Category, Wallet } from '../types';
import { formatRupiah } from '../utils/format';
import { WalletIconView } from './Icons';

interface SettingsViewProps {
  settings: AppSettings;
  wallets: Wallet[];
  walletBalances: Record<string, number>;
  categories: Category[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddWallet: () => void;
  onEditWallet: (wallet: Wallet) => void;
  onOpenCategories: () => void;
  onOpenBudgetEditor: () => void;
  onExportBackup: () => void;
  onResetData: () => void;
}

const ACCENT_OPTIONS: {
  id: AccentVariant;
  name: string;
  desc: string;
  swatches: [string, string];
}[] = [
  {
    id: 'frost',
    name: 'Pinus & Biru',
    desc: 'Hijau & biru es',
    swatches: ['#0e6b4f', '#1b72a8'],
  },
  {
    id: 'es',
    name: 'Es Kristal',
    desc: 'Biru gletser & mint',
    swatches: ['#1769aa', '#189670'],
  },
  {
    id: 'cemara',
    name: 'Cemara',
    desc: 'Hijau hutan & langit',
    swatches: ['#0b5d42', '#2f8ac4'],
  },
];

export function SettingsView({
  settings,
  wallets,
  walletBalances,
  categories,
  onUpdateSettings,
  onAddWallet,
  onEditWallet,
  onOpenCategories,
  onOpenBudgetEditor,
  onExportBackup,
  onResetData,
}: SettingsViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1
          className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Pengaturan
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Sesuaikan tema putih, hijau, biru dan kelola data Coinku
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Theme & Account */}
        <div className="lg:col-span-6 space-y-6">
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold px-1" style={{ color: 'var(--text-muted)' }}>
              Tampilan & Efek Natal
            </h2>

            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-5 shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {/* Light / Dark */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Suasana layar
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {settings.themeMode === 'light' ? 'Salju Pagi (Putih cerah)' : 'Malam Arktik (Biru malam)'}
                  </div>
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
                    onClick={() => onUpdateSettings({ themeMode: 'light' })}
                    className="h-9 px-3 rounded-lg flex items-center gap-1.5 text-xs font-medium whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: settings.themeMode === 'light' ? 'var(--accent-primary)' : 'transparent',
                      color: settings.themeMode === 'light' ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Salju</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                    className="h-9 px-3 rounded-lg flex items-center gap-1.5 text-xs font-medium whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: settings.themeMode === 'dark' ? 'var(--accent-secondary)' : 'transparent',
                      color: settings.themeMode === 'dark' ? '#041914' : 'var(--text-muted)',
                    }}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Arktik</span>
                  </button>
                </div>
              </div>

              {/* Snow On/Off */}
              <div
                className="flex items-center justify-between gap-4 pt-4 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-secondary-soft)',
                      color: 'var(--accent-secondary)',
                    }}
                  >
                    <Snowflake className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      Efek salju
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      Menumpuk terus dan bisa digulung di atas kartu
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.snowEnabled}
                  onClick={() => onUpdateSettings({ snowEnabled: !settings.snowEnabled })}
                  className="relative h-7 w-12 shrink-0 rounded-full transition-colors p-0.5"
                  style={{
                    backgroundColor: settings.snowEnabled ? 'var(--accent-secondary)' : 'var(--bg-surface-muted)',
                  }}
                >
                  <span
                    className="block h-6 w-6 rounded-full bg-white shadow-sm transition-transform"
                    style={{
                      transform: settings.snowEnabled ? 'translateX(20px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* Lights Switch */}
              <div
                className="flex items-center justify-between gap-4 pt-4 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Lightbulb className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      Lampu hias kartu
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      Bisa disentuh satu per satu di Beranda
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.lightsOn}
                  onClick={() => onUpdateSettings({ lightsOn: !settings.lightsOn })}
                  className="relative h-7 w-12 shrink-0 rounded-full transition-colors p-0.5"
                  style={{
                    backgroundColor: settings.lightsOn ? 'var(--accent-primary)' : 'var(--bg-surface-muted)',
                  }}
                >
                  <span
                    className="block h-6 w-6 rounded-full bg-white shadow-sm transition-transform"
                    style={{
                      transform: settings.lightsOn ? 'translateX(20px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* Accent palette choices */}
              <div
                className="pt-4 border-t space-y-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Palet warna hijau & biru
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {ACCENT_OPTIONS.map((opt) => {
                    const active = settings.accentVariant === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ accentVariant: opt.id })}
                        className="rounded-xl border p-3 text-left transition-all active:scale-95 space-y-2"
                        style={{
                          backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                        }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: opt.swatches[0] }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: opt.swatches[1] }}
                          />
                        </div>
                        <div>
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {opt.name}
                          </div>
                          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {opt.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Account */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold px-1" style={{ color: 'var(--text-muted)' }}>
              Akun & Data
            </h2>

            <div
              className="rounded-2xl border overflow-hidden divide-y shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="p-4 flex items-center gap-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                <div
                  className="h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center font-display text-xl font-semibold text-white"
                  style={{
                    background: 'linear-gradient(145deg, var(--accent-primary), var(--accent-secondary))',
                  }}
                >
                  {settings.userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {settings.userName}
                    </span>
                    <span className="text-xs font-semibold shrink-0" style={{ color: 'var(--accent-secondary)' }}>
                      {settings.userRole}
                    </span>
                  </div>
                  <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {settings.userEmail}
                  </div>
                </div>
              </div>

              <div
                className="px-4 py-3.5 flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                  Status penyimpanan
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--income)' }}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Tersimpan di browser</span>
                </span>
              </div>

              <button
                type="button"
                onClick={onExportBackup}
                className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3">
                  <Download className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Unduh cadangan JSON
                  </span>
                </div>
                <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>

              <button
                type="button"
                onClick={onResetData}
                className="w-full min-h-[52px] px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <RotateCcw className="h-4 w-4" style={{ color: 'var(--expense)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--expense)' }}>
                  Kembalikan data awal Coinku
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Wallets & Categories */}
        <div className="lg:col-span-6 space-y-6">
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold px-1" style={{ color: 'var(--text-muted)' }}>
              Dompet
            </h2>

            <div
              className="rounded-2xl border overflow-hidden divide-y shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {wallets.map((w) => {
                const bal = walletBalances[w.id] ?? 0;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onEditWallet(w)}
                    className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center"
                        style={{
                          backgroundColor: bal < 0 ? 'var(--expense-soft)' : 'var(--accent-primary-soft)',
                          color: bal < 0 ? 'var(--expense)' : 'var(--accent-primary)',
                        }}
                      >
                        <WalletIconView kind={w.kind} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                            {w.name}
                          </span>
                          {w.provider && (
                            <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                              · {w.provider}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-sm font-medium tabular-nums"
                        style={{ color: bal < 0 ? 'var(--expense)' : 'var(--text-primary)' }}
                      >
                        {formatRupiah(bal)}
                      </span>
                      <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onAddWallet}
                className="w-full min-h-[52px] px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-primary)' }}
              >
                <Plus className="h-4 w-4" />
                <span className="text-sm font-semibold">Tambah dompet</span>
              </button>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold px-1" style={{ color: 'var(--text-muted)' }}>
              Kategori & Budget
            </h2>

            <div
              className="rounded-2xl border overflow-hidden divide-y shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={onOpenCategories}
                className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--income-soft)',
                      color: 'var(--income)',
                    }}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Kelola kategori
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {categories.length} kategori
                  </span>
                  <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenBudgetEditor}
                className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/60"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--accent-secondary-soft)',
                      color: 'var(--accent-secondary)',
                    }}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Atur budget bulanan
                  </span>
                </div>
                <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
