import { dayOfMonth, daysInMonth, monthProgress, type MonthKey } from "./dates";
import type { Account, Category, TransactionRow } from "./types";

export type Slice = {
  id: string;
  name: string;
  color: string;
  cents: number;
  share: number; // 0..1 of the side's total
  txCount: number;
};

export type CategorySlice = Slice & {
  budgetCents: number | null;
  /** true when the budget is a trailing 3-month average, not one you set. */
  budgetIsImplicit: boolean;
};

export type MonthSummary = {
  key: MonthKey;
  expenseCents: number;
  incomeCents: number;
  netCents: number;
  txCount: number;
  expenseByCategory: CategorySlice[];
  incomeByCategory: Slice[];
  expenseByAccount: Slice[];
  /** Cumulative spend per day-of-month, for the pace chart. */
  cumulative: { day: number; cents: number }[];
  elapsedDays: number;
  totalDays: number;
  isCurrentMonth: boolean;
};

const UNCATEGORIZED = { id: "none", name: "Uncategorized", color: "#94a3b8" };
const NO_ACCOUNT = { id: "none", name: "Unassigned", color: "#94a3b8" };

type Tally = { cents: number; count: number };

function bump(map: Map<string, Tally>, key: string, cents: number) {
  const entry = map.get(key);
  if (entry) {
    entry.cents += cents;
    entry.count += 1;
  } else {
    map.set(key, { cents, count: 1 });
  }
}

function toSlices(
  totals: Map<string, Tally>,
  lookup: (id: string) => { name: string; color: string },
  grandTotal: number,
): Slice[] {
  return [...totals.entries()]
    .map(([id, tally]) => ({
      id,
      cents: tally.cents,
      txCount: tally.count,
      share: grandTotal > 0 ? tally.cents / grandTotal : 0,
      ...lookup(id),
    }))
    .sort((a, b) => b.cents - a.cents);
}

/**
 * Roll a month's transactions into everything the dashboard renders.
 *
 * `trailingByCategory` maps a category id to its totals for the preceding
 * months, used to infer a budget for categories you haven't set one on.
 */
export function summarizeMonth(
  key: MonthKey,
  transactions: TransactionRow[],
  categories: Category[],
  accounts: Account[],
  trailingByCategory: Map<string, number[]> = new Map(),
  now: Date = new Date(),
): MonthSummary {
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const accountById = new Map(accounts.map((a) => [a.id, a]));

  const expenseByCat = new Map<string, Tally>();
  const incomeByCat = new Map<string, Tally>();
  const expenseByAcct = new Map<string, Tally>();
  const perDay = new Map<number, number>();

  let expenseCents = 0;
  let incomeCents = 0;

  for (const tx of transactions) {
    const catKey = tx.category_id ?? UNCATEGORIZED.id;

    if (tx.direction === "expense") {
      expenseCents += tx.amount_cents;
      bump(expenseByCat, catKey, tx.amount_cents);
      bump(expenseByAcct, tx.account_id ?? NO_ACCOUNT.id, tx.amount_cents);

      const day = dayOfMonth(tx.occurred_at);
      perDay.set(day, (perDay.get(day) ?? 0) + tx.amount_cents);
    } else {
      incomeCents += tx.amount_cents;
      bump(incomeByCat, catKey, tx.amount_cents);
    }
  }

  const lookupCategory = (id: string) => {
    const c = categoryById.get(id);
    return c
      ? { name: c.name, color: c.color }
      : { name: UNCATEGORIZED.name, color: UNCATEGORIZED.color };
  };
  const lookupAccount = (id: string) => {
    const a = accountById.get(id);
    return a
      ? { name: a.name, color: a.color }
      : { name: NO_ACCOUNT.name, color: NO_ACCOUNT.color };
  };

  const expenseByCategory: CategorySlice[] = toSlices(
    expenseByCat,
    lookupCategory,
    expenseCents,
  ).map((slice) => {
    const category = categoryById.get(slice.id);
    const explicit = category?.monthly_budget_cents ?? null;

    if (explicit && explicit > 0) {
      return { ...slice, budgetCents: explicit, budgetIsImplicit: false };
    }

    // Fall back to the trailing average so the app is useful before you've
    // set a single budget. Needs at least two prior months to mean anything.
    const history = (trailingByCategory.get(slice.id) ?? []).filter((n) => n > 0);
    if (history.length >= 2) {
      const avg = Math.round(history.reduce((a, b) => a + b, 0) / history.length);
      return { ...slice, budgetCents: avg, budgetIsImplicit: true };
    }

    return { ...slice, budgetCents: null, budgetIsImplicit: false };
  });

  const { elapsed, total, isCurrent } = monthProgress(key, now);
  const lastDay = isCurrent ? elapsed : daysInMonth(key);

  const cumulative: { day: number; cents: number }[] = [];
  let running = 0;
  for (let day = 1; day <= lastDay; day++) {
    running += perDay.get(day) ?? 0;
    cumulative.push({ day, cents: running });
  }

  return {
    key,
    expenseCents,
    incomeCents,
    netCents: incomeCents - expenseCents,
    txCount: transactions.length,
    expenseByCategory,
    incomeByCategory: toSlices(incomeByCat, lookupCategory, incomeCents),
    expenseByAccount: toSlices(expenseByAcct, lookupAccount, expenseCents),
    cumulative,
    elapsedDays: elapsed,
    totalDays: total,
    isCurrentMonth: isCurrent,
  };
}

