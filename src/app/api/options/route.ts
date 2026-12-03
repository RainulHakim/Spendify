import { getAccounts, getCategories } from "@/lib/queries";
import { isAuthorizedShortcut, unauthorized } from "@/lib/shortcut-auth";

export const dynamic = "force-dynamic";

/**
 * Feeds the Shortcut's menus.
 *
 * The Shortcut calls this first and builds its "which card?" and "which
 * category?" menus from the response, so adding a card in Settings shows up
 * on your phone immediately — the Shortcut itself never needs editing.
 */
export async function GET(request: Request) {
  if (!isAuthorizedShortcut(request)) return unauthorized();

  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);

  return Response.json(
    {
      ok: true,
      accounts: accounts.map((a) => a.name),
      expenseCategories: categories.filter((c) => c.kind === "expense").map((c) => c.name),
      incomeCategories: categories.filter((c) => c.kind === "income").map((c) => c.name),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
