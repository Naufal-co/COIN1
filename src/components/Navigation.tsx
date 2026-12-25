import { BarChart3, Clock, Home, Moon, Plus, Settings, Snowflake, Sun } from 'lucide-react';
import type { TabId, ThemeMode } from '../types';
import { CoinkuEmblem } from './FestiveDecor';

interface NavigationProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenAdd: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  userName: string;
  userEmail: string;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'riwayat', label: 'Riwayat', icon: Clock },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  { id: 'atur', label: 'Atur', icon: Settings },
];

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  onOpenAdd,
  themeMode,
  onToggleTheme,
  snowEnabled,
  onToggleSnow,
  userName,
  userEmail,
}: NavigationProps) {
  return (
    <aside
      className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col lg:justify-between border-r px-5 py-6 sticky top-0 h-screen"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="space-y-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('beranda')}
          className="flex items-center gap-3 text-left w-full group transition-transform active:scale-[0.98]"
        >
          <CoinkuEmblem size="md" />
          <div className="min-w-0">
            <div
              className="font-display text-xl font-semibold leading-tight tracking-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Coinku
            </div>
            <div
              className="text-xs font-medium truncate"
              style={{ color: 'var(--accent-secondary)' }}
            >
              Edisi Natal 2026
            </div>
          </div>
        </button>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onOpenAdd}
          className="w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.97] shadow-sm whitespace-nowrap"
          style={{
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            color: '#ffffff',
          }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Catat transaksi</span>
        </button>

        {/* Nav items */}
        <nav className="space-y-1" aria-label="Menu utama">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className="w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition-all active:scale-[0.98] whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--accent-primary-soft)' : 'transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span>{label === 'Atur' ? 'Pengaturan' : label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom utilities & profile */}
      <div className="space-y-4">
        <div
          className="flex items-center gap-1.5 p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 whitespace-nowrap"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Ubah mode tema"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" style={{ color: 'var(--accent-secondary)' }} />
                <span>Salju</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" style={{ color: 'var(--accent-secondary)' }} />
                <span>Arktik</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onToggleSnow}
            className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 whitespace-nowrap"
            style={{
              backgroundColor: snowEnabled ? 'var(--accent-secondary-soft)' : 'transparent',
              color: snowEnabled ? 'var(--accent-secondary)' : 'var(--text-muted)',
            }}
            aria-label="Aktifkan atau matikan salju"
          >
            <Snowflake className="h-3.5 w-3.5" />
            <span>Salju</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('atur')}
          className="w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all active:scale-[0.98]"
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="h-9 w-9 rounded-lg flex items-center justify-center font-display font-semibold text-sm shrink-0"
            style={{
              background: 'linear-gradient(145deg, var(--accent-primary), var(--accent-secondary))',
              color: '#ffffff',
            }}
          >
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {userName}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              {userEmail}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenAdd,
}: Pick<NavigationProps, 'activeTab' | 'onSelectTab' | 'onOpenAdd'>) {
  const leftItems = NAV_ITEMS.slice(0, 2);
  const rightItems = NAV_ITEMS.slice(2, 4);

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
        borderColor: 'var(--border-hairline)',
      }}
      aria-label="Navigasi bawah"
    >
      <div className="grid grid-cols-5 items-end px-2 pt-1.5 max-w-lg mx-auto">
        {leftItems.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors"
              style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}

        <div className="flex items-center justify-center -mt-4 pb-1">
          <button
            type="button"
            onClick={onOpenAdd}
            className="h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-90 border border-white/40"
            style={{
              background: 'linear-gradient(145deg, var(--accent-primary), var(--accent-secondary))',
              color: '#ffffff',
            }}
            aria-label="Tambah transaksi baru"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        {rightItems.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors"
              style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
