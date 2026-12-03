import Link from "next/link";
import { AccountBar } from "@/components/AccountBar";
import { Alerts } from "@/components/Alerts";
import { BudgetMeters } from "@/components/BudgetMeters";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { SpendPace } from "@/components/charts/SpendPace";
import { StatTiles } from "@/components/StatTiles";
import { TransactionList } from "@/components/TransactionList";
import { loadDashboard } from "@/lib/dashboard";
import {
  addMonths,
  currentMonth,
  monthLabel,
  monthParam,
  parseMonthParam,
  sameMonth,
} from "@/lib/dates";
import { comparableSpend, pctChange } from "@/lib/insights";
import { formatCents } from "@/lib/money";
import { slotVar } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const params = await searchParams;
  const thisMonth = currentMonth();
  const key = parseMonthParam(params.m) ?? thisMonth;

  const { current, previous, alerts, recent } = await loadDashboard(key);
  const atLatest = sameMonth(key, thisMonth);
  const comparison = comparableSpend(current, previous);

  return (
    <div className="space-y-4">
      {/* One filter row above everything it scopes. */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link
            href={`/?m=${monthParam(addMonths(key, -1))}`}
            aria-label="Previous month"
            className="rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-sm hover:bg-[var(--raised)]"
          >
            ‹
          </Link>
          <h1 className="min-w-[9.5rem] px-1 text-center text-lg font-semibold tracking-tight">
            {monthLabel(key)}
          </h1>
          <Link
            href={`/?m=${monthParam(addMonths(key, 1))}`}
            aria-label="Next month"
            aria-disabled={atLatest}
            className={`rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-sm ${
              atLatest ? "pointer-events-none opacity-40" : "hover:bg-[var(--raised)]"
            }`}
          >
            ›
          </Link>
        </div>

        <Link
          href="/add"
          className="rounded-lg bg-[var(--series-blue)] px-3.5 py-2 text-sm font-medium text-white"
        >
          Add
        </Link>
      </div>

      <StatTiles
        spentCents={current.expenseCents}
        incomeCents={current.incomeCents}
        netCents={current.netCents}
        spendChange={pctChange(current.expenseCents, comparison.previousCents)}
        spendChangeLabel={comparison.label}
        daysLeft={Math.max(0, current.totalDays - current.elapsedDays)}
        isCurrentMonth={current.isCurrentMonth}
      />

      <Alerts alerts={alerts} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <CategoryDonut slices={current.expenseByCategory} totalCents={current.expenseCents} />
        <BudgetMeters
          slices={current.expenseByCategory}
          elapsedDays={current.elapsedDays}
          totalDays={current.totalDays}
          isCurrentMonth={current.isCurrentMonth}
        />
      </div>

      <SpendPace
        current={current.cumulative}
        previous={previous.cumulative}
        totalDays={current.totalDays}
        currentLabel={monthLabel(key).split(" ")[0]}
        previousLabel={monthLabel(addMonths(key, -1)).split(" ")[0]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AccountBar slices={current.expenseByAccount} />

        {current.incomeByCategory.length > 0 ? (
          <div className="card p-5">
            <h2 className="font-semibold">Income sources</h2>
            <ul className="mt-3 space-y-1.5">
              {current.incomeByCategory.map((slice) => (
                <li key={slice.id} className="flex items-center gap-2.5 text-sm">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: slotVar(slice.color) }}
                  />
                  <span className="min-w-0 flex-1 truncate">{slice.name}</span>
                  <span className="tabular shrink-0 text-[var(--text-secondary)]">
                    {formatCents(slice.cents, { cents: false })}
                  </span>
                  <span className="tabular w-9 shrink-0 text-right text-[var(--text-muted)]">
                    {Math.round(slice.share * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Table twin: every charted value is readable here without color. */}
      <details className="card px-5 py-4">
        <summary className="cursor-pointer text-sm font-medium">
          Show the numbers as a table
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[26rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--hairline)] text-left text-[var(--text-secondary)]">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Category
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Spent
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Share
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Budget
                </th>
              </tr>
            </thead>
            <tbody className="tabular">
              {current.expenseByCategory.map((slice) => (
                <tr key={slice.id} className="border-b border-[var(--hairline)] last:border-0">
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    {slice.name}
                  </th>
                  <td className="py-2 pr-3 text-right">{formatCents(slice.cents)}</td>
                  <td className="py-2 pr-3 text-right text-[var(--text-secondary)]">
                    {Math.round(slice.share * 100)}%
                  </td>
                  <td className="py-2 text-right text-[var(--text-secondary)]">
                    {slice.budgetCents
                      ? `${formatCents(slice.budgetCents, { cents: false })}${slice.budgetIsImplicit ? " avg" : ""}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <div className="card px-5 py-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Recent</h2>
          <Link
            href="/transactions"
            className="text-sm text-[var(--text-secondary)] underline underline-offset-2"
          >
            See all
          </Link>
        </div>
        <TransactionList
          transactions={recent}
          emptyMessage="Nothing logged this month. Add one from your phone."
        />
      </div>
    </div>
  );
}
