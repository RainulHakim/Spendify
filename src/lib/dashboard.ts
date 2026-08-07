import { addMonths, monthKeyOf, monthRange, sameMonth, type MonthKey } from "./dates";
import { buildAlerts, summarizeMonth, type Alert, type MonthSummary } from "./insights";
import { getAccounts, getCategories, getTransactionsInRange } from "./queries";
import type { Account, Category, TransactionRow } from "./types";

const TRAILING_MONTHS = 3;

export type Dashboard = {
  current: MonthSummary;
  previous: MonthSummary;
  alerts: Alert[];
  accounts: Account[];
  categories: Category[];
  recent: TransactionRow[];
};

/**
 * One query covers the selected month plus the three before it: the prior
 * month drives the comparison line and the month-over-month delta, and all
 * three feed the trailing average that stands in for an unset budget.
 */
export async function loadDashboard(key: MonthKey, now: Date = new Date()): Promise<Dashboard> {
  const from = monthRange(addMonths(key, -TRAILING_MONTHS)).start;
  const to = monthRange(key).end;

  const [transactions, categories, accounts] = await Promise.all([
    getTransactionsInRange(from, to),
    // Include archived rows so historical transactions still resolve to a
    // name and color even after you stop using that card or category.
    getCategories(true),
    getAccounts(true),
  ]);

  const byMonth = new Map<string, TransactionRow[]>();
  for (const tx of transactions) {
    const k = monthKeyOf(tx.occurred_at);
    const id = `${k.year}-${k.month}`;
    const bucket = byMonth.get(id);
    if (bucket) bucket.push(tx);
    else byMonth.set(id, [tx]);
  }
  const monthTx = (m: MonthKey) => byMonth.get(`${m.year}-${m.month}`) ?? [];

  // Per-category expense totals for each of the preceding months.
  const trailing = new Map<string, number[]>();
  for (let i = 1; i <= TRAILING_MONTHS; i++) {
    const totals = new Map<string, number>();
    for (const tx of monthTx(addMonths(key, -i))) {
      if (tx.direction !== "expense" || !tx.category_id) continue;
      totals.set(tx.category_id, (totals.get(tx.category_id) ?? 0) + tx.amount_cents);
    }
    for (const [categoryId, cents] of totals) {
      const list = trailing.get(categoryId);
      if (list) list.push(cents);
      else trailing.set(categoryId, [cents]);
    }
  }

  const prevKey = addMonths(key, -1);
  const current = summarizeMonth(key, monthTx(key), categories, accounts, trailing, now);
  const previous = summarizeMonth(prevKey, monthTx(prevKey), categories, accounts, new Map(), now);

  return {
    current,
    previous,
    alerts: buildAlerts(current),
    accounts: accounts.filter((a) => a.is_active),
    categories: categories.filter((c) => c.is_active),
    recent: monthTx(key).slice(0, 8),
  };
}

export { sameMonth };
