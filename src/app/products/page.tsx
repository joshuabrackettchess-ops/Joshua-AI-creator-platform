import { ActionForm } from "@/components/action-form";
import { SearchForm } from "@/components/search-form";
import {
  Banner,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
import {
  createProductAction,
  deleteProductAction,
  restockProductAction,
  updateProductAction,
} from "@/lib/actions";
import { adjustStockAction, saveProductDetailsAction } from "@/lib/platform-actions";
import { sql } from "@/lib/db";
import { isLowStock, matchesQuery, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import type { Product } from "@/lib/types";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; stock?: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before adding products.</Banner>
    );
  }
  const { q = "", stock = "all" } = await searchParams;
  const detailed = await sql<Product & {
    barcode: string | null;
    description: string | null;
    category: string | null;
    brand: string | null;
    cost: string | number;
    unit: string;
    item_kind: string;
    expires_on: string | null;
    lot_number: string | null;
    variation: string | null;
    image_url: string | null;
  }>("select * from products where company_id = $1 order by name", [companyId]);
  const products = detailed.filter((product) => {
    const matches = matchesQuery(q, product.name, product.sku);
    if (!matches) return false;
    if (stock === "low") return isLowStock(product);
    return true;
  });

  return (
    <>
      <PageHeader
        title="Products"
        description="Track catalog items, prices, stock levels, and low-stock alerts."
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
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
              <input
                className={inputClass}
                name="unit_price"
                type="number"
                min="0"
                step="0.01"
                required
              />
            </Field>
            <Field label="Stock">
              <input
                className={inputClass}
                name="stock_qty"
                type="number"
                min="0"
                step="1"
                defaultValue={0}
                required
              />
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
        <Panel>
          <h2 className="mb-3 font-medium">Inventory</h2>
          <SearchForm
            placeholder="Name or SKU"
            defaultValue={q}
            extra={
              <label className="text-sm">
                <span className="mb-1 block text-[var(--muted)]">Stock</span>
                <select
                  className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                  name="stock"
                  defaultValue={stock}
                >
                  <option value="all">All</option>
                  <option value="low">Low stock</option>
                </select>
              </label>
            }
          />
          {products.length === 0 ? (
            <EmptyState
              title="No matching products"
              body="Add a product, or clear the search and stock filter."
            />
          ) : (
            <div className="space-y-5">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-xl border border-[var(--line)] p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {product.name}{" "}
                      <span className="text-sm text-[var(--muted)]">
                        {product.sku}
                      </span>
                    </p>
                    <p className="text-sm">
                      {money(product.unit_price)} · {product.stock_qty} in stock
                      {isLowStock(product) ? (
                        <span className="ml-2 rounded-full bg-[var(--warn-bg)] px-2 py-0.5 text-xs text-[var(--warn)]">
                          Low stock
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <ActionForm action={updateProductAction} submitLabel="Update product">
                    <input type="hidden" name="id" value={product.id} />
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Name">
                        <input
                          className={inputClass}
                          name="name"
                          defaultValue={product.name}
                          required
                        />
                      </Field>
                      <Field label="SKU">
                        <input
                          className={inputClass}
                          name="sku"
                          defaultValue={product.sku}
                          required
                        />
                      </Field>
                      <Field label="Unit price">
                        <input
                          className={inputClass}
                          name="unit_price"
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue={Number(product.unit_price)}
                          required
                        />
                      </Field>
                      <Field label="Stock">
                        <input
                          className={inputClass}
                          name="stock_qty"
                          type="number"
                          min="0"
                          step="1"
                          defaultValue={product.stock_qty}
                          required
                        />
                      </Field>
                      <Field label="Low-stock threshold">
                        <input
                          className={inputClass}
                          name="low_stock_threshold"
                          type="number"
                          min="0"
                          step="1"
                          defaultValue={product.low_stock_threshold}
                          required
                        />
                      </Field>
                    </div>
                  </ActionForm>
                  <div className="mt-3">
                    <ActionForm action={saveProductDetailsAction} submitLabel="Save details">
                      <input type="hidden" name="id" value={product.id} />
                      <div className="grid gap-3 md:grid-cols-2">
                        <Field label="Barcode"><input className={inputClass} name="barcode" defaultValue={product.barcode ?? ""} /></Field>
                        <Field label="Category"><input className={inputClass} name="category" defaultValue={product.category ?? ""} /></Field>
                        <Field label="Brand"><input className={inputClass} name="brand" defaultValue={product.brand ?? ""} /></Field>
                        <Field label="Cost"><input className={inputClass} name="cost" type="number" step="0.01" defaultValue={Number(product.cost ?? 0)} /></Field>
                        <Field label="Unit"><input className={inputClass} name="unit" defaultValue={product.unit ?? "each"} /></Field>
                        <Field label="Kind">
                          <select className={inputClass} name="item_kind" defaultValue={product.item_kind ?? "product"}>
                            <option value="product">Product</option>
                            <option value="ingredient">Ingredient</option>
                            <option value="material">Material</option>
                            <option value="supply">Supply</option>
                            <option value="finished">Finished good</option>
                            <option value="service">Service</option>
                          </select>
                        </Field>
                        <Field label="Variation"><input className={inputClass} name="variation" defaultValue={product.variation ?? ""} /></Field>
                        <Field label="Lot"><input className={inputClass} name="lot_number" defaultValue={product.lot_number ?? ""} /></Field>
                        <Field label="Expires"><input className={inputClass} name="expires_on" type="date" defaultValue={product.expires_on ? String(product.expires_on).slice(0, 10) : ""} /></Field>
                        <Field label="Image URL"><input className={inputClass} name="image_url" defaultValue={product.image_url ?? ""} /></Field>
                        <Field label="Description"><input className={inputClass} name="description" defaultValue={product.description ?? ""} /></Field>
                      </div>
                    </ActionForm>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <ActionForm
                      action={restockProductAction}
                      submitLabel="Restock"
                    >
                      <input type="hidden" name="id" value={product.id} />
                      <Field label="Add stock">
                        <input
                          className={inputClass}
                          name="quantity"
                          type="number"
                          min="1"
                          step="1"
                          defaultValue={10}
                          required
                        />
                      </Field>
                    </ActionForm>
                    <ActionForm action={adjustStockAction} submitLabel="Adjust stock">
                      <input type="hidden" name="id" value={product.id} />
                      <Field label="Quantity change, use negative for damage or waste">
                        <input className={inputClass} name="quantity" type="number" defaultValue={-1} />
                      </Field>
                      <Field label="Reason"><input className={inputClass} name="reason" defaultValue="adjustment" /></Field>
                    </ActionForm>
                    <ActionForm
                      action={deleteProductAction}
                      submitLabel="Delete product"
                    >
                      <input type="hidden" name="id" value={product.id} />
                      <p className="text-sm text-[var(--muted)]">
                        Products already used on a sale stay in the catalog.
                      </p>
                    </ActionForm>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
