import assert from "node:assert/strict";
import test from "node:test";

import { addMonths, daysInMonth, monthKeyOf, monthRange, zonedTimeToUtc } from "./dates";
import { formatCents, parseAmountToCents } from "./money";
import { buildAlerts, comparableSpend, pctChange, summarizeMonth } from "./insights";
import type { Account, Category, TransactionRow } from "./types";

const TZ = "America/New_York";

// --- money ------------------------------------------------------------------

test("parses loose amount input into integer cents", () => {
  assert.equal(parseAmountToCents("12.50"), 1250);
  assert.equal(parseAmountToCents("$12.50"), 1250);
  assert.equal(parseAmountToCents("1,234.56"), 123456);
  assert.equal(parseAmountToCents("12"), 1200);
  assert.equal(parseAmountToCents(" 7.999 "), 800, "rounds to the nearest cent");
  assert.equal(parseAmountToCents("abc"), null);
  assert.equal(parseAmountToCents("0"), null, "zero is not a transaction");
  assert.equal(parseAmountToCents(""), null);
  assert.equal(parseAmountToCents(null), null);
});

test("repeated cent amounts sum exactly", () => {
  // The float trap this design avoids: 0.1 + 0.2 !== 0.3
  const total = Array.from({ length: 3 }, () => parseAmountToCents("0.10") as number).reduce(
    (a, b) => a + b,
    0,
  );
  assert.equal(total, 30);
  assert.equal(formatCents(total), "$0.30");
});

// --- timezone-correct month boundaries --------------------------------------

test("a late-night purchase stays in its own local month", () => {
  // 11:30pm on Jan 31 in New York is already Feb 1 in UTC.
  const lateJan = zonedTimeToUtc(2026, 1, 31, 23, 30, 0, TZ);
  assert.equal(lateJan.toISOString(), "2026-02-01T04:30:00.000Z");
  assert.deepEqual(monthKeyOf(lateJan.toISOString(), TZ), { year: 2026, month: 1 });

  const january = monthRange({ year: 2026, month: 1 }, TZ);
  assert.ok(lateJan >= january.start && lateJan < january.end, "falls inside January's range");
});

test("month ranges survive the DST transition", () => {
  // March 2026 in New York starts in EST and ends in EDT.
  const march = monthRange({ year: 2026, month: 3 }, TZ);
  assert.equal(march.start.toISOString(), "2026-03-01T05:00:00.000Z");
  assert.equal(march.end.toISOString(), "2026-04-01T04:00:00.000Z");
});

