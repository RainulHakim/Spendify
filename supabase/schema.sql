-- Spendify schema
-- Run this once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).

-- ---------------------------------------------------------------------------
-- Accounts: your payment methods. Fully user-managed from the Settings page,
-- so adding a new card later never requires a code or Shortcut change.
-- ---------------------------------------------------------------------------
-- `color` holds a palette SLOT NAME, not a hex value. The app resolves each
-- slot to a different hex in light and dark mode, so charts stay legible in
-- both. Valid slots are the eight validated categorical hues plus gray.
create domain palette_slot as text
  check (value in ('blue','orange','aqua','yellow','magenta','green','violet','red','gray'));

create table if not exists accounts (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  kind        text not null default 'credit' check (kind in ('credit', 'debit', 'cash')),
  last4       text,
  color       palette_slot not null default 'gray',
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Categories: one table for both sides of the ledger. Income sources like
-- "Work Study" or "Parents" are just categories with kind = 'income'.
-- monthly_budget_cents is optional; when null the overspending check falls
-- back to that category's trailing 3-month average.
-- ---------------------------------------------------------------------------

create table if not exists categories (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  kind                 text not null check (kind in ('expense', 'income')),
  color                palette_slot not null default 'gray',
  monthly_budget_cents bigint,
  is_active            boolean not null default true,
  sort_order           int not null default 0,
  created_at           timestamptz not null default now(),
  unique (name, kind)
);

-- ---------------------------------------------------------------------------
-- Transactions. Money is stored as integer cents, never floating point.
-- amount_cents is always positive; `direction` carries the sign.
-- ---------------------------------------------------------------------------
create table if not exists transactions (
  id           uuid primary key default gen_random_uuid(),
  amount_cents bigint not null check (amount_cents > 0),
  direction    text not null check (direction in ('expense', 'income')),
  account_id   uuid references accounts(id) on delete set null,
  category_id  uuid references categories(id) on delete set null,
  merchant     text,
  note         text,
  occurred_at  timestamptz not null default now(),
  source       text not null default 'web' check (source in ('web', 'shortcut')),
  created_at   timestamptz not null default now()
);

create index if not exists transactions_occurred_at_idx on transactions (occurred_at desc);
create index if not exists transactions_category_idx    on transactions (category_id);
create index if not exists transactions_account_idx     on transactions (account_id);

-- ---------------------------------------------------------------------------
-- Lock the tables down. All app access goes through the Next.js server using
-- the service role key, which bypasses RLS. Enabling RLS with no policies
-- means a leaked anon key still reads nothing.
-- ---------------------------------------------------------------------------
alter table accounts     enable row level security;
alter table categories   enable row level security;
alter table transactions enable row level security;

-- ---------------------------------------------------------------------------
-- Seed data. Edit or delete any of this later from the Settings page.
-- ---------------------------------------------------------------------------
-- Your cards, from your note. Add more any time from the Settings page.
insert into accounts (name, kind, last4, color, sort_order) values
  ('Wells Fargo Debit', 'debit',  null, 'blue',   1),
  ('Discover It',       'credit', null, 'orange', 2),
  ('Cash',              'cash',   null, 'aqua',   3)
on conflict do nothing;

-- Slots are assigned in the validated palette order. The ninth and beyond are
-- deliberately gray: the breakdown chart shows the top 7 and folds the rest
-- into "Other" rather than inventing new hues.
insert into categories (name, kind, color, sort_order) values
  ('Groceries',      'expense', 'blue',    1),
  ('Eating Out',     'expense', 'orange',  2),
  ('Rent',           'expense', 'aqua',    3),
  ('Transport',      'expense', 'yellow',  4),
  ('Subscriptions',  'expense', 'magenta', 5),
  ('Shopping',       'expense', 'green',   6),
  ('School',         'expense', 'violet',  7),
  ('Fun',            'expense', 'red',     8),
  ('Other',          'expense', 'gray',    99),
  ('Work Study',     'income',  'blue',    1),
  ('Parents',        'income',  'orange',  2),
  ('Scholarship',    'income',  'aqua',    3),
  ('Refund',         'income',  'yellow',  4),
  ('Gift',           'income',  'magenta', 5),
  ('Other Income',   'income',  'gray',    99)
on conflict do nothing;
