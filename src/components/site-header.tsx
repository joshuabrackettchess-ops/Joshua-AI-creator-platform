"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { MuteToggle } from "@/components/mute-toggle";
import { SearchForm } from "@/components/search-form";
import { categories } from "@/lib/catalog";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand">
          <BrandMark />
          <span>Lantern Arcade</span>
        </Link>
        <SearchForm />
        <nav className="nav-links" aria-label="Primary">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            Home
          </Link>
          <Link href="/catalog" aria-current={pathname === "/catalog" ? "page" : undefined}>
            Catalog
          </Link>
          <Link
            href="/favorites"
            aria-current={pathname === "/favorites" ? "page" : undefined}
          >
            Favorites
          </Link>
          <Link
            href="/recent"
            aria-current={pathname === "/recent" ? "page" : undefined}
          >
            Recent
          </Link>
          <MuteToggle />
        </nav>
      </div>
      <div className="header-inner" style={{ paddingTop: 0 }}>
        <nav className="chip-row" aria-label="Categories">
          {categories.map((category) => (
            <Link
              key={category.id}
              className={`chip${pathname === `/category/${category.id}` ? " active" : ""}`}
              href={`/category/${category.id}`}
            >
              {category.title}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
