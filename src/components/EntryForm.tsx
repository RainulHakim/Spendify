"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addTransaction } from "@/app/(app)/actions";
import { slotVar, type Account, type Category, type Direction } from "@/lib/types";

const KIND_LABEL: Record<Account["kind"], string> = {
  credit: "Credit",
  debit: "Debit",
  cash: "Cash",
};

export function EntryForm({
  accounts,
  categories,
  defaultOccurredAt,
}: {
  accounts: Account[];
  categories: Category[];
  defaultOccurredAt: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [direction, setDirection] = useState<Direction>("expense");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.kind === direction),
    [categories, direction],
  );

  // Clear the "Saved" note on a timer. The state change happens in the
  // callback, not synchronously in the effect body.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await addTransaction({}, formData);
      if (result.error) {
        setError(result.error);
        setSaved(false);
        return;
      }
      setError(null);
      form.reset();
      setCategoryId("");
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="category_id" value={categoryId} />
      <input type="hidden" name="account_id" value={direction === "expense" ? accountId : ""} />

      {/* Expense / income */}
      <div
        role="radiogroup"
        aria-label="Entry type"
        className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-1"
      >
        {(["expense", "income"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={direction === value}
            onClick={() => {
              setDirection(value);
              setCategoryId("");
            }}
            className={`rounded-lg py-2.5 text-sm font-medium capitalize transition ${
              direction === value
                ? "bg-[var(--series-blue)] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {/* Amount */}
      <div>
        <label htmlFor="amount" className="text-sm font-medium text-[var(--text-secondary)]">
          Amount
        </label>
        <div className="mt-1.5 flex items-center rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] px-4">
          <span className="text-2xl text-[var(--text-muted)]">$</span>
          <input
            id="amount"
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            autoFocus
            className="w-full bg-transparent py-3 pl-2 text-3xl tracking-tight outline-none"
          />
        </div>
      </div>

      {/* Category / source */}
      <fieldset>
        <legend className="text-sm font-medium text-[var(--text-secondary)]">
          {direction === "income" ? "Where's it from?" : "Category"}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {visibleCategories.map((category) => {
            const selected = categoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategoryId(category.id)}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition ${
                  selected
                    ? "border-transparent bg-[var(--text-primary)] text-[var(--surface-1)]"
                    : "border-[var(--hairline)] bg-[var(--surface-1)] text-[var(--text-primary)]"
                }`}
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: slotVar(category.color) }}
                />
                {category.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Which card — expenses only */}
      {direction === "expense" ? (
        <fieldset>
          <legend className="text-sm font-medium text-[var(--text-secondary)]">Paid with</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {accounts.map((account) => {
              const selected = accountId === account.id;
              return (
                <button
                  key={account.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAccountId(account.id)}
                  className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition ${
                    selected
                      ? "border-transparent bg-[var(--text-primary)] text-[var(--surface-1)]"
                      : "border-[var(--hairline)] bg-[var(--surface-1)] text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: slotVar(account.color) }}
                  />
                  {account.name}
                  {account.last4 ? (
                    <span className="text-xs opacity-60">·{account.last4}</span>
                  ) : (
                    <span className="text-xs opacity-60">{KIND_LABEL[account.kind]}</span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Optional detail */}
      <details className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] px-4 py-3">
        <summary className="cursor-pointer text-sm text-[var(--text-secondary)]">
          Add a note or change the date
        </summary>
        <div className="mt-3 space-y-3">
          <input
            name="merchant"
            placeholder="Where (optional)"
            className="w-full rounded-lg border border-[var(--hairline)] bg-transparent px-3 py-2.5 outline-none"
          />
          <input
            name="note"
            placeholder="Note (optional)"
            className="w-full rounded-lg border border-[var(--hairline)] bg-transparent px-3 py-2.5 outline-none"
          />
          <input
            type="datetime-local"
            name="occurred_at"
            defaultValue={defaultOccurredAt}
            className="w-full rounded-lg border border-[var(--hairline)] bg-transparent px-3 py-2.5 outline-none"
          />
        </div>
      </details>

      {error ? (
        <p role="alert" className="text-sm text-[var(--status-critical)]">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-[var(--success-text)]">
          Saved.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-[var(--series-blue)] px-4 py-3.5 font-medium text-white disabled:opacity-60"
      >
        {pending ? "Saving…" : direction === "income" ? "Log income" : "Log expense"}
      </button>
    </form>
  );
}
