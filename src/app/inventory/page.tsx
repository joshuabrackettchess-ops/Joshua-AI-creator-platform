import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { Banner, PageHeader, Panel } from "@/components/ui";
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
      <section className="home-ledger">
        <div>
          <p className="text-sm text-[var(--muted)]">Items</p>
          <p className="mt-1 font-serif text-3xl">{products.length}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Low stock</p>
          <p className="mt-1 font-serif text-3xl">{low}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Inventory value</p>
          <p className="mt-1 font-serif text-3xl">{money(value)}</p>
        </div>
      </section>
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
            { key: "qty", label: "Quantity" },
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
              qty: `${product.stock_qty} ${product.unit}`,
              value: money(Number(product.cost) * product.stock_qty),
              status: isLowStock(product) ? "low stock" : "in stock",
            },
          }))}
        />
      </Panel>
    </>
  );
}
