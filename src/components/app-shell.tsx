import Link from "next/link";
import { NavLinks } from "@/components/nav-links";
import { signOut } from "@/lib/actions";
import { getAuthUser } from "@/lib/auth";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[#0d141c]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="block">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
              Market research
            </p>
            <p className="text-lg font-semibold">Watchlist desk</p>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <NavLinks signedIn={Boolean(user)} />
            {user ? (
              <form action={signOut}>
                <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm text-[var(--muted)]">
                  Sign out
                </button>
              </form>
            ) : (
              <Link
                href="/signup"
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)]"
              >
                Sign up
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl px-5 pb-8 text-xs text-[var(--muted)]">
        Fixed watchlist of major cryptocurrencies, large US stocks, and SPY.
        Public chart history only. Estimates are not predictions and not
        financial advice.
      </footer>
    </div>
  );
}
