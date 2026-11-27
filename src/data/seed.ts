import type { AppData, Goal } from '../types';

const line = (id: string, label: string, estimated: number) => ({ id, label, estimated, actual: null });

const brasil: Goal = {
  id: 'g-brasil', name: 'Viaje a Brasil (Río de Janeiro)', icon: '✈️', priority: 1, status: 'active',
  target: null, deadline: '2027-06-03',
  notes: '3–7 junio 2027. Salida preferida VVI (Santa Cruz) si es más económico; llegada GIG o SDU. Equipaje facturado obligatorio. Comparar costo total CBBA vs VVI incluyendo bus. Importes = estimaciones, no compras confirmadas.',
  lines: [
    line('l1', 'Vuelo internacional', 5900),
    line('l2', 'Bus Cochabamba–Santa Cruz (ida y vuelta)', 400),
    line('l3', 'Equipaje y traslados aeroportuarios', 500),
    line('l4', 'Alojamiento', 1800),
    line('l5', 'Alimentación', 1000),
    line('l6', 'Actividades y transporte local', 700),
    line('l7', 'Fondo de emergencia del viaje', 700),
  ],
  plan: [
    { month: '2026-12', amount: 1834 }, { month: '2027-01', amount: 1834 }, { month: '2027-02', amount: 1834 },
    { month: '2027-03', amount: 1834 }, { month: '2027-04', amount: 1834 }, { month: '2027-05', amount: 1830 },
  ],
};

export function seedData(): AppData {
  return {
    version: 2,
    accounts: [
      { id: 'a-main', name: 'Cuenta principal', opening: 0 },
      { id: 'a-cash', name: 'Efectivo', opening: 0 },
      { id: 'a-save', name: 'Cuenta de ahorros', opening: 0 },
    ],
    categories: [
      { id: 'c-alim', name: 'Alimentación', kind: 'variable' },
      { id: 'c-trans', name: 'Transporte', kind: 'fixed' },
      { id: 'c-gym', name: 'Gimnasio', kind: 'fixed' },
      { id: 'c-subs', name: 'Suscripciones', kind: 'fixed' },
      { id: 'c-compras', name: 'Compras personales', kind: 'variable' },
      { id: 'c-entre', name: 'Entretenimiento', kind: 'variable' },
      { id: 'c-salud', name: 'Salud', kind: 'variable' },
      { id: 'c-edu', name: 'Educación', kind: 'variable' },
      { id: 'c-viajes', name: 'Viajes', kind: 'variable' },
      { id: 'c-serv', name: 'Servicios', kind: 'fixed' },
      { id: 'c-otros', name: 'Otros', kind: 'variable' },
      { id: 'c-salario', name: 'Salario', kind: 'income' },
      { id: 'c-free', name: 'Freelance', kind: 'income' },
      { id: 'c-bono', name: 'Bono', kind: 'income' },
      { id: 'c-otroin', name: 'Otro ingreso', kind: 'income' },
    ],
    transactions: [],
    goals: [
      brasil,
      { id: 'g-fondo', name: 'Fondo de emergencia', icon: '🛟', priority: 2, status: 'active', target: null, lines: [], plan: [], notes: 'Define el monto objetivo. Dinero separado de viajes y compras.' },
      { id: 'g-iphone', name: 'iPhone 17 (256 GB)', icon: '📱', priority: 3, status: 'pending', target: 11780, lines: [], plan: [], notes: 'Precio de referencia, sujeto a confirmación. Actualiza cuando encuentres una oferta.' },
      {
        id: 'g-olivia', name: 'Concierto Olivia Rodrigo (Argentina)', icon: '🎤', priority: 4, status: 'pending', target: null, deadline: '2027-09-30', plan: [],
        notes: 'Evento no confirmado. Presupuesto por definir.',
        lines: ['Entradas', 'Vuelos', 'Alojamiento', 'Transporte', 'Alimentación'].map((l, i) => line('o' + i, l, 0)),
      },
      {
        id: 'g-sanz', name: 'Concierto Alejandro Sanz (Bolivia)', icon: '🎶', priority: 5, status: 'pending', target: null, plan: [],
        notes: 'Fecha y presupuesto por confirmar.',
        lines: ['Entradas', 'Transporte', 'Alojamiento', 'Alimentación'].map((l, i) => line('s' + i, l, 0)),
      },
    ],
    subscriptions: [
      { id: 's-gym', name: 'Gimnasio', amount: 300, period: 'monthly', nextDate: '2026-12-01', active: true, categoryId: 'c-gym' },
      { id: 's-gpt', name: 'ChatGPT Go', amount: 59.13, period: 'monthly', nextDate: '2026-12-01', active: true, categoryId: 'c-subs' },
      { id: 's-apple', name: 'Apple Music Individual', amount: 76.91, period: 'monthly', nextDate: '2026-12-01', active: true, categoryId: 'c-subs' },
      { id: 's-gcp', name: 'Google Cloud', amount: 10, period: 'monthly', nextDate: '2026-12-01', active: true, categoryId: 'c-subs' },
    ],
    budgets: {},
    settings: {
      grossSalary: 4000, afpRate: 12.71, transportPerDay: 6, holidays: [],
      usdRate: 6.96, remoteUsd: 1000, strategy: 'plan', savingsPercent: 25,
      maxContribRatio: 0.5, minVariable: 1200,
    },
  };
}
