export const TZ = 'America/La_Paz';
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Bs 1.234,56 */
export function money(n: number): string {
  const s = Math.abs(round2(n)).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? '-' : ''}Bs ${s}`;
}
export const pct = (n: number) => `${(isFinite(n) ? n : 0).toLocaleString('de-DE', { maximumFractionDigits: 1 })}%`;

export function todayISO(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}
/** DD/MM/YYYY */
export function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function monthLabel(m: string): string {
  const [y, mo] = m.split('-').map(Number);
  return `${MONTHS[mo - 1]} ${y}`;
}
export const monthShort = (m: string) => `${MONTHS[+m.slice(5, 7) - 1].slice(0, 3)} ${m.slice(2, 4)}`;
export const uid = () => Math.random().toString(36).slice(2, 10);
