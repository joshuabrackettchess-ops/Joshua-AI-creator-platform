import { ActionForm } from "@/components/action-form";
import {
  Banner,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
import { createProductAction, updateProductAction } from "@/lib/actions";
import { isLowStock, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listProducts } from "@/lib/store";

export default async function ProductsPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before adding products.</Banner>
    );
  }
  const products = await listProducts(companyId);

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
          {products.length === 0 ? (
            <EmptyState
              title="No products yet"
              body="Add a product to start tracking stock."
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
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
