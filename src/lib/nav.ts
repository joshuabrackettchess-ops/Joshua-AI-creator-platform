import type { NavSection } from "@/components/nav-links";

export function buildNav(enabled: Set<string>): NavSection[] {
  const sections: NavSection[] = [
    {
      id: "overview",
      label: "Overview",
      items: [{ href: "/", label: "Dashboard", icon: "dashboard", module: "dashboard" }],
    },
    {
      id: "sales",
      label: "Sales",
      items: [
        { href: "/pos", label: "Point of sale", icon: "pos", module: "pos" },
        { href: "/sales", label: "Sales", icon: "sales", module: "orders" },
        { href: "/orders", label: "Orders", icon: "orders", module: "orders" },
        { href: "/invoices", label: "Invoices", icon: "invoices", module: "invoices" },
        { href: "/customers", label: "Customers", icon: "customers", module: "customers" },
      ],
    },
    {
      id: "catalog",
      label: "Catalog",
      items: [
        { href: "/products", label: "Products", icon: "products", module: "inventory" },
        { href: "/inventory", label: "Inventory", icon: "inventory", module: "inventory" },
      ],
    },
    {
      id: "supply",
      label: "Supply chain",
      items: [
        { href: "/suppliers", label: "Suppliers", icon: "suppliers", module: "purchasing" },
        { href: "/purchasing", label: "Purchasing", icon: "purchasing", module: "purchasing" },
        { href: "/locations", label: "Warehouse", icon: "warehouse", module: "locations" },
        { href: "/deliveries", label: "Deliveries", icon: "deliveries", module: "orders" },
      ],
    },
    {
      id: "operations",
      label: "Operations",
      items: [
        { href: "/employees", label: "Employees", icon: "employees", module: "employees" },
        { href: "/restaurant", label: "Restaurant", icon: "orders", module: "restaurant" },
        { href: "/manufacturing", label: "Manufacturing", icon: "inventory", module: "manufacturing" },
        { href: "/services", label: "Services", icon: "employees", module: "services" },
      ],
    },
    {
      id: "finance",
      label: "Finance",
      items: [
        { href: "/finance", label: "Financials", icon: "finance", module: "finance" },
        { href: "/reports", label: "Reports", icon: "reports", module: "reports" },
        { href: "/settings", label: "Settings", icon: "settings", module: "settings" },
      ],
    },
  ];

  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.module || enabled.has(item.module) || item.module === "dashboard"),
    }))
    .filter((section) => section.items.length > 0);
}