import Link from "next/link";
import { logout } from "@/app/login/actions";
import { NavLinks } from "@/components/NavLinks";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 pb-28 sm:px-6 sm:pb-10">
      <header className="flex items-center justify-between gap-4 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Spendify
        </Link>

        <div className="flex items-center gap-1">
          <nav className="hidden sm:block">
            <NavLinks />
          </nav>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--raised)]"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Bottom bar on phones — this app is used mostly one-handed. */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--hairline)] bg-[var(--surface-1)] pb-[env(safe-area-inset-bottom)] sm:hidden">
        <NavLinks variant="bar" />
      </nav>
    </div>
  );
}
