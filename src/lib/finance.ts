import type { AppData, Goal, Settings, Subscription, Transaction } from '../types';
import { round2 } from './format';

export const monthOf = (d: string) => d.slice(0, 7);
export function addMonths(m: string, n: number): string {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export function monthRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let m = from; m <= to && out.length < 120; m = addMonths(m, 1)) out.push(m);
  return out;
}

export const netSalary = (s: Settings) => round2(s.grossSalary * (1 - s.afpRate / 100));
export const afpAmount = (s: Settings) => round2(s.grossSalary - netSalary(s));

/** Días laborales (lun–vie) del mes, descontando feriados configurados. */
export function workdaysInMonth(month: string, holidays: string[] = []): number {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  let n = 0;
  for (let d = 1; d <= days; d++) {
    const dow = new Date(y, m - 1, d).getDay();
    const iso = `${month}-${String(d).padStart(2, '0')}`;
    if (dow !== 0 && dow !== 6 && !holidays.includes(iso)) n++;
  }
  return n;
}

export function monthlyEquivalent(s: Subscription): number {
  if (s.period === 'yearly') return s.amount / 12;
  if (s.period === 'weekly') return (s.amount * 52) / 12;
  return s.amount;
}

export const transportExpected = (month: string, s: Settings) => round2(workdaysInMonth(month, s.holidays) * s.transportPerDay);
export const subsExpected = (subs: Subscription[]) =>
  round2(subs.filter(x => x.active).reduce((a, x) => a + monthlyEquivalent(x), 0));
export const fixedExpected = (month: string, d: AppData) => round2(subsExpected(d.subscriptions) + transportExpected(month, d.settings));

// ---------- Metas ----------
/** Objetivo = suma de partidas (real si existe, si no estimado); si no hay partidas, el monto definido. */
export const goalTarget = (g: Goal): number =>
  g.lines.length ? round2(g.lines.reduce((a, l) => a + (l.actual ?? l.estimated), 0)) : g.target ?? 0;

/** Ahorro REAL = aportes registrados − retiros registrados. */
export function goalSaved(g: Goal, txs: Transaction[]): number {
  return round2(txs.reduce((a, t) =>
    t.goalId !== g.id ? a : t.type === 'goal_contribution' ? a + t.amount : t.type === 'goal_withdrawal' ? a - t.amount : a, 0));
}
export const plannedFor = (g: Goal, month: string) => g.plan.find(p => p.month === month)?.amount ?? 0;
export const goalPlannedRemaining = (g: Goal, fromMonth: string) =>
  round2(g.plan.filter(p => p.month >= fromMonth).reduce((a, p) => a + p.amount, 0));

/** Aporte mensual recomendado = faltante / meses hasta la fecha límite (incluye el mes actual). */
export function recommended(g: Goal, saved: number, month: string) {
  const remaining = Math.max(0, goalTarget(g) - saved);
  if (!g.deadline || remaining <= 0) return { remaining, monthsLeft: 0, monthly: null as number | null };
  const last = addMonths(monthOf(g.deadline), -1); // se ahorra hasta el mes anterior a la fecha
  const monthsLeft = Math.max(1, monthRange(month, last).length);
  return { remaining, monthsLeft, monthly: round2(remaining / monthsLeft) };
}

/** Aportes planificados del mes según la estrategia (sin duplicar ahorro general + metas). */
export function plannedContribution(month: string, d: AppData): number {
  const active = d.goals.filter(g => g.status !== 'done');
  if (d.settings.strategy === 'plan') return round2(active.reduce((a, g) => a + plannedFor(g, month), 0));
  if (d.settings.strategy === 'percent') return round2(netSalary(d.settings) * d.settings.savingsPercent / 100);
  return 0;
}

// ---------- Resumen mensual ----------
export const SALARY_CAT = 'c-salario';
const catKind = (d: AppData, id?: string) => d.categories.find(c => c.id === id)?.kind;

