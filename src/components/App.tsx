import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from '../store/store';
import { MonthPicker } from './ui/ui';
import QuickAdd from './QuickAdd';
import Overview from './views/Overview';
import Daily from './views/Daily';
import Transactions from './views/Transactions';
import Budget from './views/Budget';
import Goals from './views/Goals';
import Subscriptions from './views/Subscriptions';
import Planner from './views/Planner';
import Reports from './views/Reports';
import SettingsView from './views/SettingsView';

const PAGES = [
  { id: 'overview', label: 'Inicio', icon: '◉', C: Overview },
  { id: 'daily', label: 'Diario', icon: '▤', C: Daily },
  { id: 'transactions', label: 'Movimientos', icon: '⇅', C: Transactions },
  { id: 'goals', label: 'Metas', icon: '◎', C: Goals },
  { id: 'budget', label: 'Presupuesto', icon: '◔', C: Budget },
  { id: 'subscriptions', label: 'Suscripciones', icon: '↻', C: Subscriptions },
  { id: 'planner', label: 'Planificador', icon: '≋', C: Planner },
  { id: 'reports', label: 'Reportes', icon: '▥', C: Reports },
  { id: 'settings', label: 'Ajustes', icon: '⚙', C: SettingsView },
];
const TABS = ['overview', 'daily', 'goals'] as const;
const NO_MONTH = ['settings', 'reports', 'subscriptions', 'more'];

function More() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {PAGES.filter(p => !TABS.includes(p.id as never)).map(p => (
        <a key={p.id} href={`#${p.id}`} className="rounded-xl border border-slate-200 bg-white p-4 text-sm"><div className="text-xl text-slate-400">{p.icon}</div>{p.label}</a>
      ))}
    </div>
  );
}

function Shell() {
  const { month, setMonth, sync } = useStore();
  const read = () => location.hash.slice(1) || 'overview';
  const [page, setPage] = useState('overview');
  const [add, setAdd] = useState(false);
  useEffect(() => {
    setPage(read());
    const f = () => { setPage(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
  const cur = PAGES.find(p => p.id === page);
  const title = page === 'more' ? 'Más' : cur?.label ?? 'Inicio';
  const Page = page === 'more' ? More : (cur ?? PAGES[0]).C;
  const inMore = !TABS.includes(page as never) && page !== 'transactions';

  const tab = (id: string, label: string, icon: string, active: boolean) => (
    <a key={id} href={`#${id}`} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${active ? 'text-slate-900' : 'text-slate-400'}`}><span className="text-lg leading-none">{icon}</span>{label}</a>
  );

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-slate-50 pb-28">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <div className="text-[10px] text-slate-400">{sync === 'saving' ? 'Guardando…' : sync === 'saved' ? '✓ Guardado en db.json' : sync === 'offline' ? '⚠ Sin servidor: guardado solo en este teléfono' : ' '}</div>
        </div>
        {!NO_MONTH.includes(page) && <MonthPicker month={month} onChange={setMonth} />}
      </header>

      <main className="px-4 py-5"><Page /></main>

      <button onClick={() => setAdd(true)} aria-label="Agregar gasto"
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-[max(1rem,calc(50%-16rem+1rem))] z-40 flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-3xl text-white shadow-lg active:scale-95">+</button>

      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-lg border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        {tab('overview', 'Inicio', '◉', page === 'overview')}
        {tab('daily', 'Diario', '▤', page === 'daily')}
        {tab('transactions', 'Movs', '⇅', page === 'transactions')}
        {tab('goals', 'Metas', '◎', page === 'goals')}
        {tab('more', 'Más', '☰', inMore || page === 'more')}
      </nav>
      {add && <QuickAdd onClose={() => setAdd(false)} />}
    </div>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
