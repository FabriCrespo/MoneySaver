import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../../store/store';
import { addMonths, goalSaved, goalTarget, monthOf, monthRange } from '../../lib/finance';
import { money, monthShort, round2 } from '../../lib/format';
import { Field, Input, Progress, Section, Select, cell, th } from '../ui/ui';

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

  return (
    <div>
      <Section title="Filtros">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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
            <BarChart data={series}><CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={50} /><Tooltip formatter={(v) => money(Number(v))} /><Legend />
              <Bar dataKey="Ingresos" fill="#0f172a" radius={[2, 2, 0, 0]} /><Bar dataKey="Gastos" fill="#94a3b8" radius={[2, 2, 0, 0]} /><Bar dataKey="Ahorro" fill="#059669" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <Section title="Gastos por categoría y cumplimiento del presupuesto">
        <table className="w-full">
          <thead><tr><th className={th}>Categoría</th><th className={`${th} text-right`}>Gastado</th><th className={`${th} text-right`}>Límite ({months.length} m)</th><th className={`${th} w-40`}>Cumplimiento</th></tr></thead>
          <tbody>
            {byCat.map(({ c, spent, limit }) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className={cell}>{c.name}</td><td className={`${cell} text-right tabular-nums`}>{money(spent)}</td>
                <td className={`${cell} text-right tabular-nums text-slate-500`}>{limit ? money(limit) : '—'}</td>
                <td className={cell}>{limit ? <Progress value={(spent / limit) * 100} /> : <span className="text-xs text-slate-400">sin límite</span>}</td>
              </tr>
            ))}
            {!byCat.length && <tr><td colSpan={4} className="py-6 text-center text-sm text-slate-400">Sin gastos en el periodo.</td></tr>}
          </tbody>
        </table>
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
            <LineChart data={proj}><CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={55} /><Tooltip formatter={(v) => money(Number(v))} />
              <Line type="monotone" dataKey="Ahorro" stroke="#059669" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-xs text-slate-500">Es una proyección: asume que cumples el plan de aportes configurado en cada meta.</p>
      </Section>
    </div>
  );
}
