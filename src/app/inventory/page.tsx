import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { Banner, PageHeader, Panel, StatCard } from "@/components/ui";
import { sql } from "@/lib/db";
import { isLowStock, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { inventoryValue } from "@/lib/platform";
import { readLocationCookie } from "@/lib/location-cookie";

export default async function InventoryPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing inventory.</Banner>;
  }
  const locationId = await readLocationCookie();
  const products = await sql<{
    id: number;
    name: string;
    sku: string;
    stock_qty: number;
    low_stock_threshold: number;
    cost: string | number;
    unit: string;
    location_id: number | null;
  }>(
    locationId
      ? "select id, name, sku, stock_qty, low_stock_threshold, cost, unit, location_id from products where company_id = $1 and location_id = $2 order by name"
      : "select id, name, sku, stock_qty, low_stock_threshold, cost, unit, location_id from products where company_id = $1 order by name",
    locationId ? [companyId, locationId] : [companyId],
  );
  const value = await inventoryValue(companyId);
  const low = products.filter(isLowStock).length;

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Inventory"
        description="Track quantities, stock value, and items that need replenishment."
        action={<Link href="/products" className="btn btn-secondary">Manage products</Link>}
      />
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <StatCard label="Items" value={String(products.length)} hint="In the current location view" />
        <StatCard label="Low stock" value={String(low)} hint="At or below threshold" />
        <StatCard label="Inventory value" value={money(value)} hint="All locations, at cost" />
      </div>
      <Panel>
        <DataTable
          exportName="inventory"
          emptyTitle="No inventory records"
          emptyBody="Add products to start tracking stock."
          filters={[
            { value: "low stock", label: "Low stock" },
            { value: "in stock", label: "In stock" },
          ]}
          columns={[
            { key: "name", label: "Item" },
            { key: "sku", label: "SKU" },
            { key: "qty", label: "Quantity", align: "right" },
            { key: "unit", label: "Unit" },
            { key: "value", label: "Value", align: "right" },
            { key: "status", label: "Status" },
          ]}
          rows={products.map((product) => ({
            id: String(product.id),
            href: `/products/${product.id}`,
            search: `${product.name} ${product.sku}`,
            status: isLowStock(product) ? "low stock" : "in stock",
            cells: {
              name: product.name,
              sku: product.sku,
              qty: String(product.stock_qty),
              unit: product.unit,
              value: money(Number(product.cost) * product.stock_qty),
              status: isLowStock(product) ? "low stock" : "in stock",
            },
          }))}
        />
      </Panel>
    </>
  );
}
