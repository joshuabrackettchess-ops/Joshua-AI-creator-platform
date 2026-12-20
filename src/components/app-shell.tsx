import Link from "next/link";
import { persistenceMode } from "@/lib/db";
import { listCompanies } from "@/lib/store";
import { readCompanyCookie } from "@/lib/company-cookie";
import { selectCompany } from "@/lib/actions";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/products", label: "Products" },
  { href: "/customers", label: "Customers" },
  { href: "/sales", label: "Sales" },
  { href: "/invoices", label: "Invoices" },
  { href: "/companies", label: "Companies" },
];

export async function AppShell({ children }: { children: React.ReactNode }) {
  const companies = await listCompanies().catch(() => []);
  const cookieId = await readCompanyCookie();
  const current =
    companies.find((company) => company.id === cookieId) ?? companies[0] ?? null;
  const mode = persistenceMode();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-[var(--line)] bg-[#1c1915] text-[#f4f1ea] md:border-b-0 md:border-r">
        <div className="px-5 py-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#cbbfaa]">
            Store ops
          </p>
          <p className="mt-1 text-lg font-semibold">Counter & ledger</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 md:flex-col">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-[#efe8da] hover:bg-white/10"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden px-5 pb-5 text-xs text-[#cbbfaa] md:block">
          Data: {mode === "local" ? "local demo database" : mode}
        </div>
      </aside>
      <div>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--panel)] px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
              Active company
            </p>
            <p className="font-medium">{current?.name ?? "No company yet"}</p>
          </div>
          {companies.length > 0 ? (
            <form action={selectCompany} className="flex items-center gap-2">
              <select
                name="company_id"
                defaultValue={current?.id}
                className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
              >
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
              <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                Switch
              </button>
            </form>
          ) : null}
        </header>
        <main className="px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
