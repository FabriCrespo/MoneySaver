import { useStore } from '../../store/store';
import { afpAmount, netSalary, workdaysInMonth } from '../../lib/finance';
import { money, uid } from '../../lib/format';
import type { Strategy } from '../../types';
import { Button, Field, Input, NumInput, Section, Select } from '../ui/ui';

export default function SettingsView() {
  const { data, update, reset, month } = useStore();
  const st = data.settings;
  const set = (p: Partial<typeof st>) => update(d => ({ ...d, settings: { ...d.settings, ...p } }));

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'moneysaver-backup.json'; a.click();
  };
  const importJson = (f?: File) => f?.text().then(t => { try { const j = JSON.parse(t); if (j.transactions && j.goals) update(() => j); else alert('Archivo inválido'); } catch { alert('Archivo inválido'); } });

  return (
    <div className="max-w-2xl">
      <Section title="Ingresos">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Salario bruto (Bs)"><NumInput value={st.grossSalary} onChange={grossSalary => set({ grossSalary })} /></Field>
          <Field label="Aporte AFP (%)"><NumInput value={st.afpRate} onChange={afpRate => set({ afpRate })} /></Field>
        </div>
        <p className="mt-2 text-sm text-slate-600">AFP: -{money(afpAmount(st))} · <b>Salario neto: {money(netSalary(st))}</b> (base del presupuesto)</p>
      </Section>

      <Section title="Transporte laboral">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Costo por día laboral (Bs)"><NumInput value={st.transportPerDay} onChange={transportPerDay => set({ transportPerDay })} /></Field>
          <Field label="Feriados / días no laborales (YYYY-MM-DD, separados por coma)"><Input defaultValue={st.holidays.join(', ')} onBlur={e => set({ holidays: e.target.value.split(',').map(x => x.trim()).filter(Boolean) })} /></Field>
        </div>
        <p className="mt-2 text-sm text-slate-600">{month}: {workdaysInMonth(month, st.holidays)} días laborales (lun–vie).</p>
      </Section>

      <Section title="Estrategia de ahorro">
        <Field label="Cómo se calculan los aportes mensuales planificados">
          <Select value={st.strategy} onChange={e => set({ strategy: e.target.value as Strategy })}>
            <option value="plan">Plan de aportes de cada meta (sin ahorro general extra)</option>
            <option value="percent">Porcentaje del salario neto (reemplaza el plan por meta)</option>
            <option value="none">Sin ahorro planificado</option>
          </Select>
        </Field>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {st.strategy === 'percent' && <Field label="% del salario neto"><NumInput value={st.savingsPercent} onChange={savingsPercent => set({ savingsPercent })} /></Field>}
          <Field label="Alerta si aportes > % del neto"><NumInput value={st.maxContribRatio * 100} onChange={v => set({ maxContribRatio: v / 100 })} /></Field>
          <Field label="Mínimo mensual p/ variables (Bs)"><NumInput value={st.minVariable} onChange={minVariable => set({ minVariable })} /></Field>
        </div>
        <p className="mt-2 text-xs text-slate-500">Solo una estrategia está activa a la vez, así el ahorro nunca se cuenta dos veces.</p>
      </Section>

      <Section title="Cuentas (saldo inicial)">
        {data.accounts.map(a => (
          <div key={a.id} className="mb-2 grid grid-cols-[1fr_8rem_1.5rem] gap-2">
            <Input value={a.name} onChange={e => update(d => ({ ...d, accounts: d.accounts.map(x => x.id === a.id ? { ...x, name: e.target.value } : x) }))} />
            <NumInput value={a.opening} onChange={opening => update(d => ({ ...d, accounts: d.accounts.map(x => x.id === a.id ? { ...x, opening } : x) }))} />
            {data.accounts.length > 1 && !data.transactions.some(t => t.accountId === a.id || t.toAccountId === a.id) && <button className="text-red-500" onClick={() => update(d => ({ ...d, accounts: d.accounts.filter(x => x.id !== a.id) }))}>✕</button>}
          </div>
        ))}
        <Button variant="ghost" onClick={() => update(d => ({ ...d, accounts: [...d.accounts, { id: 'a-' + uid(), name: 'Nueva cuenta', opening: 0 }] }))}>+ Cuenta</Button>
      </Section>

      <Section title="Datos">
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={exportJson}>Exportar respaldo</Button>
          <label className="cursor-pointer rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Importar<input type="file" accept="application/json" hidden onChange={e => importJson(e.target.files?.[0])} /></label>
          <Button variant="danger" onClick={() => confirm('Se borrarán todos tus datos y se restaurarán los iniciales. ¿Continuar?') && reset()}>Restablecer</Button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Los datos se guardan en este navegador. Haz respaldos hasta conectar Supabase.</p>
      </Section>
    </div>
  );
}
