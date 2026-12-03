"use server";

import { revalidatePath } from "next/cache";
import { fromLocalInputValue } from "@/lib/dates";
import { parseAmountToCents } from "@/lib/money";
import {
  createAccount,
  createCategory,
  createTransaction,
  deleteTransaction,
  updateAccount,
  updateCategory,
} from "@/lib/queries";
import { PALETTE_SLOTS, type AccountKind, type Direction, type PaletteSlot } from "@/lib/types";

function slot(value: FormDataEntryValue | null): PaletteSlot {
  const name = String(value ?? "");
  return (PALETTE_SLOTS as readonly string[]).includes(name) ? (name as PaletteSlot) : "gray";
}

function refreshAll() {
  revalidatePath("/");
  revalidatePath("/add");
  revalidatePath("/transactions");
  revalidatePath("/settings");
}

export type FormState = { error?: string; ok?: boolean };

export async function addTransaction(_prev: FormState, formData: FormData): Promise<FormState> {
  const amountCents = parseAmountToCents(String(formData.get("amount") ?? ""));
  if (!amountCents) return { error: "Enter an amount." };

  const direction = (
    String(formData.get("direction")) === "income" ? "income" : "expense"
  ) as Direction;

  const categoryId = String(formData.get("category_id") ?? "");
  if (!categoryId) return { error: direction === "income" ? "Pick a source." : "Pick a category." };

  const accountId = String(formData.get("account_id") ?? "");
  const occurredRaw = String(formData.get("occurred_at") ?? "");
  const occurred = occurredRaw ? fromLocalInputValue(occurredRaw) : null;

  try {
    await createTransaction({
      amount_cents: amountCents,
      direction,
      category_id: categoryId,
      account_id: accountId || null,
      merchant: String(formData.get("merchant") ?? ""),
      note: String(formData.get("note") ?? ""),
      occurred_at: (occurred ?? new Date()).toISOString(),
      source: "web",
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Something went wrong." };
  }

  refreshAll();
  return { ok: true };
}

export async function removeTransaction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (id) await deleteTransaction(id);
  refreshAll();
}

// --- Settings ---------------------------------------------------------------

export async function addAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give the card a name." };

  const kindRaw = String(formData.get("kind") ?? "credit");
  const kind = (["credit", "debit", "cash"].includes(kindRaw) ? kindRaw : "credit") as AccountKind;

  try {
    await createAccount({
      name,
      kind,
      last4:
        String(formData.get("last4") ?? "")
          .replace(/\D/g, "")
          .slice(0, 4) || null,
      color: slot(formData.get("color")),
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Couldn't add that card." };
  }

  refreshAll();
  return { ok: true };
}

export async function setAccountActive(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  if (id) await updateAccount(id, { is_active: active });
  refreshAll();
}

export async function addCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give the category a name." };

  const kind = (String(formData.get("kind")) === "income" ? "income" : "expense") as Direction;
  const budget = parseAmountToCents(String(formData.get("budget") ?? ""));

  try {
    await createCategory({
      name,
      kind,
      color: slot(formData.get("color")),
      monthly_budget_cents: kind === "expense" ? budget : null,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Couldn't add that category." };
  }

  refreshAll();
  return { ok: true };
}

export async function setCategoryBudget(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  // An empty box clears the budget and hands the category back to the
  // trailing-average check.
  await updateCategory(id, {
    monthly_budget_cents: parseAmountToCents(String(formData.get("budget") ?? "")),
  });
  refreshAll();
}

export async function setCategoryActive(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  if (id) await updateCategory(id, { is_active: active });
  refreshAll();
}
