import { EntryForm } from "@/components/EntryForm";
import { toLocalInputValue } from "@/lib/dates";
import { getAccounts, getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AddPage() {
  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold tracking-tight">Add entry</h1>
      <p className="mt-1 mb-6 text-sm text-[var(--text-secondary)]">
        Faster from your phone with the Shortcut — this is the full version.
      </p>

      <EntryForm
        accounts={accounts}
        categories={categories}
        defaultOccurredAt={toLocalInputValue()}
      />
    </div>
  );
}
