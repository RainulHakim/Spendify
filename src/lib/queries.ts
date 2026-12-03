import { db } from "./supabase";
import type { Account, Category, Direction, PaletteSlot, TransactionRow } from "./types";

const TX_SELECT = `
  id, amount_cents, direction, account_id, category_id, merchant, note,
  occurred_at, source, created_at,
  accounts ( name, color ),
  categories ( name, color )
`;

type JoinedRow = Record<string, unknown> & {
  accounts?: { name: string; color: string } | null;
  categories?: { name: string; color: string } | null;
};

function flatten(rows: JoinedRow[]): TransactionRow[] {
  return rows.map((row) => {
    const { accounts, categories, ...rest } = row;
    return {
      ...(rest as unknown as TransactionRow),
      account_name: accounts?.name ?? null,
      account_color: accounts?.color ?? null,
      category_name: categories?.name ?? null,
      category_color: categories?.color ?? null,
    };
  });
}

export async function getAccounts(includeInactive = false): Promise<Account[]> {
  let query = db().from("accounts").select("*").order("sort_order").order("name");
  if (!includeInactive) query = query.eq("is_active", true);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load accounts: ${error.message}`);
  return (data ?? []) as unknown as Account[];
}

export async function getCategories(includeInactive = false): Promise<Category[]> {
  let query = db().from("categories").select("*").order("sort_order").order("name");
  if (!includeInactive) query = query.eq("is_active", true);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return (data ?? []) as unknown as Category[];
}

export async function getTransactionsInRange(start: Date, end: Date): Promise<TransactionRow[]> {
  const { data, error } = await db()
    .from("transactions")
    .select(TX_SELECT)
    .gte("occurred_at", start.toISOString())
    .lt("occurred_at", end.toISOString())
    .order("occurred_at", { ascending: false });

  if (error) throw new Error(`Failed to load transactions: ${error.message}`);
  return flatten((data ?? []) as unknown as JoinedRow[]);
}

export async function getRecentTransactions(limit = 50): Promise<TransactionRow[]> {
  const { data, error } = await db()
    .from("transactions")
    .select(TX_SELECT)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to load transactions: ${error.message}`);
  return flatten((data ?? []) as unknown as JoinedRow[]);
}

export type NewTransaction = {
  amount_cents: number;
  direction: Direction;
  account_id: string | null;
  category_id: string | null;
  merchant?: string | null;
  note?: string | null;
  occurred_at?: string;
  source?: "web" | "shortcut";
};

export async function createTransaction(input: NewTransaction) {
  const { data, error } = await db()
    .from("transactions")
    .insert({
      amount_cents: input.amount_cents,
      direction: input.direction,
      account_id: input.account_id,
      category_id: input.category_id,
      merchant: input.merchant?.trim() || null,
      note: input.note?.trim() || null,
      occurred_at: input.occurred_at ?? new Date().toISOString(),
      source: input.source ?? "web",
    })
    .select("id")
    .single();

  if (error) throw new Error(`Failed to save transaction: ${error.message}`);
  return data as unknown as { id: string };
}

export async function deleteTransaction(id: string) {
  const { error } = await db().from("transactions").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete transaction: ${error.message}`);
}

/**
 * Resolve a name typed on the phone to a row id. The Shortcut sends names
 * rather than uuids, and matching is case-insensitive so "cash" finds "Cash".
 */
export async function findAccountByName(name: string): Promise<Account | null> {
  const { data, error } = await db()
    .from("accounts")
    .select("*")
    .ilike("name", name.trim())
    .eq("is_active", true)
    .limit(1);

  if (error) throw new Error(`Failed to look up account: ${error.message}`);
  return ((data ?? [])[0] as unknown as Account) ?? null;
}

export async function findCategoryByName(name: string, kind: Direction): Promise<Category | null> {
  const { data, error } = await db()
    .from("categories")
    .select("*")
    .ilike("name", name.trim())
    .eq("kind", kind)
    .eq("is_active", true)
    .limit(1);

  if (error) throw new Error(`Failed to look up category: ${error.message}`);
  return ((data ?? [])[0] as unknown as Category) ?? null;
}

// --- Settings mutations -----------------------------------------------------

export async function createAccount(input: {
  name: string;
  kind: Account["kind"];
  last4: string | null;
  color: PaletteSlot;
}) {
  const { error } = await db()
    .from("accounts")
    .insert({
      name: input.name.trim(),
      kind: input.kind,
      last4: input.last4?.trim() || null,
      color: input.color,
      sort_order: 50,
    });
  if (error) throw new Error(`Failed to add account: ${error.message}`);
}

export async function updateAccount(id: string, patch: Partial<Account>) {
  const { error } = await db().from("accounts").update(patch).eq("id", id);
  if (error) throw new Error(`Failed to update account: ${error.message}`);
}

export async function createCategory(input: {
  name: string;
  kind: Direction;
  color: PaletteSlot;
  monthly_budget_cents: number | null;
}) {
  const { error } = await db().from("categories").insert({
    name: input.name.trim(),
    kind: input.kind,
    color: input.color,
    monthly_budget_cents: input.monthly_budget_cents,
    sort_order: 50,
  });
  if (error) throw new Error(`Failed to add category: ${error.message}`);
}

export async function updateCategory(id: string, patch: Partial<Category>) {
  const { error } = await db().from("categories").update(patch).eq("id", id);
  if (error) throw new Error(`Failed to update category: ${error.message}`);
}
