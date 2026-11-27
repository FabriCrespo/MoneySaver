import { useState } from 'react';
import { useStore } from '../../store/store';
import { goalPlannedRemaining, goalSaved, goalTarget, plannedFor, recommended } from '../../lib/finance';
import { fmtDate, money, pct, todayISO, uid } from '../../lib/format';
import type { Goal, GoalStatus } from '../../types';
import { Badge, Button, Field, Input, NumInput, Progress, Section, Select, Stat } from '../ui/ui';

const STATUS: Record<GoalStatus, string> = { active: 'Activa', pending: 'Pendiente', done: 'Completada' };

function GoalCard({ g }: { g: Goal }) {
  const { data, update, month } = useStore();
  const [open, setOpen] = useState(false);
  const [hist, setHist] = useState(false);
  const [amt, setAmt] = useState(0);
  const saved = goalSaved(g, data.transactions);
  const target = goalTarget(g);
  const rec = recommended(g, saved, month);
  const p = target ? (saved / target) * 100 : 0;
  const patch = (x: Partial<Goal>) => update(d => ({ ...d, goals: d.goals.map(y => y.id === g.id ? { ...y, ...x } : y) }));
  const txs = data.transactions.filter(t => t.goalId === g.id).sort((a, b) => b.date.localeCompare(a.date));

  const contribute = (sign: 1 | -1) => {
    if (amt <= 0) return;
    if (sign === -1 && amt > saved) return alert('No puedes retirar más de lo ahorrado.');
    update(d => ({ ...d, transactions: [...d.transactions, {
      id: uid(), type: sign === 1 ? 'goal_contribution' : 'goal_withdrawal', description: `${sign === 1 ? 'Aporte a' : 'Retiro de'} ${g.name}`,
      amount: amt, date: todayISO(), goalId: g.id, accountId: d.accounts[0].id,
    }] }));
    setAmt(0);
  };
  const planned = plannedFor(g, month);

  return (
    <article className="border-b border-slate-200 py-6 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{g.icon} {g.name}</h3>
          <div className="mt-1 flex flex-wrap gap-2"><Badge>Prioridad {g.priority}</Badge><Badge>{STATUS[g.status]}</Badge>{g.deadline && <Badge>Límite {fmtDate(g.deadline)}</Badge>}</div>
        </div>
        <Button variant="ghost" onClick={() => setOpen(!open)}>{open ? 'Cerrar' : 'Editar'}</Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Objetivo" value={target ? money(target) : 'Por definir'} />
        <Stat label="Ahorrado real" value={money(saved)} tone="good" />
        <Stat label="Falta" value={target ? money(rec.remaining) : '—'} />
        <Stat label="Recomendado / mes" value={rec.monthly !== null ? money(rec.monthly) : '—'} sub={rec.monthly !== null ? `${rec.monthsLeft} meses` : 'requiere fecha límite'} />
      </div>
      <div className="mt-3"><Progress value={p} tone="plain" /><div className="mt-1 text-xs text-slate-500">{pct(p)} completado · planificado restante {money(goalPlannedRemaining(g, month))} (no es ahorro real){planned ? ` · este mes: ${money(planned)}` : ''}</div></div>
      {g.notes && <p className="mt-2 text-xs text-slate-500">{g.notes}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="w-32"><Field label="Monto (Bs)"><NumInput value={amt} onChange={setAmt} /></Field></div>
        <Button onClick={() => contribute(1)}>Aportar</Button>
        <Button variant="ghost" onClick={() => contribute(-1)}>Retirar</Button>
        <Button variant="ghost" onClick={() => setHist(!hist)}>Historial ({txs.length})</Button>
      </div>
      {hist && (
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {txs.map(t => <li key={t.id} className="flex justify-between py-1.5"><span>{fmtDate(t.date)} · {t.type === 'goal_contribution' ? 'Aporte' : 'Retiro'}</span><span className="tabular-nums">{t.type === 'goal_contribution' ? '+' : '-'}{money(t.amount).replace('-', '')}</span></li>)}
          {!txs.length && <li className="py-2 text-slate-400">Sin aportes todavía.</li>}
        </ul>
      )}

      {open && (
        <div className="mt-5 space-y-5 rounded-md bg-slate-50 p-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Field label="Nombre" className="col-span-2"><Input value={g.name} onChange={e => patch({ name: e.target.value })} /></Field>
            <Field label="Icono"><Input value={g.icon} onChange={e => patch({ icon: e.target.value })} /></Field>
            <Field label="Prioridad"><NumInput value={g.priority} onChange={priority => patch({ priority })} step="1" /></Field>
            <Field label="Estado"><Select value={g.status} onChange={e => patch({ status: e.target.value as GoalStatus })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="Fecha límite"><Input type="date" value={g.deadline ?? ''} onChange={e => patch({ deadline: e.target.value || undefined })} /></Field>
            {!g.lines.length && <Field label="Monto objetivo (Bs)"><NumInput value={g.target ?? 0} onChange={target => patch({ target: target || null })} /></Field>}
            <Field label="Notas" className="col-span-2 md:col-span-3"><Input value={g.notes ?? ''} onChange={e => patch({ notes: e.target.value })} /></Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Partidas (estimado → real)</span>
              <button className="underline" onClick={() => patch({ lines: [...g.lines, { id: uid(), label: 'Nueva partida', estimated: 0, actual: null }] })}>+ partida</button>
            </div>
            {g.lines.map(l => (
              <div key={l.id} className="mb-1.5 grid grid-cols-[1fr_6rem_6rem_1.5rem] gap-2">
                <Input value={l.label} onChange={e => patch({ lines: g.lines.map(x => x.id === l.id ? { ...x, label: e.target.value } : x) })} />
                <NumInput value={l.estimated} onChange={estimated => patch({ lines: g.lines.map(x => x.id === l.id ? { ...x, estimated } : x) })} title="Estimado" />
                <Input type="number" step="0.01" placeholder="Real" value={l.actual ?? ''} onChange={e => patch({ lines: g.lines.map(x => x.id === l.id ? { ...x, actual: e.target.value === '' ? null : parseFloat(e.target.value) } : x) })} />
                <button className="text-red-500" onClick={() => patch({ lines: g.lines.filter(x => x.id !== l.id) })}>✕</button>
              </div>
            ))}
            {g.lines.length > 0 && <p className="text-xs text-slate-400">El objetivo usa el importe real cuando existe; si no, el estimado.</p>}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Plan de aportes mensuales (planificado, no ahorrado)</span>
              <button className="underline" onClick={() => patch({ plan: [...g.plan, { month, amount: 0 }] })}>+ mes</button>
            </div>
            {g.plan.map((e, i) => (
              <div key={i} className="mb-1.5 grid grid-cols-[8rem_8rem_1.5rem] gap-2">
                <Input type="month" value={e.month} onChange={ev => patch({ plan: g.plan.map((x, j) => j === i ? { ...x, month: ev.target.value } : x) })} />
                <NumInput value={e.amount} onChange={amount => patch({ plan: g.plan.map((x, j) => j === i ? { ...x, amount } : x) })} />
                <button className="text-red-500" onClick={() => patch({ plan: g.plan.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            {g.plan.length > 0 && <p className="text-xs text-slate-400">Suma del plan: {money(g.plan.reduce((a, x) => a + x.amount, 0))}</p>}
          </div>
          <Button variant="danger" onClick={() => confirm('¿Eliminar meta? Sus aportes quedarán huérfanos.') && update(d => ({ ...d, goals: d.goals.filter(x => x.id !== g.id), transactions: d.transactions.filter(t => t.goalId !== g.id) }))}>Eliminar meta y sus aportes</Button>
        </div>
      )}
    </article>
  );
}

export default function Goals() {
  const { data, update } = useStore();
  const add = () => update(d => ({ ...d, goals: [...d.goals, { id: 'g-' + uid(), name: 'Nueva meta', icon: '🎯', priority: d.goals.length + 1, status: 'pending', target: null, lines: [], plan: [] }] }));
  return (
    <Section title="Metas de ahorro" action={<Button variant="ghost" onClick={add}>+ Nueva meta</Button>}>
      {[...data.goals].sort((a, b) => a.priority - b.priority).map(g => <GoalCard key={g.id} g={g} />)}
    </Section>
  );
}
