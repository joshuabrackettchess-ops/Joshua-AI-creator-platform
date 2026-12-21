import { ActionForm } from "@/components/action-form";
import { CatalogPick } from "@/components/catalog-pick";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { checkoutAction } from "@/lib/platform-actions";
import { requireCompanyId } from "@/lib/actions";
import { money } from "@/lib/format";
import { getBusiness } from "@/lib/platform";
import { listCustomers, listProducts } from "@/lib/store";

export default async function PosPage() {
  const companyId = await requireCompanyId();
  const [products, customers, business] = await Promise.all([
    listProducts(companyId),
    listCustomers(companyId),
    getBusiness(companyId),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Point of sale"
        description={`Scan or search a barcode or SKU, take payment, and record the sale. Tax: ${business?.tax_name ?? "Tax"} ${Number(business?.tax_rate ?? 0).toFixed(1)}%.`}
      />
      <div className="grid items-start gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel>
          <h2 className="mb-4 font-medium">Checkout</h2>
          <ActionForm action={checkoutAction} submitLabel="Record sale">
            <Field label="Barcode or SKU" hint="USB and Bluetooth scanners type into this field.">
              <input
                className={inputClass}
                name="scan"
                placeholder="Scan or type a barcode or SKU"
                autoFocus
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Customer">
                <select className={inputClass} name="customer_id" defaultValue="">
                  <option value="">Walk-in</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Channel">
                <select className={inputClass} name="channel" defaultValue="in_store">
                  <option value="in_store">In store</option>
                  <option value="phone">Phone</option>
                  <option value="online">Online</option>
                  <option value="wholesale">Wholesale</option>
                </select>
              </Field>
            </div>
            {[0, 1, 2].map((index) => (
              <div key={index} className="grid gap-3 md:grid-cols-[1fr_120px]">
                <Field label={`Item ${index + 1}`}>
                  <select className={inputClass} name="product_id" defaultValue="">
                    <option value="">Select product or service</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · {product.sku}
                        {product.barcode ? ` · ${product.barcode}` : ""} ·{" "}
                        {product.stock_qty} in stock · {money(product.unit_price)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Qty">
                  <input
                    className={inputClass}
                    name="quantity"
                    type="number"
                    min="0"
                    defaultValue={index === 0 ? 1 : 0}
                  />
                </Field>
              </div>
            ))}
            <Field label="Discount amount">
              <input className={inputClass} name="discount" type="number" min="0" step="0.01" defaultValue={0} />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Payment method">
                <select className={inputClass} name="method" defaultValue="cash">
                  <option value="cash">Cash</option>
                  <option value="credit_card">Credit card</option>
                  <option value="debit_card">Debit card</option>
                  <option value="gift_card">Gift card</option>
                  <option value="store_credit">Store credit</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label="Payment amount">
                <input className={inputClass} name="payment_amount" type="number" min="0" step="0.01" required />
              </Field>
              <Field label="Second method">
                <select className={inputClass} name="method_2" defaultValue="credit_card">
                  <option value="credit_card">Credit card</option>
                  <option value="cash">Cash</option>
                  <option value="debit_card">Debit card</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label="Second amount">
                <input className={inputClass} name="payment_amount_2" type="number" min="0" step="0.01" defaultValue={0} />
              </Field>
            </div>
            <Field label="Complete now and update inventory">
              <select className={inputClass} name="complete_now" defaultValue="yes">
                <option value="yes">Yes, complete sale</option>
                <option value="no">No, keep order pending</option>
              </select>
            </Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Catalog</h2>
          <CatalogPick products={products} />
        </Panel>
      </div>
    </>
  );
}
