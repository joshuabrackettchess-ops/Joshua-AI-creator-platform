import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { DataTable } from "@/components/data-table";
import { Banner, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { createProductAction } from "@/lib/actions";
import { sql } from "@/lib/db";
import { isLowStock, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import type { Product } from "@/lib/types";

export default async function ProductsPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before adding products.</Banner>;
  }
  const products = await sql<
    Product & {
      barcode: string | null;
      category: string | null;
      brand: string | null;
      cost: string | number;
      unit: string;
    }
  >("select * from products where company_id = $1 order by name", [companyId]);

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Manage the catalog, pricing, barcodes, and product records."
        action={
          <Link href="/inventory" className="btn btn-secondary">
            Open inventory
          </Link>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel>
          <DataTable
            exportName="products"
            emptyTitle="No matching products"
            emptyBody="Add a product, or clear the search."
            filters={[
              { value: "low stock", label: "Low stock" },
              { value: "in stock", label: "In stock" },
            ]}
            columns={[
              { key: "name", label: "Product" },
              { key: "sku", label: "SKU" },
              { key: "category", label: "Category" },
              { key: "price", label: "Price", align: "right" },
              { key: "stock", label: "Stock", align: "right" },
              { key: "status", label: "Status" },
            ]}
            rows={products.map((product) => ({
              id: String(product.id),
              href: `/products/${product.id}`,
              search: `${product.name} ${product.sku} ${product.barcode ?? ""} ${product.category ?? ""}`,
              status: isLowStock(product) ? "low stock" : "in stock",
              cells: {
                name: product.name,
                sku: product.sku,
                category: product.category ?? "—",
                price: money(product.unit_price),
                stock: String(product.stock_qty),
                status: isLowStock(product) ? "low stock" : "in stock",
              },
            }))}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Add product</h2>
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
      </div>
    </>
  );
}
