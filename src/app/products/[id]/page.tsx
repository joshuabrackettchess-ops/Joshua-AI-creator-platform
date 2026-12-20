import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Banner, Field, PageHeader, Panel, StatusBadge, inputClass } from "@/components/ui";
import { deleteProductAction, restockProductAction, updateProductAction } from "@/lib/actions";
import { sql } from "@/lib/db";
import { isLowStock, money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { adjustStockAction, saveProductDetailsAction } from "@/lib/platform-actions";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing products.</Banner>;
  }
  const productId = Number((await params).id);
  if (!Number.isInteger(productId)) notFound();
  const products = await sql<{
    id: number;
    name: string;
    sku: string;
    unit_price: string | number;
    stock_qty: number;
    low_stock_threshold: number;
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
    location_id: number | null;
  }>("select * from products where company_id = $1 and id = $2", [companyId, productId]);
  const product = products[0];
  if (!product) notFound();

  const [location, sales, purchases, movements] = await Promise.all([
    product.location_id
      ? sql<{ name: string }>("select name from locations where id = $1", [product.location_id])
      : Promise.resolve([]),
    sql<{ order_id: number; quantity: number; unit_price: string; created_at: string }>(
      `select i.order_id, i.quantity, i.unit_price::text, o.created_at
       from order_items i join orders o on o.id = i.order_id
       where o.company_id = $1 and i.product_id = $2
       order by o.id desc limit 8`,
      [companyId, productId],
    ),
    sql<{ purchase_order_id: number; quantity: number; unit_cost: string }>(
      `select purchase_order_id, quantity, unit_cost::text
       from purchase_order_items where product_id = $1
       order by id desc limit 8`,
      [productId],
    ),
    sql<{ quantity: number; reason: string; created_at: string }>(
      `select quantity, reason, created_at from stock_movements
       where company_id = $1 and product_id = $2
       order by id desc limit 8`,
      [companyId, productId],
    ),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title={product.name}
        description={`${product.sku} · ${product.unit} · ${location[0]?.name ?? "Unassigned location"}`}
        action={
          <Link href="/products" className="btn btn-secondary">
            Back to products
          </Link>
        }
      />
      <div className="grid items-start gap-4 xl:grid-cols-[280px_1fr]">
        <Panel>
          <div className="grid aspect-square place-items-center overflow-hidden rounded-[10px] bg-[var(--panel-2)]">
            {product.image_url ? (
              <>
                {/* Arbitrary merchant image URLs are stored as-is. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              </>
            ) : (
              <span className="text-sm text-[var(--muted)]">No image</span>
            )}
          </div>
          <div className="mt-4 space-y-2 text-sm">
            <p className="flex justify-between"><span className="text-[var(--muted)]">Price</span><span>{money(product.unit_price)}</span></p>
            <p className="flex justify-between"><span className="text-[var(--muted)]">Cost</span><span>{money(product.cost)}</span></p>
            <p className="flex justify-between"><span className="text-[var(--muted)]">Stock</span><span>{product.stock_qty}</span></p>
            <p className="flex justify-between"><span className="text-[var(--muted)]">Barcode</span><span>{product.barcode ?? "—"}</span></p>
            {isLowStock(product) ? <StatusBadge value="Low stock" /> : <StatusBadge value="In stock" />}
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-medium">Product information</h2>
            <ActionForm action={updateProductAction} submitLabel="Update product">
              <input type="hidden" name="id" value={product.id} />
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Name"><input className={inputClass} name="name" defaultValue={product.name} required /></Field>
                <Field label="SKU"><input className={inputClass} name="sku" defaultValue={product.sku} required /></Field>
                <Field label="Unit price"><input className={inputClass} name="unit_price" type="number" min="0" step="0.01" defaultValue={Number(product.unit_price)} required /></Field>
                <Field label="Stock"><input className={inputClass} name="stock_qty" type="number" min="0" defaultValue={product.stock_qty} required /></Field>
                <Field label="Low-stock threshold"><input className={inputClass} name="low_stock_threshold" type="number" min="0" defaultValue={product.low_stock_threshold} required /></Field>
              </div>
            </ActionForm>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Details and variations</h2>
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
          </Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel>
              <ActionForm action={restockProductAction} submitLabel="Restock">
                <input type="hidden" name="id" value={product.id} />
                <Field label="Add stock">
                  <input className={inputClass} name="quantity" type="number" min="1" defaultValue={10} required />
                </Field>
              </ActionForm>
            </Panel>
            <Panel>
              <ActionForm action={adjustStockAction} submitLabel="Adjust stock">
                <input type="hidden" name="id" value={product.id} />
                <Field label="Quantity change"><input className={inputClass} name="quantity" type="number" defaultValue={-1} /></Field>
                <Field label="Reason"><input className={inputClass} name="reason" defaultValue="adjustment" /></Field>
              </ActionForm>
            </Panel>
          </div>
          <Panel>
            <h2 className="mb-3 font-medium">Sales history</h2>
            {sales.length === 0 ? <p className="text-sm text-[var(--muted)]">No sales yet.</p> : (
              <ul className="space-y-2 text-sm">
                {sales.map((sale) => (
                  <li key={`${sale.order_id}-${sale.created_at}`} className="flex justify-between">
                    <Link href={`/sales/${sale.order_id}`} className="text-[var(--accent)]">Sale #{sale.order_id}</Link>
                    <span>{sale.quantity} · {money(sale.unit_price)} · {when(sale.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Purchase history</h2>
            {purchases.length === 0 ? <p className="text-sm text-[var(--muted)]">No purchase orders yet.</p> : (
              <ul className="space-y-2 text-sm">
                {purchases.map((row) => (
                  <li key={`${row.purchase_order_id}-${row.quantity}`} className="flex justify-between">
                    <span>PO #{row.purchase_order_id}</span>
                    <span>{row.quantity} · {money(row.unit_cost)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Stock movements</h2>
            {movements.length === 0 ? <p className="text-sm text-[var(--muted)]">No movements recorded.</p> : (
              <ul className="space-y-2 text-sm">
                {movements.map((row, index) => (
                  <li key={index} className="flex justify-between">
                    <span>{row.reason}</span>
                    <span>{row.quantity} · {when(row.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <ActionForm action={deleteProductAction} submitLabel="Delete product">
              <input type="hidden" name="id" value={product.id} />
              <p className="text-sm text-[var(--muted)]">Products already used on a sale stay in the catalog.</p>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