export function summarize(month: string, d: AppData) {
  const txs = d.transactions.filter(t => monthOf(t.date) === month);
  const sum = (f: (t: Transaction) => boolean) => round2(txs.filter(f).reduce((a, t) => a + t.amount, 0));
  const salaryReceived = sum(t => t.type === 'income' && t.categoryId === SALARY_CAT);
  const incomeReceived = sum(t => t.type === 'income');
  const extraIncome = round2(incomeReceived - salaryReceived);
  const expenses = sum(t => t.type === 'expense');
  const fixedActual = sum(t => t.type === 'expense' && catKind(d, t.categoryId) === 'fixed');
  const variableActual = round2(expenses - fixedActual);
  const contrib = sum(t => t.type === 'goal_contribution');
  const withdrawn = sum(t => t.type === 'goal_withdrawal');
  const contributionsNet = round2(contrib - withdrawn);

  const salary = netSalary(d.settings);
  const fixedExp = fixedExpected(month, d);
  const planned = plannedContribution(month, d);
  const availableAfterFixed = round2(salary - fixedExp);
  const leftoverAfterPlan = round2(availableAfterFixed - planned);
  const spendBudget = round2(salary + extraIncome - planned);

  const projectedIncome = round2(Math.max(salaryReceived, salary) + extraIncome);
  const projectedExpenses = round2(expenses + Math.max(0, fixedExp - fixedActual));
  const projectedEnd = round2(projectedIncome - projectedExpenses - Math.max(contributionsNet, planned));

  return {
    month, salary, salaryReceived, incomeReceived, extraIncome, expenses, fixedActual, variableActual,
    contributionsNet, fixedExpected: fixedExp, transport: transportExpected(month, d.settings),
    workdays: workdaysInMonth(month, d.settings.holidays), planned, availableAfterFixed, leftoverAfterPlan,
    spendBudget, consumedPct: spendBudget > 0 ? (expenses / spendBudget) * 100 : 0,
    balance: round2(incomeReceived - expenses - contributionsNet), projectedEnd,
  };
}
export type MonthSummary = ReturnType<typeof summarize>;

/** Saldo real de una cuenta. Aportes a metas NO lo alteran (reasignación); transferencias se cuentan una sola vez. */
export function accountBalance(id: string, d: AppData): number {
  let b = d.accounts.find(a => a.id === id)?.opening ?? 0;
  for (const t of d.transactions) {
    if (t.type === 'income' && t.accountId === id) b += t.amount;
    else if (t.type === 'expense' && t.accountId === id) b -= t.amount;
    else if (t.type === 'transfer') { if (t.accountId === id) b -= t.amount; if (t.toAccountId === id) b += t.amount; }
  }
  return round2(b);
}

export const spentInCategory = (d: AppData, catId: string, month: string) =>
  round2(d.transactions.filter(t => t.type === 'expense' && t.categoryId === catId && monthOf(t.date) === month).reduce((a, t) => a + t.amount, 0));

export function alerts(month: string, d: AppData): { level: 'warn' | 'bad'; text: string }[] {
  const s = summarize(month, d); const out: { level: 'warn' | 'bad'; text: string }[] = [];
  const st = d.settings;
  if (s.planned > 0 && s.planned / s.salary > st.maxContribRatio)
    out.push({ level: 'warn', text: `Los aportes planificados son el ${Math.round(s.planned / s.salary * 100)}% de tu salario neto (alerta sobre ${Math.round(st.maxContribRatio * 100)}%).` });
  if (s.leftoverAfterPlan < 0)
    out.push({ level: 'bad', text: 'Presupuesto no sostenible: gastos fijos + aportes superan tu ingreso.' });
  else if (s.leftoverAfterPlan < st.minVariable)
    out.push({ level: 'warn', text: `Tras fijos y aportes te quedan Bs ${s.leftoverAfterPlan.toFixed(2)} para gastos variables, bajo el mínimo configurado (Bs ${st.minVariable}).` });
  for (const c of d.categories) {
    const lim = d.budgets[c.id]; if (!lim) continue;
    const spent = spentInCategory(d, c.id, month);
    if (spent > lim) out.push({ level: 'bad', text: `${c.name}: superaste el límite (${spent.toFixed(2)} / ${lim.toFixed(2)}).` });
    else if (spent >= lim * 0.8) out.push({ level: 'warn', text: `${c.name}: llevas el ${Math.round(spent / lim * 100)}% del límite.` });
  }
  return out;
}
