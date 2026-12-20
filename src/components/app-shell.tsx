import { persistenceMode } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getBusiness, listEnabledModules, listNotifications, refreshAlerts } from "@/lib/platform";
import { MODULES } from "@/lib/modules";
import { logoutAction } from "@/lib/platform-actions";
import { NavLinks } from "@/components/nav-links";
import Link from "next/link";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    return <>{children}</>;
  }

  await refreshAlerts(user.company_id).catch(() => undefined);
  const business = await getBusiness(user.company_id);
  const enabled = new Set(await listEnabledModules(user.company_id));
  const links = MODULES.filter((module) => enabled.has(module.key));
  const notifications = await listNotifications(user.company_id);
  const unread = notifications.filter((item) => !item.read_at).length;
  const mode = persistenceMode();
  const theme = business?.theme === "dark" ? "dark" : "light";

  return (
    <div
      className={`min-h-screen md:grid md:grid-cols-[240px_1fr] ${
        theme === "dark" ? "theme-dark" : ""
      }`}
    >
      <aside className="no-print border-b border-[var(--line)] bg-[#1c1915] text-[#f4f1ea] md:border-b-0 md:border-r">
        <div className="px-5 py-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#cbbfaa]">
            Business OS
          </p>
          <p className="mt-1 text-lg font-semibold">{business?.name ?? "Business"}</p>
        </div>
        <NavLinks links={links.map((link) => ({ href: link.href, label: link.label }))} />
        <div className="hidden px-5 pb-5 text-xs text-[#cbbfaa] md:block">
          Data: {mode === "local" ? "local relational database" : mode}
        </div>
      </aside>
      <div>
        <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--panel)] px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
              Signed in
            </p>
            <p className="font-medium">
              {user.name} · {user.role}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/notifications" className="text-sm underline">
              Notifications{unread ? ` (${unread})` : ""}
            </Link>
            <form action={logoutAction}>
              <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main className="px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