test("month arithmetic wraps across years", () => {
  assert.deepEqual(addMonths({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 });
  assert.deepEqual(addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.equal(daysInMonth({ year: 2024, month: 2 }), 29, "leap year");
  assert.equal(daysInMonth({ year: 2026, month: 2 }), 28);
});

// --- summary & alerts -------------------------------------------------------

const CATEGORIES: Category[] = [
  {
    id: "food",
    name: "Eating Out",
    kind: "expense",
    color: "orange",
    monthly_budget_cents: 20000,
    is_active: true,
    sort_order: 1,
  },
  {
    id: "rent",
    name: "Rent",
    kind: "expense",
    color: "aqua",
    monthly_budget_cents: null,
    is_active: true,
    sort_order: 2,
  },
  {
    id: "work",
    name: "Work Study",
    kind: "income",
    color: "blue",
    monthly_budget_cents: null,
    is_active: true,
    sort_order: 1,
  },
];

const ACCOUNTS: Account[] = [
  {
    id: "cash",
    name: "Cash",
    kind: "cash",
    last4: null,
    color: "aqua",
    is_active: true,
    sort_order: 1,
  },
];

function tx(
  partial: Partial<TransactionRow> & { amount_cents: number; occurred_at: string },
): TransactionRow {
  return {
    id: Math.random().toString(36).slice(2),
    direction: "expense",
    account_id: "cash",
    category_id: "food",
    merchant: null,
    note: null,
    source: "web",
    created_at: partial.occurred_at,
    account_name: "Cash",
    account_color: "aqua",
    category_name: "Eating Out",
    category_color: "orange",
    ...partial,
  } as TransactionRow;
}

const KEY = { year: 2026, month: 6 }; // June 2026, 30 days
const DAY_10 = new Date(zonedTimeToUtc(2026, 6, 10, 12, 0, 0, TZ));

test("summarizes expenses, income and net", () => {
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 5000,
        occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString(),
      }),
      tx({
        amount_cents: 3000,
        occurred_at: zonedTimeToUtc(2026, 6, 5, 9, 0, 0, TZ).toISOString(),
      }),
      tx({
        amount_cents: 100000,
        direction: "income",
        category_id: "work",
        occurred_at: zonedTimeToUtc(2026, 6, 3, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  assert.equal(summary.expenseCents, 8000);
  assert.equal(summary.incomeCents, 100000);
  assert.equal(summary.netCents, 92000);
  assert.equal(summary.cumulative.at(-1)?.cents, 8000, "cumulative ends at the total");
  assert.equal(summary.cumulative.length, 10, "runs to today, not the end of the month");
  assert.equal(summary.elapsedDays, 10);
});

test("flags a category that is on pace to blow its budget", () => {
  // $150 of a $200 budget by day 10 of 30 projects to $450.
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 7500,
        occurred_at: zonedTimeToUtc(2026, 6, 4, 9, 0, 0, TZ).toISOString(),
      }),
      tx({
        amount_cents: 7500,
        occurred_at: zonedTimeToUtc(2026, 6, 8, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  const alerts = buildAlerts(summary);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].category, "Eating Out");
  assert.equal(alerts[0].level, "pace", "not over yet, but running hot");
  assert.equal(alerts[0].projectedCents, 45000);
});

test("does not flag steady spending that lands on budget", () => {
  // $60 of $200 by day 10 of 30 projects to exactly $180 — under.
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 3000,
        occurred_at: zonedTimeToUtc(2026, 6, 4, 9, 0, 0, TZ).toISOString(),
      }),
      tx({
        amount_cents: 3000,
        occurred_at: zonedTimeToUtc(2026, 6, 8, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );
  assert.deepEqual(buildAlerts(summary), []);
});

test("an already-exceeded budget outranks a pace warning", () => {
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 25000,
        occurred_at: zonedTimeToUtc(2026, 6, 4, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  const alerts = buildAlerts(summary);
  assert.equal(alerts[0].level, "over");
  assert.equal(alerts[0].message, "25% over budget");
});

test("falls back to the trailing average when no budget is set", () => {
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 90000,
        category_id: "rent",
        occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map([["rent", [60000, 60000, 60000]]]),
    DAY_10,
  );

  const rent = summary.expenseByCategory.find((s) => s.id === "rent");
  assert.equal(rent?.budgetCents, 60000);
  assert.equal(rent?.budgetIsImplicit, true);

  const alert = buildAlerts(summary).find((a) => a.categoryId === "rent");
  assert.equal(alert?.level, "over");
  assert.equal(alert?.message, "50% over your usual");
});

test("one month of history is not enough to infer a budget", () => {
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 90000,
        category_id: "rent",
        occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map([["rent", [60000]]]),
    DAY_10,
  );

  assert.equal(summary.expenseByCategory.find((s) => s.id === "rent")?.budgetCents, null);
  assert.deepEqual(buildAlerts(summary), []);
});

test("a past month reports totals without pace projection", () => {
  const may = { year: 2026, month: 5 };
  const summary = summarizeMonth(
    may,
    [
      tx({
        amount_cents: 15000,
        occurred_at: zonedTimeToUtc(2026, 5, 4, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  assert.equal(summary.isCurrentMonth, false);
  assert.equal(summary.cumulative.length, 31, "full month, not a partial curve");

  const alerts = buildAlerts(summary);
  assert.equal(alerts.length, 0, "$150 of $200 in a closed month is not overspending");
});

test("a single big charge early in the month is not a pace warning", () => {
  // Rent-shaped: one $150 charge on day 2 would naively project to $450.
  const day3 = new Date(zonedTimeToUtc(2026, 6, 3, 12, 0, 0, TZ));
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 15000,
        occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    day3,
  );

  assert.deepEqual(buildAlerts(summary), [], "one purchase is an event, not a rate");
});

test("a single charge that already exceeds the budget still reports", () => {
  // Facts are reported even when a forecast would not be.
  const day3 = new Date(zonedTimeToUtc(2026, 6, 3, 12, 0, 0, TZ));
  const summary = summarizeMonth(
    KEY,
    [
      tx({
        amount_cents: 25000,
        occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    day3,
  );

  const alerts = buildAlerts(summary);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].level, "over");
});

test("repeated small purchases in the first week stay quiet until day 7", () => {
  const spread = [
    tx({ amount_cents: 6000, occurred_at: zonedTimeToUtc(2026, 6, 1, 9, 0, 0, TZ).toISOString() }),
    tx({ amount_cents: 6000, occurred_at: zonedTimeToUtc(2026, 6, 3, 9, 0, 0, TZ).toISOString() }),
  ];

  const day5 = new Date(zonedTimeToUtc(2026, 6, 5, 12, 0, 0, TZ));
  assert.deepEqual(
    buildAlerts(summarizeMonth(KEY, spread, CATEGORIES, ACCOUNTS, new Map(), day5)),
    [],
    "too early to extrapolate",
  );

  const day8 = new Date(zonedTimeToUtc(2026, 6, 8, 12, 0, 0, TZ));
  const later = buildAlerts(summarizeMonth(KEY, spread, CATEGORIES, ACCOUNTS, new Map(), day8));
  assert.equal(later.length, 1, "a week in, the same rate is worth flagging");
  assert.equal(later[0].level, "pace");
});

test("an in-progress month is compared against the same day last month", () => {
  const june = [
    tx({ amount_cents: 5000, occurred_at: zonedTimeToUtc(2026, 6, 2, 9, 0, 0, TZ).toISOString() }),
    tx({ amount_cents: 5000, occurred_at: zonedTimeToUtc(2026, 6, 9, 9, 0, 0, TZ).toISOString() }),
  ];
  const may = [
    tx({ amount_cents: 4000, occurred_at: zonedTimeToUtc(2026, 5, 3, 9, 0, 0, TZ).toISOString() }),
    // Late-month spending that must NOT count toward the day-10 comparison.
    tx({
      amount_cents: 90000,
      occurred_at: zonedTimeToUtc(2026, 5, 27, 9, 0, 0, TZ).toISOString(),
    }),
  ];

  const current = summarizeMonth(KEY, june, CATEGORIES, ACCOUNTS, new Map(), DAY_10);
  const previous = summarizeMonth(
    { year: 2026, month: 5 },
    may,
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  const { previousCents, label } = comparableSpend(current, previous);
  assert.equal(previousCents, 4000, "only May 1-10 counts, not the whole month");
  assert.equal(label, "vs day 10 last month");
  assert.equal(pctChange(current.expenseCents, previousCents), 1.5, "up 150%, not 'down 89%'");
});

test("a closed month compares against the previous month in full", () => {
  const may = summarizeMonth(
    { year: 2026, month: 5 },
    [
      tx({
        amount_cents: 5000,
        occurred_at: zonedTimeToUtc(2026, 5, 3, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );
  const april = summarizeMonth(
    { year: 2026, month: 4 },
    [
      tx({
        amount_cents: 10000,
        occurred_at: zonedTimeToUtc(2026, 4, 3, 9, 0, 0, TZ).toISOString(),
      }),
    ],
    CATEGORIES,
    ACCOUNTS,
    new Map(),
    DAY_10,
  );

  const { previousCents, label } = comparableSpend(may, april);
  assert.equal(previousCents, 10000);
  assert.equal(label, "vs last month");
});
