import Link from "next/link";
import { formatCents } from "@/lib/money";
import type { CategorySlice } from "@/lib/insights";

/**
 * The chart that actually answers "where am I overspending."
 *
 * Each row is a meter: the track is the budget, the fill is what you've spent.
 * The tick is where a steady spender would be today — a bar past the tick is
 * running hot even when it hasn't crossed the budget yet.
 *
 * Only categories with a budget appear here; a ratio needs a limit to mean
 * anything. Everything else is in the breakdown and the table below.
 */
export function BudgetMeters({
  slices,
  elapsedDays,
  totalDays,
  isCurrentMonth,
}: {
  slices: CategorySlice[];
  elapsedDays: number;
  totalDays: number;
  isCurrentMonth: boolean;
}) {
  const budgeted = slices.filter((s) => s.budgetCents && s.budgetCents > 0);
  const pacePct = isCurrentMonth ? Math.min(100, (elapsedDays / totalDays) * 100) : null;

  if (budgeted.length === 0) {
    return (
      <div className="card p-5">
        <h2 className="font-semibold">Budgets</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          No budgets yet. Set a monthly limit on a category in{" "}
          <Link href="/settings" className="underline underline-offset-2">
            Settings
          </Link>
          , or just keep logging — after two months Spendify compares each category against your own
          average automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">Against budget</h2>
        {pacePct !== null ? (
          <span className="text-xs text-[var(--text-secondary)]">
            <span
              aria-hidden
              className="mr-1.5 inline-block h-3 w-0.5 translate-y-0.5 bg-[var(--text-muted)]"
            />
            today&apos;s pace
          </span>
        ) : null}
      </div>

      <ul className="mt-4 space-y-4">
        {budgeted.map((slice) => {
          const budget = slice.budgetCents as number;
          const pct = (slice.cents / budget) * 100;
          const over = slice.cents > budget;
          const fill = over ? "var(--status-critical)" : "var(--series-blue)";

          return (
            <li key={slice.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-medium">{slice.name}</span>
                <span className="tabular shrink-0 text-[var(--text-secondary)]">
                  <span style={{ color: over ? "var(--status-critical)" : "var(--text-primary)" }}>
                    {formatCents(slice.cents, { cents: false })}
                  </span>
                  {" / "}
                  {formatCents(budget, { cents: false })}
                  {slice.budgetIsImplicit ? (
                    <span className="ml-1 text-[var(--text-muted)]" title="Your 3-month average">
                      avg
                    </span>
                  ) : null}
                </span>
              </div>

              <div
                role="meter"
                aria-valuenow={Math.round(slice.cents / 100)}
                aria-valuemin={0}
                aria-valuemax={Math.round(budget / 100)}
                aria-label={`${slice.name} spending against budget`}
                className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--gridline)]"
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, pct)}%`, background: fill }}
                />
                {pacePct !== null ? (
                  <span
                    aria-hidden
                    // 2px surface ring keeps the tick readable on top of the fill.
                    className="absolute top-0 h-full w-0.5 bg-[var(--text-muted)] ring-2 ring-[var(--surface-1)]"
                    style={{ left: `calc(${pacePct}% - 1px)` }}
                  />
                ) : null}
              </div>

              {over ? (
                <p className="mt-1 text-xs text-[var(--status-critical)]">
                  {formatCents(slice.cents - budget)} over
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
