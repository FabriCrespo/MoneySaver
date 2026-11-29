import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../../store/store';
import { addMonths, goalSaved, goalTarget, monthOf, monthRange } from '../../lib/finance';
import { money, monthShort, round2 } from '../../lib/format';
import { Field, Input, Progress, Section, Select } from '../ui/ui';

export default function Reports() {
  const { data, month } = useStore();
  const [from, setFrom] = useState(addMonths(month, -5));
  const [to, setTo] = useState(month);
  const [cat, setCat] = useState('');
  const [type, setType] = useState('');
  const months = monthRange(from, to);

  const txs = useMemo(() => data.transactions.filter(t =>
    monthOf(t.date) >= from && monthOf(t.date) <= to && (!cat || t.categoryId === cat) && (!type || t.type === type)), [data, from, to, cat, type]);

  const series = months.map(m => {
    const x = txs.filter(t => monthOf(t.date) === m);
    const sum = (f: (t: typeof x[number]) => boolean) => round2(x.filter(f).reduce((a, t) => a + t.amount, 0));
    return { m: monthShort(m), Ingresos: sum(t => t.type === 'income'), Gastos: sum(t => t.type === 'expense'), Ahorro: sum(t => t.type === 'goal_contribution') - sum(t => t.type === 'goal_withdrawal') };
  });

  const byCat = data.categories.filter(c => c.kind !== 'income').map(c => {
    const spent = round2(txs.filter(t => t.type === 'expense' && t.categoryId === c.id).reduce((a, t) => a + t.amount, 0));
    const limit = (data.budgets[c.id] ?? 0) * months.length;
    return { c, spent, limit };
  }).filter(x => x.spent || x.limit).sort((a, b) => b.spent - a.spent);

  // Proyección de ahorro: ahorro real acumulado + plan futuro
  const savedNow = round2(data.goals.reduce((a, g) => a + goalSaved(g, data.transactions), 0));
  const proj: { m: string; Ahorro: number }[] = [];
  let acc = savedNow;
  for (let i = 0; i < 12; i++) {
    const m = addMonths(month, i);
    acc += data.goals.reduce((a, g) => a + (g.plan.find(p => p.month === m)?.amount ?? 0), 0) - (i === 0 ? 0 : 0);
    proj.push({ m: monthShort(m), Ahorro: round2(acc) });
  }

  const tot = series.reduce((a, r) => ({ i: a.i + r.Ingresos, g: a.g + r.Gastos, s: a.s + r.Ahorro }), { i: 0, g: 0, s: 0 });
  const axis = { fontSize: 11, fill: '#64748b' };
  const compact = (v: number) => Math.abs(v) >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v);
  const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgb(15 23 42 / .08)', fontSize: 12 }, cursor: { fill: 'rgb(148 163 184 / .12)' } };

  return (
    <div>
      <Section title="Filtros">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde"><Input type="month" value={from} onChange={e => setFrom(e.target.value)} /></Field>
          <Field label="Hasta"><Input type="month" value={to} onChange={e => setTo(e.target.value)} /></Field>
          <Field label="Categoría"><Select value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Tipo"><Select value={type} onChange={e => setType(e.target.value)}><option value="">Todos</option><option value="income">Ingresos</option><option value="expense">Gastos</option><option value="goal_contribution">Aportes</option></Select></Field>
        </div>
        <p className="mt-3 text-sm text-slate-600">Periodo: ingresos {money(tot.i)} · gastos {money(tot.g)} · ahorro neto {money(tot.s)}</p>
      </Section>

      <Section title="Ingresos, gastos y ahorro por mes">
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={series} barGap={2} margin={{ left: -8, right: 4 }}><CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="m" tick={axis} axisLine={false} tickLine={false} /><YAxis tick={axis} width={44} tickFormatter={compact} axisLine={false} tickLine={false} /><Tooltip {...tip} formatter={(v) => money(Number(v))} /><Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Ingresos" fill="#257de0" radius={[4, 4, 0, 0]} maxBarSize={22} /><Bar dataKey="Gastos" fill="#f47230" radius={[4, 4, 0, 0]} maxBarSize={22} /><Bar dataKey="Ahorro" fill="#00b894" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <Section title="Gastos por categoría y cumplimiento del presupuesto">
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-white">
          {byCat.map(({ c, spent, limit }) => (
            <li key={c.id} className="px-4 py-3">
              <div className="flex justify-between text-sm"><span>{c.name}</span><span className="tabular-nums">{money(spent)}{limit ? <span className="text-slate-400"> / {money(limit)}</span> : null}</span></div>
              {limit > 0 && <div className="mt-1.5"><Progress value={(spent / limit) * 100} /></div>}
            </li>
          ))}
          {!byCat.length && <li className="py-6 text-center text-sm text-slate-400">Sin gastos en el periodo.</li>}
        </ul>
      </Section>

      <Section title="Progreso de metas">
        <div className="space-y-3">
          {data.goals.map(g => { const t = goalTarget(g), s = goalSaved(g, data.transactions); return (
            <div key={g.id}><div className="flex justify-between text-sm"><span>{g.icon} {g.name}</span><span className="tabular-nums text-slate-500">{money(s)} / {t ? money(t) : '—'}</span></div><div className="mt-1"><Progress value={t ? (s / t) * 100 : 0} tone="plain" /></div></div>
          ); })}
        </div>
      </Section>

      <Section title="Proyección de ahorro (ahorro real + plan de aportes)">
        <div className="h-56">
          <ResponsiveContainer>
            <AreaChart data={proj} margin={{ left: -8, right: 4 }}>
              <defs><linearGradient id="gAh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00b894" stopOpacity={0.28} /><stop offset="100%" stopColor="#00b894" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="m" tick={axis} axisLine={false} tickLine={false} /><YAxis tick={axis} width={44} tickFormatter={compact} axisLine={false} tickLine={false} /><Tooltip {...tip} formatter={(v) => money(Number(v))} />
              <Area type="monotone" dataKey="Ahorro" stroke="#00b894" strokeWidth={2} fill="url(#gAh)" activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-xs text-slate-500">Es una proyección: asume que cumples el plan de aportes configurado en cada meta.</p>
      </Section>
    </div>
  );
}
