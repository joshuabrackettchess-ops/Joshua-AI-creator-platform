import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Banner, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { createProductAction } from "@/lib/actions";
import { sql } from "@/lib/db";
import { isLowStock, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import type { Product } from "@/lib/types";

function swatch(category: string | null) {
  const key = (category ?? "").toLowerCase();
  if (key.includes("table")) return "swatch-tables";
  if (key.includes("seat")) return "swatch-seating";
  if (key.includes("stor")) return "swatch-storage";
  if (key.includes("light")) return "swatch-lighting";
  if (key.includes("bed")) return "swatch-bedroom";
  if (key.includes("textile") || key.includes("rug")) return "swatch-textiles";
  return "swatch-default";
}

export default async function ProductsPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before adding products.</Banner>;
  }
  const products = await sql<
    Product & {
      barcode: string | null;
      category: string | null;
    }
  >("select * from products where company_id = $1 order by name", [companyId]);

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="The things this company sells, with price and what is left."
        action={
          <Link href="/inventory" className="btn btn-secondary">
            Open stock
          </Link>
        }
      />
      {products.length === 0 ? (
        <Panel>
          <p className="text-[var(--muted)]">No products yet. Add the first one below.</p>
        </Panel>
      ) : (
        <div className="product-gallery">
          {products.map((product) => (
            <Link key={product.id} href={`/products/${product.id}`} className="product-tile">
              <div className={`product-swatch ${swatch(product.category)}`}>
                <span>{product.name.slice(0, 1)}</span>
              </div>
              <div className="product-tile-body">
                <p className="font-serif text-2xl leading-tight">{product.name}</p>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {product.sku} · {product.category ?? "Catalog"}
                </p>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="font-medium">{money(product.unit_price)}</span>
                  <span className={isLowStock(product) ? "text-[var(--warn)]" : "text-[var(--muted)]"}>
                    {product.stock_qty} left
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      <Panel className="mt-6 max-w-xl">
        <h2 className="mb-3 font-serif text-2xl">Add product</h2>
        <ActionForm action={createProductAction} submitLabel="Add product">
          <Field label="Name">
            <input className={inputClass} name="name" required />
          </Field>
          <Field label="SKU">
            <input className={inputClass} name="sku" required />
          </Field>
          <Field label="Unit price">
            <input className={inputClass} name="unit_price" type="number" min="0" step="0.01" required />
          </Field>
          <Field label="Stock">
            <input className={inputClass} name="stock_qty" type="number" min="0" step="1" defaultValue={0} required />
          </Field>
          <Field label="Low-stock threshold">
            <input
              className={inputClass}
              name="low_stock_threshold"
              type="number"
              min="0"
              step="1"
              defaultValue={5}
              required
            />
          </Field>
        </ActionForm>
      </Panel>
    </>
  );
}
