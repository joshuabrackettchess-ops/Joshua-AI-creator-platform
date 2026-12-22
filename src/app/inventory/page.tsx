import Link from "next/link";
import { ProductMark } from "@/components/product-mark";
import { Banner, PageHeader } from "@/components/ui";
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
    category: string | null;
    image_url: string | null;
    location_id: number | null;
  }>(
    locationId
      ? "select id, name, sku, stock_qty, low_stock_threshold, cost, unit, category, image_url, location_id from products where company_id = $1 and location_id = $2 order by name"
      : "select id, name, sku, stock_qty, low_stock_threshold, cost, unit, category, image_url, location_id from products where company_id = $1 order by name",
    locationId ? [companyId, locationId] : [companyId],
  );
  const value = await inventoryValue(companyId);
  const low = products.filter(isLowStock).length;
  const peak = Math.max(1, ...products.map((product) => product.stock_qty));
  const ordered = [...products].sort((a, b) => Number(isLowStock(b)) - Number(isLowStock(a)) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Stock"
        description="What is on the floor and in the warehouse, with the pieces that need replenishment first."
        action={<Link href="/products" className="btn btn-secondary">Open products</Link>}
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
          <p className="text-sm text-[var(--muted)]">Stock value</p>
          <p className="mt-1 font-serif text-3xl">{money(value)}</p>
        </div>
      </section>
      {ordered.length === 0 ? (
        <p className="text-[var(--muted)]">Add products to start tracking stock.</p>
      ) : (
        <ul className="stock-list">
          {ordered.map((product) => {
            const lowStock = isLowStock(product);
            return (
              <li key={product.id}>
                <Link href={`/products/${product.id}`} className="stock-row">
                  <ProductMark compact category={product.category} name={product.name} imageUrl={product.image_url} />
                  <div className="min-w-0">
                    <p className="font-serif text-2xl leading-tight">{product.name}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {product.sku} · {product.stock_qty} {product.unit}
                    </p>
                    <div className="stock-bar" aria-hidden="true">
                      <span style={{ width: `${Math.max(6, (product.stock_qty / peak) * 100)}%` }} />
                    </div>
                  </div>
                  <div className="stock-side">
                    <p className={lowStock ? "text-[var(--warn)]" : "text-[var(--muted)]"}>
                      {lowStock ? "Low stock" : "In stock"}
                    </p>
                    <p className="ledger-figure">{money(Number(product.cost) * product.stock_qty)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
