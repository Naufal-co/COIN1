import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Category, Transaction, TransactionType, Wallet, WalletKind } from '../types';
import { formatRupiah, getCurrentLocalDateTime } from '../utils/format';
import { CategoryIcon } from './Icons';

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl animate-sheet-up overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full mx-auto mt-3 mb-1 opacity-40" style={{ backgroundColor: 'var(--text-muted)' }} />
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl flex items-center justify-center transition-colors hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------- Transaction Modal --------------------------------- */

interface TransactionModalProps {
  initialTx: Transaction | null;
  wallets: Wallet[];
  categories: Category[];
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  onDelete: (id: string) => void;
}

export function TransactionModal({
  initialTx,
  wallets,
  categories,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialTx?.type ?? 'expense');
  const [amountStr, setAmountStr] = useState<string>(initialTx ? String(initialTx.amount) : '');
  const [title, setTitle] = useState<string>(initialTx?.title ?? '');
  const [walletId, setWalletId] = useState<string>(initialTx?.walletId ?? wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [toWalletId, setToWalletId] = useState<string>(
    initialTx?.toWalletId ?? wallets.find((w) => w.id !== (initialTx?.walletId ?? wallets[1]?.id))?.id ?? wallets[0]?.id ?? ''
  );
  const availableCategories = categories.filter((c) =>
    type === 'income' ? c.type === 'income' : c.type === 'expense'
  );
  const [categoryId, setCategoryId] = useState<string>(
    initialTx?.categoryId ?? availableCategories[0]?.id ?? categories[0]?.id ?? ''
  );
  const [dateTime, setDateTime] = useState<string>(initialTx?.dateTime ?? getCurrentLocalDateTime());
  const [error, setError] = useState<string>('');

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    const matching = categories.filter((c) => (next === 'income' ? c.type === 'income' : c.type === 'expense'));
    if (matching.length > 0 && !matching.some((c) => c.id === categoryId)) {
      setCategoryId(matching[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountStr.replace(/[^\d]/g, ''));
    if (!numeric || numeric <= 0) {
      setError('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      setError('Pilih dompet tujuan yang berbeda.');
      return;
    }

    onSave(
      {
        type,
        amount: numeric,
        title: title.trim() || (type === 'transfer' ? 'Transfer antar dompet' : availableCategories.find((c) => c.id === categoryId)?.name ?? 'Transaksi'),
        categoryId: type === 'transfer' ? 'lainnya' : categoryId,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : undefined,
        dateTime: dateTime || getCurrentLocalDateTime(),
      },
      initialTx?.id
    );
  };

  return (
    <ModalShell title={initialTx ? 'Ubah transaksi' : 'Catat transaksi'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Type */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {(
            [
              { id: 'expense', label: 'Keluar' },
              { id: 'income', label: 'Masuk' },
              { id: 'transfer', label: 'Transfer' },
            ] as { id: TransactionType; label: string }[]
          ).map((opt) => {
            const active = type === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTypeChange(opt.id)}
                className="h-9 rounded-lg text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active
                    ? opt.id === 'income'
                      ? 'var(--income)'
                      : opt.id === 'transfer'
                        ? 'var(--accent-gold)'
                        : 'var(--accent-primary)'
                    : 'transparent',
                  color: active ? (opt.id === 'expense' ? 'var(--accent-primary-fg)' : '#071410') : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Amount */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Nominal (Rp)
          </label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={amountStr}
            onChange={(e) => {
              setAmountStr(e.target.value.replace(/[^\d]/g, ''));
              setError('');
            }}
            className="w-full h-12 px-4 rounded-xl border bg-transparent font-display text-2xl font-semibold tabular-nums outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
            autoFocus
          />
          {amountStr && (
            <div className="text-xs tabular-nums" style={{ color: 'var(--accent-gold)' }}>
              {formatRupiah(Number(amountStr) || 0)}
            </div>
          )}
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Catatan / Nama transaksi
          </label>
          <input
            type="text"
            placeholder="Contoh: Kopi malam Natal"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border bg-transparent text-sm outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {/* Wallets */}
        <div className={`grid gap-3 ${type === 'transfer' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {type === 'transfer' ? 'Dari dompet' : 'Dompet'}
            </label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Ke dompet
              </label>
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Category */}
        {type !== 'transfer' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Kategori
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto pr-1">
              {availableCategories.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent-gold)' : 'var(--border-hairline)',
                      color: active ? 'var(--accent-gold-bright)' : 'var(--text-secondary)',
                    }}
                  >
                    <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                    <span className="text-[11px] font-medium truncate w-full">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Date & Time */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Tanggal & waktu
          </label>
          <input
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border bg-transparent text-sm outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {error && (
          <p className="text-xs font-medium" style={{ color: 'var(--expense)' }}>
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-2">
          {initialTx && (
            <button
              type="button"
              onClick={() => onDelete(initialTx.id)}
              className="h-11 px-4 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium shrink-0"
              style={{
                borderColor: 'var(--warning-border)',
                color: 'var(--expense)',
                backgroundColor: 'var(--expense-soft)',
              }}
              aria-label="Hapus transaksi"
            >
              <Trash2 className="h-4 w-4" />
              <span>Hapus</span>
            </button>
          )}
          <button
            type="submit"
            className="flex-1 h-11 rounded-xl font-semibold text-sm transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            {initialTx ? 'Simpan perubahan' : 'Simpan transaksi'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* --------------------------------- Wallet Modal --------------------------------- */

interface WalletModalProps {
  initialWallet: Wallet | null;
  currentBalance?: number;
  canDelete: boolean;
  onClose: () => void;
  onSave: (data: { name: string; provider?: string; kind: WalletKind; initialBalance: number }, existingId?: string) => void;
  onDelete: (id: string) => void;
}

export function WalletModal({
  initialWallet,
  currentBalance,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: WalletModalProps) {
  const [name, setName] = useState(initialWallet?.name ?? '');
  const [provider, setProvider] = useState(initialWallet?.provider ?? '');
  const [kind, setKind] = useState<WalletKind>(initialWallet?.kind ?? 'bank');
  const [initialBalanceStr, setInitialBalanceStr] = useState(
    initialWallet ? String(initialWallet.initialBalance) : '0'
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama dompet wajib diisi.');
      return;
    }
    const bal = Number(initialBalanceStr.replace(/[^-\d]/g, '')) || 0;
    onSave(
      {
        name: name.trim(),
        provider: provider.trim() || undefined,
        kind,
        initialBalance: bal,
      },
      initialWallet?.id
    );
  };

  return (
    <ModalShell title={initialWallet ? 'Ubah dompet' : 'Tambah dompet'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {initialWallet && currentBalance !== undefined && (
          <div
            className="rounded-xl border p-3.5 flex items-center justify-between text-xs"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span style={{ color: 'var(--text-muted)' }}>Saldo berjalan saat ini</span>
            <span className="font-semibold tabular-nums text-sm" style={{ color: 'var(--accent-gold)' }}>
              {formatRupiah(currentBalance)}
            </span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Nama dompet
          </label>
          <input
            type="text"
            placeholder="Contoh: Jago, GoPay, BCA"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            className="w-full h-11 px-3.5 rounded-xl border bg-transparent text-sm outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Bank / Penyedia (opsional)
          </label>
          <input
            type="text"
            placeholder="Contoh: Bank Mandiri, BSI"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border bg-transparent text-sm outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Jenis
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as WalletKind)}
              className="w-full h-11 px-3 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="bank">Bank</option>
              <option value="cash">Tunai</option>
              <option value="savings">Tabungan</option>
              <option value="ewallet">E-Wallet</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Saldo awal (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={initialBalanceStr}
              onChange={(e) => setInitialBalanceStr(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border bg-transparent text-sm tabular-nums outline-none"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium" style={{ color: 'var(--expense)' }}>
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-2">
          {initialWallet && canDelete && (
            <button
              type="button"
              onClick={() => onDelete(initialWallet.id)}
              className="h-11 px-4 rounded-xl border flex items-center gap-1.5 text-sm font-medium shrink-0"
              style={{
                borderColor: 'var(--warning-border)',
                color: 'var(--expense)',
                backgroundColor: 'var(--expense-soft)',
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span>Hapus</span>
            </button>
          )}
          <button
            type="submit"
            className="flex-1 h-11 rounded-xl font-semibold text-sm"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            Simpan dompet
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* --------------------------------- Budget Editor Modal --------------------------------- */

interface BudgetModalProps {
  categories: Category[];
  budgets: Record<string, number>;
  onClose: () => void;
  onSave: (nextBudgets: Record<string, number>) => void;
}

export function BudgetModal({ categories, budgets, onClose, onSave }: BudgetModalProps) {
  const expenseCats = categories.filter((c) => c.type === 'expense');
  const [draft, setDraft] = useState<Record<string, string>>(() => {
    const obj: Record<string, string> = {};
    for (const c of expenseCats) {
      obj[c.id] = budgets[c.id] ? String(budgets[c.id]) : '';
    }
    return obj;
  });

  const totalDraft = Object.values(draft).reduce((acc, val) => acc + (Number(val) || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, number> = {};
    for (const [k, v] of Object.entries(draft)) {
      const n = Number(v);
      if (n > 0) next[k] = n;
    }
    onSave(next);
  };

  return (
    <ModalShell title="Atur budget bulanan" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className="rounded-xl border p-3.5 flex items-center justify-between text-xs"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <span style={{ color: 'var(--text-muted)' }}>Total budget bulanan</span>
          <span className="font-semibold tabular-nums text-sm" style={{ color: 'var(--accent-gold)' }}>
            {formatRupiah(totalDraft)}
          </span>
        </div>

        <div className="space-y-3">
          {expenseCats.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {cat.name}
                </span>
              </div>

              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={draft[cat.id] ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    [cat.id]: e.target.value.replace(/[^\d]/g, ''),
                  }))
                }
                className="w-32 h-10 px-3 rounded-xl border bg-transparent text-right text-sm tabular-nums outline-none shrink-0"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="w-full h-11 rounded-xl font-semibold text-sm mt-2"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-fg)',
          }}
        >
          Simpan budget
        </button>
      </form>
    </ModalShell>
  );
}

/* --------------------------------- Categories Modal --------------------------------- */

interface CategoriesModalProps {
  categories: Category[];
  onClose: () => void;
  onAddCategory: (cat: Omit<Category, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
}

export function CategoriesModal({
  categories,
  onClose,
  onAddCategory,
  onDeleteCategory,
}: CategoriesModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddCategory({
      name: name.trim(),
      type,
      icon: type === 'income' ? 'coins' : 'gift',
      budgeted: false,
    });
    setName('');
  };

  return (
    <ModalShell title={`Kelola kategori (${categories.length})`} onClose={onClose}>
      <div className="space-y-5">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            placeholder="Kategori baru..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 h-10 px-3 rounded-xl border bg-transparent text-sm outline-none"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'expense' | 'income')}
            className="h-10 px-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="expense">Keluar</option>
            <option value="income">Masuk</option>
          </select>
          <button
            type="submit"
            className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
            aria-label="Tambah kategori"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        <div
          className="rounded-2xl border divide-y overflow-hidden"
          style={{
            borderColor: 'var(--border-hairline)',
          }}
        >
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: cat.type === 'income' ? 'var(--income-soft)' : 'var(--accent-gold-soft)',
                    color: cat.type === 'income' ? 'var(--income)' : 'var(--accent-gold)',
                  }}
                >
                  <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {cat.name}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </div>
                </div>
              </div>

              {!['lainnya', 'admin', 'makanan', 'transport', 'hiburan'].includes(cat.id) && (
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center transition-colors hover:opacity-80"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label={`Hapus ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}
