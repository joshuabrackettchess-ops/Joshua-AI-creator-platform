import { ActionForm } from "@/components/action-form";
import { DataTable } from "@/components/data-table";
import { EmptyState, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { money } from "@/lib/format";
import {
  createPurchaseOrderAction,
  createSupplierAction,
  receivePurchaseOrderAction,
} from "@/lib/platform-actions";
import { listProducts } from "@/lib/store";

export default async function PurchasingPage() {
  const companyId = await requireCompanyId();
  const [suppliers, orders, products] = await Promise.all([
    sql<{ id: number; name: string; contact_name: string | null; balance: string }>(
      "select id, name, contact_name, balance from suppliers where company_id = $1 order by name",
      [companyId],
    ),
    sql<{ id: number; status: string; total: string; supplier_name: string }>(
      `select p.id, p.status, p.total, s.name as supplier_name
       from purchase_orders p
       join suppliers s on s.id = p.supplier_id
       where p.company_id = $1
       order by p.id desc`,
      [companyId],
    ),
    listProducts(companyId),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Supply chain"
        title="Purchasing"
        description="Keep suppliers, create purchase orders, and receive them into inventory."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-medium">Add supplier</h2>
          <ActionForm action={createSupplierAction} submitLabel="Add supplier">
            <Field label="Name"><input className={inputClass} name="name" required /></Field>
            <Field label="Contact"><input className={inputClass} name="contact_name" /></Field>
            <Field label="Email"><input className={inputClass} name="email" /></Field>
            <Field label="Phone"><input className={inputClass} name="phone" /></Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Create purchase order</h2>
          {suppliers.length === 0 || products.length === 0 ? (
            <EmptyState title="Need a supplier and a product" body="Add both before creating a purchase order." />
          ) : (
            <ActionForm action={createPurchaseOrderAction} submitLabel="Create purchase order">
              <Field label="Supplier">
                <select className={inputClass} name="supplier_id">
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Product">
                <select className={inputClass} name="product_id">
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity"><input className={inputClass} name="quantity" type="number" min="1" defaultValue={1} /></Field>
              <Field label="Unit cost"><input className={inputClass} name="unit_cost" type="number" min="0" step="0.01" defaultValue={0} /></Field>
              <Field label="Expected date"><input className={inputClass} name="expected_on" type="date" /></Field>
            </ActionForm>
          )}
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-medium">Suppliers</h2>
          <DataTable
            exportName="purchasing-suppliers"
            emptyTitle="No suppliers"
            emptyBody="Add a supplier to start purchasing."
            columns={[
              { key: "name", label: "Supplier" },
              { key: "contact", label: "Contact" },
              { key: "balance", label: "Balance", align: "right" },
            ]}
            rows={suppliers.map((supplier) => ({
              id: String(supplier.id),
              search: `${supplier.name} ${supplier.contact_name ?? ""}`,
              cells: {
                name: supplier.name,
                contact: supplier.contact_name ?? "—",
                balance: money(supplier.balance),
              },
            }))}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Purchase orders</h2>
          {orders.length === 0 ? (
            <EmptyState title="No purchase orders" body="Create one to receive inventory." />
          ) : (
            <ul className="space-y-3 text-sm">
              {orders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--line)] px-3 py-3">
                  <span>PO #{order.id} · {order.supplier_name} · {order.status} · {money(order.total)}</span>
                  {order.status !== "received" ? (
                    <form action={receivePurchaseOrderAction}>
                      <input type="hidden" name="id" value={order.id} />
                      <button className="btn btn-secondary" type="submit">Receive</button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
