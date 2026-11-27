import { useStore } from '../../store/store';
import { addMonths, netSalary, plannedContribution, summarize, transportExpected, workdaysInMonth, fixedExpected } from '../../lib/finance';
import { money, monthLabel, round2 } from '../../lib/format';
import { Alert, Field, NumInput, Section, cell, th } from '../ui/ui';

export default function Planner() {
  const { data, update, month } = useStore();
  const s = summarize(month, data);
  const st = data.settings;
  const setSt = (p: Partial<typeof st>) => update(d => ({ ...d, settings: { ...d.settings, ...p } }));
  const remoteBs = round2(st.remoteUsd * st.usdRate);

  const rowsMonth: [string, number, string?][] = [
    ['Salario esperado (neto)', s.salary],
    ['Ingresos adicionales registrados', s.extraIncome],
    ['Gastos fijos esperados', -s.fixedExpected, `incluye transporte: ${s.workdays} días × ${money(st.transportPerDay)}`],
    ['Aportes de ahorro planificados', -s.planned],
    ['Gastos variables registrados', -s.variableActual],
  ];
  const remaining = round2(s.salary + s.extraIncome - s.fixedExpected - s.planned - s.variableActual);

  const sc = (extra: number) => {
    const income = round2(s.salary + extra);
    return { income, afterFixed: round2(income - s.fixedExpected), afterPlan: round2(income - s.fixedExpected - s.planned), ratio: income ? s.planned / income : 0 };
  };
  const cur = sc(0), rem = sc(remoteBs);
  const future = Array.from({ length: 7 }, (_, i) => addMonths(month, i));

  return (
    <div>
      <Section title={`Vista mensual · ${monthLabel(month)}`}>
        <table className="w-full max-w-xl">
          <tbody>
            {rowsMonth.map(([l, v, n]) => (
              <tr key={l} className="border-t border-slate-100"><td className={cell}>{l}{n && <div className="text-xs text-slate-400">{n}</div>}</td><td className={`${cell} text-right tabular-nums`}>{money(v)}</td></tr>
            ))}
            <tr className="border-t border-slate-300 font-semibold"><td className={cell}>Dinero restante</td><td className={`${cell} text-right tabular-nums ${remaining < 0 ? 'text-red-600' : ''}`}>{money(remaining)}</td></tr>
            <tr><td className={`${cell} text-slate-500`}>Proyección de saldo al cierre</td><td className={`${cell} text-right tabular-nums text-slate-500`}>{money(s.projectedEnd)}</td></tr>
          </tbody>
        </table>
      </Section>

      <Section title="Próximos meses (proyección)">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Mes</th><th className={`${th} text-right`}>Días lab.</th><th className={`${th} text-right`}>Transporte</th><th className={`${th} text-right`}>Fijos</th><th className={`${th} text-right`}>Aportes plan</th><th className={`${th} text-right`}>Libre p/ variables</th></tr></thead>
            <tbody>
              {future.map(m => {
                const planned = plannedContribution(m, data); const fixed = fixedExpected(m, data);
                const free = round2(netSalary(st) - fixed - planned);
                return (
                  <tr key={m} className="border-t border-slate-100">
                    <td className={`${cell} capitalize`}>{monthLabel(m)}</td>
                    <td className={`${cell} text-right tabular-nums`}>{workdaysInMonth(m, st.holidays)}</td>
                    <td className={`${cell} text-right tabular-nums`}>{money(transportExpected(m, st))}</td>
                    <td className={`${cell} text-right tabular-nums`}>{money(fixed)}</td>
                    <td className={`${cell} text-right tabular-nums`}>{money(planned)}</td>
                    <td className={`${cell} text-right tabular-nums ${free < st.minVariable ? 'text-amber-700' : ''} ${free < 0 ? '!text-red-600' : ''}`}>{money(free)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Simulador de escenarios">
        <Alert level="info">Los USD de trabajo remoto son una <b>meta proyectada</b>, no un ingreso confirmado. No afectan tu presupuesto real hasta que registres el ingreso.</Alert>
        <div className="mt-4 grid max-w-md grid-cols-2 gap-3">
          <Field label="Ingreso remoto objetivo (USD/mes)"><NumInput value={st.remoteUsd} onChange={remoteUsd => setSt({ remoteUsd })} /></Field>
          <Field label="Tipo de cambio (Bs por USD)"><NumInput value={st.usdRate} onChange={usdRate => setSt({ usdRate })} /></Field>
        </div>
        <table className="mt-4 w-full max-w-xl">
          <thead><tr><th className={th} /><th className={`${th} text-right`}>Escenario actual</th><th className={`${th} text-right`}>Con trabajo remoto</th></tr></thead>
          <tbody>
            {([
              ['Ingreso mensual', cur.income, rem.income],
              ['Disponible tras gastos fijos', cur.afterFixed, rem.afterFixed],
              ['Libre tras fijos y aportes', cur.afterPlan, rem.afterPlan],
            ] as const).map(([l, a, b]) => (
              <tr key={l} className="border-t border-slate-100"><td className={cell}>{l}</td><td className={`${cell} text-right tabular-nums`}>{money(a)}</td><td className={`${cell} text-right tabular-nums text-slate-500`}>{money(b)} <span className="text-xs">(proy.)</span></td></tr>
            ))}
            <tr className="border-t border-slate-100"><td className={cell}>Aportes / ingreso</td><td className={`${cell} text-right tabular-nums`}>{Math.round(cur.ratio * 100)}%</td><td className={`${cell} text-right tabular-nums text-slate-500`}>{Math.round(rem.ratio * 100)}%</td></tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">USD {st.remoteUsd.toLocaleString('de-DE')} × {st.usdRate} = {money(remoteBs)} adicionales al mes.</p>
      </Section>
    </div>
  );
}
