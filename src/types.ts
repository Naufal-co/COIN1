export type TabId = 'beranda' | 'riwayat' | 'laporan' | 'atur';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type ThemeMode = 'dark' | 'light';

export type AccentVariant = 'frost' | 'es' | 'cemara';

export type WalletKind = 'cash' | 'bank' | 'savings' | 'ewallet';

export interface Wallet {
  id: string;
  name: string;
  provider?: string;
  kind: WalletKind;
  initialBalance: number;
}

export interface Category {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon:
    | 'utensils'
    | 'car'
    | 'film'
    | 'more'
    | 'card'
    | 'gift'
    | 'shopping'
    | 'heart'
    | 'home'
    | 'bolt'
    | 'briefcase'
    | 'sparkles'
    | 'coins';
  budgeted: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  /** ISO-like local timestamp string: YYYY-MM-DDTHH:mm */
  dateTime: string;
  note?: string;
}

export interface AppSettings {
  userName: string;
  userEmail: string;
  userRole: string;
  themeMode: ThemeMode;
  accentVariant: AccentVariant;
  snowEnabled: boolean;
  lightsOn: boolean;
  hideBalances: boolean;
}

export interface CoinkuState {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  /** Map of categoryId -> monthly budget in IDR */
  budgets: Record<string, number>;
  settings: AppSettings;
}
