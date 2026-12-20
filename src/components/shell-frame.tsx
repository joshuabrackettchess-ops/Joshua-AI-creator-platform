"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { IconBell, IconCollapse, IconMenu, IconSearch } from "./icons";
import { NavLinks, type NavSection } from "./nav-links";

export function ShellFrame({
  businessName,
  logoUrl,
  userName,
  userRole,
  unread,
  locations,
  locationId,
  companies,
  companyId,
  sections,
  theme,
  persistence,
  logout,
  setLocation,
  setCompany,
  children,
}: {
  businessName: string;
  logoUrl: string | null;
  userName: string;
  userRole: string;
  unread: number;
  locations: Array<{ id: number; name: string }>;
  locationId: number | null;
  companies: Array<{ id: number; name: string }>;
  companyId: number;
  sections: NavSection[];
  theme: "light" | "dark";
  persistence: string;
  logout: () => Promise<void>;
  setLocation: (formData: FormData) => Promise<void>;
  setCompany: (formData: FormData) => Promise<void>;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={`app-frame ${collapsed ? "is-collapsed" : ""} ${theme === "dark" ? "theme-dark" : ""}`}>
      <aside className="sidebar no-print">
        <div className="sidebar-brand">
          <div className="brand-mark">
            {logoUrl ? (
              // Arbitrary merchant logo URLs are stored as-is.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" />
            ) : (
              businessName.slice(0, 1)
            )}
          </div>
          <div className="brand-copy min-w-0">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#8ea0b8]">Business OS</p>
            <p className="truncate text-sm font-semibold">{businessName}</p>
          </div>
        </div>
        <NavLinks sections={sections} collapsed={collapsed} />
        <div className="sidebar-foot px-4 pb-4 text-xs text-[#8ea0b8]">
          Data: {persistence}
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            className="absolute inset-0 bg-[#0b1f3a]/50"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="sidebar mobile-drawer relative z-10 w-[280px]">
            <div className="sidebar-brand">
              <div className="brand-mark">{businessName.slice(0, 1)}</div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#8ea0b8]">Business OS</p>
                <p className="text-sm font-semibold">{businessName}</p>
              </div>
            </div>
            <NavLinks sections={sections} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="min-w-0">
        <header className="topbar no-print">
          <button
            className="btn btn-secondary btn-icon lg:hidden"
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <IconMenu className="h-4 w-4" />
          </button>
          <button
            className="btn btn-secondary btn-icon hidden lg:inline-flex"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label="Collapse sidebar"
          >
            <IconCollapse className="h-4 w-4" />
          </button>
          <form action="/search" className="relative min-w-0 flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              className="field-control pl-9"
              name="q"
              placeholder="Search products, customers, orders, invoices"
            />
          </form>
          {companies.length > 1 ? (
            <form action={setCompany} className="hidden md:block">
              <select
                className="field-control min-w-[140px]"
                name="company_id"
                defaultValue={companyId}
                onChange={(event) => event.currentTarget.form?.requestSubmit()}
              >
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </form>
          ) : null}
          <form action={setLocation} className="hidden md:block">
            <select
              className="field-control min-w-[140px]"
              name="location_id"
              defaultValue={locationId ?? "all"}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
            >
              <option value="all">All locations</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </form>
          <Link href="/notifications" className="btn btn-secondary btn-icon relative" aria-label="Notifications">
            <IconBell className="h-4 w-4" />
            {unread ? (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--danger)] px-1 text-[10px] text-white">
                {unread}
              </span>
            ) : null}
          </Link>
          <details className="relative">
            <summary className="btn btn-secondary list-none">
              <span className="hidden sm:inline">{userName}</span>
              <span className="sm:hidden">{userName.slice(0, 1)}</span>
            </summary>
            <div className="card absolute right-0 mt-2 w-52 p-3 text-sm">
              <p className="font-medium">{userName}</p>
              <p className="text-[var(--muted)] capitalize">{userRole}</p>
              <Link href="/settings" className="mt-3 block text-[var(--accent)]">
                Business settings
              </Link>
              <form action={logout} className="mt-2">
                <button className="btn btn-secondary w-full" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </header>
        <main className="page-main">{children}</main>
      </div>

      <nav className="mobile-nav no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--line)] bg-[var(--panel)] px-2 py-2 lg:hidden">
        <Link href="/" className="px-2 py-2 text-center text-xs">Dashboard</Link>
        <Link href="/pos" className="px-2 py-2 text-center text-xs">POS</Link>
        <Link href="/orders" className="px-2 py-2 text-center text-xs">Orders</Link>
        <button className="px-2 py-2 text-center text-xs font-normal" type="button" onClick={() => setMobileOpen(true)}>
          More
        </button>
      </nav>
    </div>
  );
}
