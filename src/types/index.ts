export type TxType = 'income' | 'expense' | 'transfer' | 'goal_contribution' | 'goal_withdrawal';
export type CategoryKind = 'fixed' | 'variable' | 'income';

export interface Account { id: string; name: string; opening: number }
export interface Category { id: string; name: string; kind: CategoryKind }

export interface Transaction {
  id: string;
  type: TxType;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  categoryId?: string;
  accountId: string; // cuenta origen
  toAccountId?: string; // solo transferencias
  goalId?: string; // solo aportes / retiros
  notes?: string;
}

export interface GoalLine { id: string; label: string; estimated: number; actual?: number | null }
export interface PlanEntry { month: string; amount: number } // YYYY-MM
export type GoalStatus = 'active' | 'pending' | 'done';

export interface Goal {
  id: string;
  name: string;
  icon: string;
  priority: number;
  status: GoalStatus;
  target: number | null; // usado cuando no hay partidas
  deadline?: string; // YYYY-MM-DD
  lines: GoalLine[];
  plan: PlanEntry[];
  notes?: string;
}

export type Period = 'weekly' | 'monthly' | 'yearly';
export interface Subscription {
  id: string; name: string; amount: number; period: Period;
  nextDate: string; active: boolean; categoryId: string;
}

export type Strategy = 'plan' | 'percent' | 'none';
export interface Settings {
  grossSalary: number;
  afpRate: number; // %
  transportPerDay: number;
  holidays: string[]; // YYYY-MM-DD no laborales
  usdRate: number; // BOB por USD
  remoteUsd: number; // meta, NO ingreso real
  strategy: Strategy;
  savingsPercent: number;
  maxContribRatio: number; // alerta si aportes / salario neto supera esto
  minVariable: number; // mínimo mensual razonable para gastos variables
}

export interface AppData {
  version: number;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  goals: Goal[];
  subscriptions: Subscription[];
  budgets: Record<string, number>; // categoryId -> límite mensual
  settings: Settings;
}
