"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: "/", label: "Watchlist" },
    { href: "/method", label: "Method" },
    { href: "/portfolio", label: "Portfolio" },
    signedIn
      ? { href: "/profile", label: "Profile" }
      : { href: "/signin", label: "Sign in" },
  ];

  return (
    <nav className="flex flex-wrap gap-1">
      {links.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-lg px-3 py-2 text-sm ${
              active
                ? "bg-white/10 text-white"
                : "text-[var(--muted)] hover:bg-white/5 hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
