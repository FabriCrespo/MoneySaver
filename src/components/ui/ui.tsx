import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { addMonths } from '../../lib/finance';
import { monthLabel } from '../../lib/format';

export const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100';

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`block text-xs text-slate-500 ${className}`}><span className="mb-1 block">{label}</span>{children}</label>;
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ''}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputCls} ${p.className ?? ''}`} />;

export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const v = variant === 'primary' ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 active:scale-[.98]'
    : variant === 'danger' ? 'text-red-600 hover:bg-red-50' : 'text-slate-600 hover:bg-slate-100 border border-slate-200';
  return <button {...p} className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${v} ${className}`} />;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>{action}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-0.5 text-xl font-semibold tabular-nums ${tone === 'bad' ? 'text-red-600' : tone === 'good' ? 'text-emerald-700' : ''}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export function Progress({ value, tone }: { value: number; tone?: 'auto' | 'plain' }) {
  const v = Math.max(0, Math.min(100, value));
  const color = tone === 'plain' ? 'bg-indigo-600' : value > 100 ? 'bg-red-500' : value >= 80 ? 'bg-amber-500' : 'bg-emerald-600';
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${v}%` }} /></div>;
}

export function Alert({ level, children }: { level: 'warn' | 'bad' | 'info'; children: ReactNode }) {
  const c = level === 'bad' ? 'border-red-200 bg-red-50 text-red-800' : level === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-700';
  return <div className={`rounded-xl border px-3.5 py-2.5 text-sm ${c}`}>{children}</div>;
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{children}</span>;
}

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center gap-1 text-sm">
      <button className="rounded px-2 py-1 hover:bg-slate-100" onClick={() => onChange(addMonths(month, -1))} aria-label="Mes anterior">‹</button>
      <span className="min-w-36 text-center font-medium capitalize">{monthLabel(month)}</span>
      <button className="rounded px-2 py-1 hover:bg-slate-100" onClick={() => onChange(addMonths(month, 1))} aria-label="Mes siguiente">›</button>
    </div>
  );
}

export const NumInput = ({ value, onChange, ...p }: { value: number; onChange: (n: number) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => (
  <Input type="number" step="0.01" {...p} value={Number.isFinite(value) ? value : ''} onChange={e => onChange(parseFloat(e.target.value) || 0)} />
);

export const cell = 'px-2 py-2 text-sm';
export const th = 'px-2 py-2 text-left text-xs font-medium text-slate-500';
