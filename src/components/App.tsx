import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from '../store/store';
import { MonthPicker } from './ui/ui';
import Overview from './views/Overview';
import Transactions from './views/Transactions';
import Budget from './views/Budget';
import Goals from './views/Goals';
import Subscriptions from './views/Subscriptions';
import Planner from './views/Planner';
import Reports from './views/Reports';
import SettingsView from './views/SettingsView';

const NAV = [
  { id: 'overview', label: 'Overview', C: Overview },
  { id: 'transactions', label: 'Transactions', C: Transactions },
  { id: 'budget', label: 'Budget', C: Budget },
  { id: 'goals', label: 'Savings Goals', C: Goals },
  { id: 'subscriptions', label: 'Subscriptions', C: Subscriptions },
  { id: 'planner', label: 'Financial Planner', C: Planner },
  { id: 'reports', label: 'Reports', C: Reports },
  { id: 'settings', label: 'Settings', C: SettingsView },
];

function Shell() {
  const { month, setMonth } = useStore();
  const read = () => (NAV.find(n => n.id === location.hash.slice(1)) ?? NAV[0]).id;
  const [page, setPage] = useState('overview');
  useEffect(() => { setPage(read()); const f = () => setPage(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const cur = NAV.find(n => n.id === page)!;

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="px-5 py-4 text-base font-semibold tracking-tight">MoneySaver <span className="text-xs font-normal text-slate-400">BOB</span></div>
        <nav className="flex overflow-x-auto px-2 pb-2 md:block md:px-3">
          {NAV.map(n => (
            <a key={n.id} href={`#${n.id}`} className={`whitespace-nowrap rounded-md px-3 py-2 text-sm md:block ${page === n.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{n.label}</a>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10">
        <div className="mx-auto max-w-4xl">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{cur.label}</h1>
            {!['settings', 'reports', 'subscriptions'].includes(page) && <MonthPicker month={month} onChange={setMonth} />}
          </header>
          <cur.C />
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
