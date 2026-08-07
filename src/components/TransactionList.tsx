import { removeTransaction } from "@/app/(app)/actions";
import { formatDate } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { slotVar, type TransactionRow } from "@/lib/types";

export function TransactionList({
  transactions,
  emptyMessage = "Nothing here yet.",
}: {
  transactions: TransactionRow[];
  emptyMessage?: string;
}) {
  if (transactions.length === 0) {
    return <p className="px-1 py-6 text-sm text-[var(--text-secondary)]">{emptyMessage}</p>;
  }

  return (
    <ul className="divide-y divide-[var(--hairline)]">
      {transactions.map((tx) => {
        const income = tx.direction === "income";
        return (
          <li key={tx.id} className="group flex items-center gap-3 py-3">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: slotVar(tx.category_color ?? "gray") }}
            />

            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">
                {tx.merchant || tx.category_name || "Uncategorized"}
              </div>
              <div className="truncate text-xs text-[var(--text-secondary)]">
                {[
                  formatDate(tx.occurred_at),
                  tx.merchant ? tx.category_name : null,
                  tx.account_name,
                  tx.note,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>

            <span
              className="tabular shrink-0 text-sm font-medium"
              style={{ color: income ? "var(--success-text)" : "var(--text-primary)" }}
            >
              {income ? "+" : "−"}
              {formatCents(tx.amount_cents)}
            </span>

            <form action={removeTransaction} className="shrink-0">
              <input type="hidden" name="id" value={tx.id} />
              <button
                type="submit"
                aria-label={`Delete ${formatCents(tx.amount_cents)} ${tx.category_name ?? ""} entry`}
                className="rounded-md px-2 py-1 text-xs text-[var(--text-muted)] opacity-0 transition hover:text-[var(--status-critical)] focus:opacity-100 group-hover:opacity-100 max-sm:opacity-100"
              >
                Delete
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
