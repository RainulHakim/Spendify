import type { AccountKind, Direction, PaletteSlot } from "./types";

/**
 * Hand-written schema type for the Supabase client. Without it, supabase-js
 * infers `never` for insert/update payloads and every write fails to compile.
 * Keep this in sync with supabase/schema.sql.
 */

type AccountRow = {
  id: string;
  name: string;
  kind: AccountKind;
  last4: string | null;
  color: PaletteSlot;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
  kind: Direction;
  color: PaletteSlot;
  monthly_budget_cents: number | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

type TransactionRowDb = {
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

/** Columns with a database default are optional on insert. */
type Insertable<T, Required extends keyof T> = Pick<T, Required> & Partial<Omit<T, Required>>;

export type Database = {
  public: {
    Tables: {
      accounts: {
        Row: AccountRow;
        Insert: Insertable<AccountRow, "name">;
        Update: Partial<AccountRow>;
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: Insertable<CategoryRow, "name" | "kind">;
        Update: Partial<CategoryRow>;
        Relationships: [];
      };
      transactions: {
        Row: TransactionRowDb;
        Insert: Insertable<TransactionRowDb, "amount_cents" | "direction">;
        Update: Partial<TransactionRowDb>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
