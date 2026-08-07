export type Direction = "expense" | "income";
export type AccountKind = "credit" | "debit" | "cash";

/**
 * Colors are stored as palette slot names, not hex. Each slot resolves to a
 * differently-stepped hex in light and dark mode via CSS custom properties,
 * so a category stays legible in both themes.
 */
export const PALETTE_SLOTS = [
  "blue",
  "orange",
  "aqua",
  "yellow",
  "magenta",
  "green",
  "violet",
  "red",
  "gray",
] as const;

export type PaletteSlot = (typeof PALETTE_SLOTS)[number];

export function slotVar(slot: string): string {
  return `var(--series-${(PALETTE_SLOTS as readonly string[]).includes(slot) ? slot : "gray"})`;
}

export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  last4: string | null;
  color: PaletteSlot;
  is_active: boolean;
  sort_order: number;
};

export type Category = {
  id: string;
  name: string;
  kind: Direction;
  color: PaletteSlot;
  monthly_budget_cents: number | null;
  is_active: boolean;
  sort_order: number;
};

export type Transaction = {
  id: string;
  amount_cents: number;
  direction: Direction;
  account_id: string | null;
  category_id: string | null;
  merchant: string | null;
  note: string | null;
  occurred_at: string;
  source: "web" | "shortcut";
  created_at: string;
};

/** A transaction joined with the names/colors needed to render it. */
export type TransactionRow = Transaction & {
  account_name: string | null;
  account_color: string | null;
  category_name: string | null;
  category_color: string | null;
};
