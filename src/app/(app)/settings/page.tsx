import { setAccountActive, setCategoryActive, setCategoryBudget } from "@/app/(app)/actions";
import { AddAccountForm, AddCategoryForm } from "@/components/AddAccountForm";
import { getAccounts, getCategories } from "@/lib/queries";
import { slotVar } from "@/lib/types";

export const dynamic = "force-dynamic";

const KIND_LABEL = { credit: "Credit", debit: "Debit", cash: "Cash" } as const;

export default async function SettingsPage() {
  const [accounts, categories] = await Promise.all([getAccounts(true), getCategories(true)]);
  const expense = categories.filter((c) => c.kind === "expense");
  const income = categories.filter((c) => c.kind === "income");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Anything you add here shows up in the phone Shortcut&apos;s menus automatically — the
          Shortcut reads this list every time you run it.
        </p>
      </div>

      {/* Cards ------------------------------------------------------------ */}
      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">Cards &amp; cash</h2>

        <ul className="divide-y divide-[var(--hairline)]">
          {accounts.map((account) => (
            <li key={account.id} className="flex items-center gap-3 py-2.5">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full"
                style={{ background: slotVar(account.color) }}
              />
              <div className="min-w-0 flex-1">
                <div
                  className={`truncate text-sm ${account.is_active ? "" : "line-through opacity-50"}`}
                >
                  {account.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {KIND_LABEL[account.kind]}
                  {account.last4 ? ` ····${account.last4}` : ""}
                </div>
              </div>

              <form action={setAccountActive}>
                <input type="hidden" name="id" value={account.id} />
                <input type="hidden" name="active" value={String(!account.is_active)} />
                <button
                  type="submit"
                  className="rounded-md px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--raised)]"
                >
                  {account.is_active ? "Archive" : "Restore"}
                </button>
              </form>
            </li>
          ))}
        </ul>

        <p className="text-xs text-[var(--text-secondary)]">
          Archiving hides a card from the entry menus but keeps its past transactions intact.
        </p>

        <AddAccountForm />
      </section>

      {/* Expense categories & budgets ------------------------------------- */}
      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-semibold">Spending categories</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Set a monthly budget to get overspending warnings. Leave it blank and Spendify compares
            against your own 3-month average instead.
          </p>
        </div>

        <ul className="divide-y divide-[var(--hairline)]">
          {expense.map((category) => (
            <li key={category.id} className="flex items-center gap-3 py-2.5">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full"
                style={{ background: slotVar(category.color) }}
              />
              <span
                className={`min-w-0 flex-1 truncate text-sm ${category.is_active ? "" : "line-through opacity-50"}`}
              >
                {category.name}
              </span>

              <form action={setCategoryBudget} className="flex items-center gap-1.5">
                <input type="hidden" name="id" value={category.id} />
                <span className="text-sm text-[var(--text-muted)]">$</span>
                <input
                  name="budget"
                  inputMode="decimal"
                  placeholder="—"
                  defaultValue={
                    category.monthly_budget_cents ? String(category.monthly_budget_cents / 100) : ""
                  }
                  aria-label={`Monthly budget for ${category.name}`}
                  className="tabular w-20 rounded-md border border-[var(--hairline)] bg-transparent px-2 py-1.5 text-right text-sm outline-none focus:border-[var(--series-blue)]"
                />
                <button
                  type="submit"
                  className="rounded-md px-2 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--raised)]"
                >
                  Save
                </button>
              </form>

              <form action={setCategoryActive}>
                <input type="hidden" name="id" value={category.id} />
                <input type="hidden" name="active" value={String(!category.is_active)} />
                <button
                  type="submit"
                  className="rounded-md px-2 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--raised)]"
                >
                  {category.is_active ? "Archive" : "Restore"}
                </button>
              </form>
            </li>
          ))}
        </ul>

        <AddCategoryForm kind="expense" />
      </section>

      {/* Income sources --------------------------------------------------- */}
      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">Income sources</h2>

        <ul className="divide-y divide-[var(--hairline)]">
          {income.map((category) => (
            <li key={category.id} className="flex items-center gap-3 py-2.5">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full"
                style={{ background: slotVar(category.color) }}
              />
              <span
                className={`min-w-0 flex-1 truncate text-sm ${category.is_active ? "" : "line-through opacity-50"}`}
              >
                {category.name}
              </span>
              <form action={setCategoryActive}>
                <input type="hidden" name="id" value={category.id} />
                <input type="hidden" name="active" value={String(!category.is_active)} />
                <button
                  type="submit"
                  className="rounded-md px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--raised)]"
                >
                  {category.is_active ? "Archive" : "Restore"}
                </button>
              </form>
            </li>
          ))}
        </ul>

        <AddCategoryForm kind="income" />
      </section>
    </div>
  );
}
