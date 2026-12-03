import { currentMonth, monthRange } from "@/lib/dates";
import { formatCents, parseAmountToCents } from "@/lib/money";
import {
  createTransaction,
  findAccountByName,
  findCategoryByName,
  getTransactionsInRange,
} from "@/lib/queries";
import { isAuthorizedShortcut, unauthorized } from "@/lib/shortcut-auth";
import type { Direction } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * The endpoint the iPhone Shortcut posts to.
 *
 * Deliberately forgiving: it takes category and account by *name* (the
 * Shortcut sends what you tapped), matches case-insensitively, and falls back
 * to the Other bucket rather than rejecting an entry. Losing a logged expense
 * to a validation error is worse than filing it slightly wrong.
 *
 * Body: { amount, type?, category?, account?, merchant?, note? }
 */
export async function POST(request: Request) {
  if (!isAuthorizedShortcut(request)) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, message: "Body must be JSON." }, { status: 400 });
  }

  const amountCents = parseAmountToCents(body.amount as string);
  if (!amountCents) {
    return Response.json(
      { ok: false, message: `Couldn't read an amount from "${String(body.amount ?? "")}".` },
      { status: 400 },
    );
  }

  const rawType = String(body.type ?? "expense").toLowerCase();
  const direction: Direction = rawType.startsWith("in") ? "income" : "expense";

  const categoryName = String(body.category ?? "").trim();
  const accountName = String(body.account ?? "").trim();

  let category = categoryName ? await findCategoryByName(categoryName, direction) : null;
  let fellBack = false;
  if (!category) {
    category = await findCategoryByName(
      direction === "income" ? "Other Income" : "Other",
      direction,
    );
    fellBack = Boolean(categoryName);
  }

  const account = accountName ? await findAccountByName(accountName) : null;

  await createTransaction({
    amount_cents: amountCents,
    direction,
    account_id: account?.id ?? null,
    category_id: category?.id ?? null,
    merchant: (body.merchant as string) ?? null,
    note: (body.note as string) ?? null,
    source: "shortcut",
  });

  // Send back a month-to-date figure so the Shortcut's confirmation banner is
  // actually useful — you see the running total without opening anything.
  const { start, end } = monthRange(currentMonth());
  const monthTx = await getTransactionsInRange(start, end);
  const spent = monthTx
    .filter((t) => t.direction === "expense")
    .reduce((sum, t) => sum + t.amount_cents, 0);

  const parts = [
    `${direction === "income" ? "+" : ""}${formatCents(amountCents)}`,
    category?.name,
    account?.name,
  ].filter(Boolean);

  const message =
    `${parts.join(" · ")}\n${formatCents(spent, { cents: false })} spent this month` +
    (fellBack ? `\n(couldn't find "${categoryName}", filed under ${category?.name})` : "");

  return Response.json({ ok: true, message, monthToDateCents: spent });
}
