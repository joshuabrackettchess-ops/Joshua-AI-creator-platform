"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { IconBell, IconMenu, IconSearch } from "./icons";
import { NavLinks, type NavSection } from "./nav-links";

const PRIMARY = [
  { href: "/", label: "Home" },
  { href: "/pos", label: "Sell" },
  { href: "/products", label: "Products" },
  { href: "/orders", label: "Orders" },
  { href: "/finance", label: "Money" },
];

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
  logout: () => Promise<void>;
  setLocation: (formData: FormData) => Promise<void>;
  setCompany: (formData: FormData) => Promise<void>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [roomsOpen, setRoomsOpen] = useState(false);
  const available = new Set(sections.flatMap((section) => section.items.map((item) => item.href)));

  return (
    <div className={`app-shell ${theme === "dark" ? "theme-dark" : ""}`}>
      <header className="masthead no-print">
        <div className="masthead-brand">
          <button
            className="btn btn-secondary btn-icon menu-toggle"
            type="button"
            onClick={() => setRoomsOpen(true)}
            aria-label="Open rooms"
          >
            <IconMenu className="h-4 w-4" />
          </button>
          <Link href="/" className="masthead-mark">
            {logoUrl ? (
              // Arbitrary merchant logo URLs are stored as-is.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" />
            ) : (
              businessName.slice(0, 1)
            )}
          </Link>
          <div className="min-w-0">
            <p className="masthead-kicker">Business OS</p>
            <p className="masthead-name">{businessName}</p>
          </div>
        </div>
        <nav className="masthead-nav" aria-label="Primary">
          {PRIMARY.filter((item) => item.href === "/" || available.has(item.href)).map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={active ? "is-active" : ""}>
                {item.label}
              </Link>
            );
          })}
          <button type="button" onClick={() => setRoomsOpen(true)}>
            All rooms
          </button>
        </nav>
        <div className="masthead-tools">
          <form action="/search" className="masthead-search">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input className="field-control pl-9" name="q" placeholder="Find anything" />
          </form>
          {companies.length > 1 ? (
            <form action={setCompany}>
              <select
                className="field-control"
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
          <form action={setLocation} className="masthead-location">
            <select
              className="field-control"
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
            <summary className="btn btn-secondary list-none">{userName.split(" ")[0]}</summary>
            <div className="card absolute right-0 z-30 mt-2 w-52 p-3 text-sm">
              <p className="font-medium">{userName}</p>
              <p className="capitalize text-[var(--muted)]">{userRole}</p>
              <Link href="/settings" className="mt-3 block font-medium">
                Business settings
              </Link>
              <form action={logout} className="mt-2">
                <button className="btn btn-secondary w-full" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>

      {roomsOpen ? (
        <div className="rooms-layer no-print">
          <button className="rooms-scrim" aria-label="Close rooms" onClick={() => setRoomsOpen(false)} />
          <aside className="rooms-panel">
            <div className="rooms-head">
              <div>
                <p className="masthead-kicker">Rooms</p>
                <p className="masthead-name">{businessName}</p>
              </div>
              <button className="btn btn-secondary" type="button" onClick={() => setRoomsOpen(false)}>
                Close
              </button>
            </div>
            <NavLinks sections={sections} onNavigate={() => setRoomsOpen(false)} />
          </aside>
        </div>
      ) : null}

      <main className="page-main">{children}</main>

      <nav className="mobile-nav no-print">
        <Link href="/">Home</Link>
        <Link href="/pos">Sell</Link>
        <Link href="/orders">Orders</Link>
        <button type="button" onClick={() => setRoomsOpen(true)}>
          Rooms
        </button>
      </nav>
    </div>
  );
}
