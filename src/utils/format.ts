import { DAY_SHORT_ID, MONTH_NAMES_ID, MONTH_SHORT_ID } from '../data/initialData';

export function formatRupiah(amount: number, options?: { sign?: boolean; bare?: boolean }): string {
  const isNeg = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (options?.bare) {
    if (isNeg) return `– ${formatted}`;
    if (options.sign && abs > 0) return `+ ${formatted}`;
    return formatted;
  }

  if (isNeg) return `–Rp ${formatted}`;
  if (options?.sign && abs > 0) return `+ Rp ${formatted}`;
  return `Rp ${formatted}`;
}

export function formatRupiahSpace(amount: number, sign = false): string {
  const isNeg = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (isNeg) return `Rp –${formatted}`;
  if (sign && abs > 0) return `+ Rp ${formatted}`;
  return `Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number, withPrefix = true): string {
  const isNeg = amount < 0;
  const abs = Math.abs(amount);
  let numStr = '0';

  if (abs === 0) {
    numStr = '0';
  } else if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    numStr = (Number.isInteger(val) ? val.toString() : val.toFixed(1).replace('.', ',').replace(/,0$/, '')) + 'jt';
  } else if (abs >= 1_000) {
    const val = abs / 1_000;
    numStr = (Number.isInteger(val) ? val.toString() : val.toFixed(1).replace('.', ',').replace(/,0$/, '')) + 'rb';
  } else {
    numStr = abs.toString();
  }

  if (!withPrefix) {
    return isNeg ? `–${numStr}` : numStr;
  }
  return isNeg ? `–Rp ${numStr}` : `Rp ${numStr}`;
}

export function formatMonthLabel(year: number, monthIndex: number): string {
  return `${MONTH_NAMES_ID[monthIndex]} ${year}`;
}

export function formatShortDateHeader(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = DAY_SHORT_ID[dt.getDay()];
  return `${day}, ${d} ${MONTH_SHORT_ID[m - 1]} ${y}`;
}

export function formatTime(dateTime: string): string {
  const timePart = dateTime.split('T')[1] ?? '00:00';
  return timePart.slice(0, 5).replace(':', '.');
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

export function maskValue(value: string, hidden: boolean): string {
  return hidden ? 'Rp ••••••' : value;
}

export function getCurrentLocalDateTime(): string {
  return '2026-12-25T16:30';
}

export function getDaysUntilChristmasLabel(todayDateStr: string): string {
  const [y, m, d] = todayDateStr.split('-').map(Number);
  if (m === 12 && d === 25) return 'Selamat Hari Natal';
  if (m === 12 && d === 24) return 'Malam Natal · Besok Hari Natal';
  if (m === 12 && d < 25) return `${25 - d} hari menuju Natal`;
  if (m === 12 && d > 25) return 'Semangat Tahun Baru';
  const target = new Date(y, 11, 25);
  const now = new Date(y, m - 1, d);
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return `${diff} hari menuju Natal`;
}
