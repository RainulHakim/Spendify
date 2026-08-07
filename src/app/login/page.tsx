import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Spendify</h1>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">Enter your password to continue.</p>

      <form action={login} className="mt-8 space-y-3">
        <input type="hidden" name="next" value={params.next ?? "/"} />
        <input
          type="password"
          name="password"
          autoFocus
          autoComplete="current-password"
          placeholder="Password"
          className="w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] px-4 py-3 outline-none focus:border-[var(--series-blue)]"
        />
        {params.error ? (
          <p role="alert" className="text-sm text-[var(--status-critical)]">
            Incorrect password.
          </p>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-xl bg-[var(--series-blue)] px-4 py-3 font-medium text-white active:opacity-90"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}
