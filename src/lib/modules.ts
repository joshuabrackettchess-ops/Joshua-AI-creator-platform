export const INDUSTRIES = [
  "retail",
  "restaurant",
  "grocery",
  "furniture",
  "clothing",
  "warehouse",
  "manufacturing",
  "distribution",
  "automotive",
  "construction",
  "healthcare",
  "professional_services",
  "online",
  "wholesale",
  "other",
] as const;

export type Industry = (typeof INDUSTRIES)[number];

export const MODULES = [
  { key: "dashboard", label: "Dashboard", href: "/" },
  { key: "pos", label: "Point of sale", href: "/pos" },
  { key: "inventory", label: "Inventory", href: "/products" },
  { key: "orders", label: "Orders", href: "/orders" },
  { key: "customers", label: "Customers", href: "/customers" },
  { key: "invoices", label: "Invoices", href: "/invoices" },
  { key: "purchasing", label: "Purchasing", href: "/purchasing" },
  { key: "locations", label: "Locations", href: "/locations" },
  { key: "employees", label: "Employees", href: "/employees" },
  { key: "finance", label: "Finance", href: "/finance" },
  { key: "reports", label: "Reports", href: "/reports" },
  { key: "restaurant", label: "Restaurant", href: "/restaurant" },
  { key: "manufacturing", label: "Manufacturing", href: "/manufacturing" },
  { key: "services", label: "Services", href: "/services" },
  { key: "settings", label: "Settings", href: "/settings" },
] as const;

export type ModuleKey = (typeof MODULES)[number]["key"];

const CORE: ModuleKey[] = [
  "dashboard",
  "inventory",
  "orders",
  "customers",
  "invoices",
  "employees",
  "finance",
  "reports",
  "settings",
];

export function modulesForIndustry(industry: string): ModuleKey[] {
  const enabled = new Set<ModuleKey>(CORE);
  const add = (...keys: ModuleKey[]) => keys.forEach((key) => enabled.add(key));

  switch (industry) {
    case "restaurant":
      add("pos", "purchasing", "restaurant", "locations");
      break;
    case "grocery":
    case "retail":
    case "clothing":
    case "furniture":
    case "online":
      add("pos", "purchasing", "locations");
      break;
    case "warehouse":
    case "distribution":
    case "wholesale":
      add("purchasing", "locations", "pos");
      break;
    case "manufacturing":
      add("purchasing", "locations", "manufacturing");
      break;
    case "automotive":
    case "construction":
    case "healthcare":
    case "professional_services":
      add("services", "purchasing", "pos");
      break;
    default:
      add("pos", "purchasing", "locations");
  }
  return MODULES.map((module) => module.key).filter((key) => enabled.has(key));
}

export const INDUSTRY_LABELS: Record<string, string> = {
  retail: "Retail",
  restaurant: "Restaurant",
  grocery: "Grocery",
  furniture: "Furniture",
  clothing: "Clothing",
  warehouse: "Warehouse",
  manufacturing: "Manufacturing",
  distribution: "Distribution",
  automotive: "Automotive",
  construction: "Construction",
  healthcare: "Healthcare administration",
  professional_services: "Professional services",
  online: "Online store",
  wholesale: "Wholesale",
  other: "Other",
};
