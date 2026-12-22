"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  IconBox,
  IconBriefcase,
  IconCart,
  IconChart,
  IconDashboard,
  IconInvoice,
  IconLayers,
  IconPos,
  IconReceipt,
  IconSettings,
  IconTruck,
  IconUsers,
  IconWarehouse,
} from "./icons";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  module?: string;
};

export type NavSection = {
  id: string;
  label: string;
  items: NavItem[];
};

const ICONS: Record<string, ReactNode> = {
  dashboard: <IconDashboard />,
  products: <IconBox />,
  inventory: <IconLayers />,
  sales: <IconCart />,
  orders: <IconReceipt />,
  customers: <IconUsers />,
  suppliers: <IconTruck />,
  purchasing: <IconTruck />,
  warehouse: <IconWarehouse />,
  deliveries: <IconTruck />,
  employees: <IconBriefcase />,
  finance: <IconChart />,
  reports: <IconChart />,
  settings: <IconSettings />,
  pos: <IconPos />,
  invoices: <IconInvoice />,
};

export function NavLinks({
  sections,
  collapsed,
  onNavigate,
}: {
  sections: NavSection[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <nav className="flex-1 overflow-y-auto pb-4">
      {sections.map((section) => {
        const expanded = collapsed || open[section.id] !== false;
        return (
          <div key={section.id} className="nav-section">
            <button
              type="button"
              className="nav-section-label"
              onClick={() =>
                setOpen((current) => ({
                  ...current,
                  [section.id]: current[section.id] === false,
                }))
              }
            >
              {section.label}
              <span>{expanded ? "–" : "+"}</span>
            </button>
            {expanded
              ? section.items.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`nav-link ${active ? "is-active" : ""}`}
                      title={item.label}
                      onClick={onNavigate}
                    >
                      {ICONS[item.icon] ?? <IconBox />}
                      <span>{item.label}</span>
                    </Link>
                  );
                })
              : null}
          </div>
        );
      })}
    </nav>
  );
}
