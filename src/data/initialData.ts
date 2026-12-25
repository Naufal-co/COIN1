import type { CoinkuState } from '../types';

/**
 * Initial data faithfully aligned with the Coinku screenshots:
 * - Total Saldo: Rp 4.690.300 (Cash 0 + Livin 750.800 + tabungan 4.000.000 + BCA -60.500)
 * - Pemasukan Desember 2026: Rp 1.000.000
 * - Pengeluaran Desember 2026: Rp 309.700 (Lainnya 306.200 + Biaya admin 3.500)
 * - Mingguan Des: 1-7: 0, 8-14: 0, 15-21: 70.000, 22-31: 239.700
 * - Harian Des:
 *   - 25 Des: -50.700 (1.000 + 25.000 + 6.000 + 8.700 + 10.000)
 *   - 24 Des: -186.000 (21.000 + 63.000 + 28.500 + 2.500 + 71.000)
 *   - 22 Des: -3.000
 *   - 18 Des: -70.000
 * - November 2026 Pengeluaran: Rp 10.000 -> kenaikan +2997% di Desember
 */
export const INITIAL_COINKU_STATE: CoinkuState = {
  wallets: [
    {
      id: 'cash',
      name: 'Cash',
      kind: 'cash',
      initialBalance: 0,
    },
    {
      id: 'livin',
      name: 'Livin',
      provider: 'Livin/Mandiri',
      kind: 'bank',
      // After -307.200 expenses and +1.000.000 income => 750.800
      initialBalance: 58000,
    },
    {
      id: 'tabungan',
      name: 'tabungan',
      provider: 'BSI',
      kind: 'savings',
      initialBalance: 4000000,
    },
    {
      id: 'bca',
      name: 'BCA',
      provider: 'BCA',
      kind: 'bank',
      // After -2.500 admin fee in Des and -10.000 in Nov => -60.500
      initialBalance: -48000,
    },
  ],
  categories: [
    { id: 'makanan', name: 'Makanan', type: 'expense', icon: 'utensils', budgeted: true },
    { id: 'transport', name: 'Transport', type: 'expense', icon: 'car', budgeted: true },
    { id: 'hiburan', name: 'Hiburan', type: 'expense', icon: 'film', budgeted: true },
    { id: 'lainnya', name: 'Lainnya', type: 'expense', icon: 'more', budgeted: true },
    { id: 'admin', name: 'Biaya admin', type: 'expense', icon: 'card', budgeted: false },
    { id: 'hadiah', name: 'Hadiah Natal', type: 'expense', icon: 'gift', budgeted: false },
    { id: 'belanja', name: 'Belanja', type: 'expense', icon: 'shopping', budgeted: false },
    { id: 'kesehatan', name: 'Kesehatan', type: 'expense', icon: 'heart', budgeted: false },
    { id: 'tagihan', name: 'Tagihan', type: 'expense', icon: 'bolt', budgeted: false },
    { id: 'rumah', name: 'Rumah', type: 'expense', icon: 'home', budgeted: false },
    { id: 'gaji', name: 'Gaji', type: 'income', icon: 'briefcase', budgeted: false },
    { id: 'bonus', name: 'Bonus Natal', type: 'income', icon: 'sparkles', budgeted: false },
    { id: 'pemasukan-lain', name: 'Pemasukan lain', type: 'income', icon: 'coins', budgeted: false },
  ],
  budgets: {
    makanan: 500000,
    transport: 250000,
    hiburan: 450000,
    lainnya: 500000,
  },
  transactions: [
    // Jum, 25 Des 2026 (Total: -50.700)
    {
      id: 'tx-1',
      type: 'expense',
      amount: 1000,
      title: "Biaya transaksi Livin'",
      categoryId: 'admin',
      walletId: 'livin',
      dateTime: '2026-12-25T16:13',
    },
    {
      id: 'tx-2',
      type: 'expense',
      amount: 25000,
      title: 'Shopeepay',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-25T16:13',
    },
    {
      id: 'tx-3',
      type: 'expense',
      amount: 6000,
      title: 'Gipastel Indoapril 2 Shop',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-25T12:28',
    },
    {
      id: 'tx-4',
      type: 'expense',
      amount: 8700,
      title: 'Jumpstart 2',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-25T10:16',
    },
    {
      id: 'tx-5',
      type: 'expense',
      amount: 10000,
      title: 'Xaxa',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-25T09:01',
    },
    // Kam, 24 Des 2026 (Total: -186.000)
    {
      id: 'tx-6',
      type: 'expense',
      amount: 21000,
      title: 'Tenggara Eat And Coffee',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-24T20:47',
    },
    {
      id: 'tx-7',
      type: 'expense',
      amount: 63000,
      title: 'Cgv Cinemas-Tm Solo',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-24T16:20',
    },
    {
      id: 'tx-8',
      type: 'expense',
      amount: 28500,
      title: 'Rm Ombak Piaman I',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-24T15:22',
    },
    {
      id: 'tx-9',
      type: 'expense',
      amount: 2500,
      title: 'Biaya transaksi BCA',
      categoryId: 'admin',
      walletId: 'bca',
      dateTime: '2026-12-24T11:00',
    },
    {
      id: 'tx-10',
      type: 'expense',
      amount: 71000,
      title: 'Perlengkapan & kado akhir tahun',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-24T09:40',
    },
    // 22 Des 2026 (so 22-31 week = 239.700)
    {
      id: 'tx-11',
      type: 'expense',
      amount: 3000,
      title: 'Parkir pasar sore',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-22T17:10',
    },
    // 18 Des 2026 (so 15-21 week = 70.000)
    {
      id: 'tx-12',
      type: 'expense',
      amount: 70000,
      title: 'Belanja kebutuhan Desember',
      categoryId: 'lainnya',
      walletId: 'livin',
      dateTime: '2026-12-18T14:25',
    },
    // Pemasukan Desember 2026 (+1.000.000)
    {
      id: 'tx-13',
      type: 'income',
      amount: 1000000,
      title: 'Transfer bulanan & bonus',
      categoryId: 'bonus',
      walletId: 'livin',
      dateTime: '2026-12-05T10:00',
    },
    // November 2026 (Pengeluaran Rp 10.000 for exact 2997% comparison)
    {
      id: 'tx-14',
      type: 'expense',
      amount: 10000,
      title: 'Biaya pemeliharaan rekening',
      categoryId: 'admin',
      walletId: 'bca',
      dateTime: '2026-11-28T08:00',
    },
  ],
  settings: {
    userName: 'Nuafal Danang',
    userEmail: 'naufaldanang16@gmail.com',
    userRole: 'Admin',
    themeMode: 'light',
    accentVariant: 'frost',
    snowEnabled: true,
    lightsOn: true,
    hideBalances: false,
  },
};

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
