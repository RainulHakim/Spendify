import Link from "next/link";
import { TransactionList } from "@/components/TransactionList";
import {
  addMonths,
  currentMonth,
  monthLabel,
  monthParam,
  monthRange,
  parseMonthParam,
  sameMonth,
} from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { getTransactionsInRange } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const params = await searchParams;
  const thisMonth = currentMonth();
  const key = parseMonthParam(params.m) ?? thisMonth;
  const atLatest = sameMonth(key, thisMonth);

  const { start, end } = monthRange(key);
  const transactions = await getTransactionsInRange(start, end);

  const spent = transactions
    .filter((t) => t.direction === "expense")
    .reduce((sum, t) => sum + t.amount_cents, 0);
  const earned = transactions
    .filter((t) => t.direction === "income")
    .reduce((sum, t) => sum + t.amount_cents, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1">
        <Link
          href={`/transactions?m=${monthParam(addMonths(key, -1))}`}
          aria-label="Previous month"
          className="rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-sm hover:bg-[var(--raised)]"
        >
          ‹
        </Link>
        <h1 className="min-w-[9.5rem] px-1 text-center text-lg font-semibold tracking-tight">
          {monthLabel(key)}
        </h1>
        <Link
          href={`/transactions?m=${monthParam(addMonths(key, 1))}`}
          aria-label="Next month"
          aria-disabled={atLatest}
          className={`rounded-lg border border-[var(--hairline)] px-2.5 py-1.5 text-sm ${
            atLatest ? "pointer-events-none opacity-40" : "hover:bg-[var(--raised)]"
          }`}
        >
          ›
        </Link>
      </div>

      <div className="card px-5 py-4">
        <p className="text-sm text-[var(--text-secondary)]">
          <span className="tabular font-medium text-[var(--text-primary)]">
            {transactions.length}
          </span>{" "}
          {transactions.length === 1 ? "entry" : "entries"} ·{" "}
          <span className="tabular">{formatCents(spent, { cents: false })}</span> out ·{" "}
          <span className="tabular">{formatCents(earned, { cents: false })}</span> in
        </p>

        <TransactionList transactions={transactions} emptyMessage="Nothing logged this month." />
      </div>
    </div>
  );
}