export type Alert = {
  categoryId: string;
  category: string;
  color: string;
  level: "over" | "pace";
  spentCents: number;
  budgetCents: number;
  projectedCents: number;
  budgetIsImplicit: boolean;
  message: string;
};

/**
 * Flag overspending early by projecting the month's pace rather than waiting
 * for the total to cross the line. Spending $80 of a $100 budget on the 8th
 * is a problem; on the 28th it isn't.
 *
 * Two guards keep the projection honest. Rent and annual subscriptions land as
 * one big charge on day 1 — extrapolating that to a full month would scream
 * about every fixed cost you have. So a *pace* warning needs at least a week of
 * data and more than one purchase in the category; below that there is no rate
 * to extrapolate, only a single event. Categories that have genuinely blown
 * their budget still report, since that is measured fact rather than forecast.
 */
const MIN_DAYS_FOR_PACE = 7;
const MIN_TX_FOR_PACE = 2;

export function buildAlerts(summary: MonthSummary): Alert[] {
  const alerts: Alert[] = [];
  const { elapsedDays, totalDays, isCurrentMonth } = summary;
  const elapsed = Math.max(1, elapsedDays);
  const canProject = isCurrentMonth && elapsedDays >= MIN_DAYS_FOR_PACE;

  for (const slice of summary.expenseByCategory) {
    const budget = slice.budgetCents;
    if (!budget || budget <= 0 || slice.cents <= 0) continue;

    const projected = isCurrentMonth
      ? Math.round((slice.cents / elapsed) * totalDays)
      : slice.cents;

    if (slice.cents > budget) {
      const over = slice.cents - budget;
      alerts.push({
        categoryId: slice.id,
        category: slice.name,
        color: slice.color,
        level: "over",
        spentCents: slice.cents,
        budgetCents: budget,
        projectedCents: projected,
        budgetIsImplicit: slice.budgetIsImplicit,
        message: `${formatShare(over, budget)} over ${slice.budgetIsImplicit ? "your usual" : "budget"}`,
      });
    } else if (canProject && slice.txCount >= MIN_TX_FOR_PACE && projected > budget * 1.1) {
      alerts.push({
        categoryId: slice.id,
        category: slice.name,
        color: slice.color,
        level: "pace",
        spentCents: slice.cents,
        budgetCents: budget,
        projectedCents: projected,
        budgetIsImplicit: slice.budgetIsImplicit,
        message: `on pace for ${formatShare(projected - budget, budget)} over`,
      });
    }
  }

  // Worst offenders first: hard overages before pace warnings.
  return alerts.sort((a, b) => {
    if (a.level !== b.level) return a.level === "over" ? -1 : 1;
    return b.projectedCents / b.budgetCents - a.projectedCents / a.budgetCents;
  });
}

function formatShare(overCents: number, budgetCents: number): string {
  const pct = Math.round((overCents / budgetCents) * 100);
  return `${pct}%`;
}

/** Month-over-month change in total spend, for the summary tiles. */
export function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return (current - previous) / previous;
}

/**
 * Compare like with like.
 *
 * Six days into August, total spend is obviously below all of July — saying
 * "down 1% vs last month" would be reassuring and wrong. For an in-progress
 * month this returns last month's cumulative spend *at the same day*, so the
 * comparison is six days against six days.
 */
export function comparableSpend(
  current: MonthSummary,
  previous: MonthSummary,
): {
  previousCents: number;
  label: string;
} {
  if (!current.isCurrentMonth) {
    return { previousCents: previous.expenseCents, label: "vs last month" };
  }

  const atSameDay = previous.cumulative.find((p) => p.day === current.elapsedDays);

  // No matching day means last month was shorter; its full total is the
  // closest honest comparison.
  return {
    previousCents: atSameDay?.cents ?? previous.expenseCents,
    label: atSameDay ? `vs day ${current.elapsedDays} last month` : "vs last month",
  };
}
