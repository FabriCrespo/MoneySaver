-- Esquema sugerido para migrar a Supabase (aún no conectado).
create table accounts (id text primary key, user_id uuid default auth.uid(), name text not null, opening numeric(14,2) default 0);
create table categories (id text primary key, user_id uuid default auth.uid(), name text not null, kind text check (kind in ('fixed','variable','income')));
create table goals (id text primary key, user_id uuid default auth.uid(), name text, icon text, priority int, status text, target numeric(14,2), deadline date, notes text, lines jsonb default '[]', plan jsonb default '[]');
create table subscriptions (id text primary key, user_id uuid default auth.uid(), name text, amount numeric(14,2), period text, next_date date, active boolean default true, category_id text references categories(id));
create table transactions (
  id text primary key, user_id uuid default auth.uid(),
  type text check (type in ('income','expense','transfer','goal_contribution','goal_withdrawal')),
  description text, amount numeric(14,2) not null check (amount > 0), date date not null,
  category_id text references categories(id), account_id text references accounts(id),
  to_account_id text references accounts(id), goal_id text references goals(id), notes text
);
create table settings (user_id uuid primary key default auth.uid(), data jsonb not null);
create table budgets (user_id uuid default auth.uid(), category_id text references categories(id), monthly_limit numeric(14,2), primary key (user_id, category_id));
-- Activar RLS en todas las tablas y política: using (user_id = auth.uid()).
