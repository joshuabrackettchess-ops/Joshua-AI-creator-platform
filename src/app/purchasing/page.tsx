import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EmptyState, Field, PageHeader, Panel, StatusBadge, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { money } from "@/lib/format";
import { createPurchaseOrderAction, receivePurchaseOrderAction } from "@/lib/platform-actions";

export default async function PurchasingPage() {
  const companyId = await requireCompanyId();
  const [suppliers, orders, products] = await Promise.all([
    sql<{ id: number; name: string }>(
      "select id, name from suppliers where company_id = $1 order by name",
      [companyId],
    ),
    sql<{
      id: number;
      status: string;
      total: string;
      supplier_name: string;
      expected_on: string | null;
      lines: string | null;
    }>(
      `select p.id, p.status, p.total, p.expected_on, s.name as supplier_name,
              string_agg(i.quantity::text || ' × ' || pr.name, ', ') as lines
       from purchase_orders p
       join suppliers s on s.id = p.supplier_id
       left join purchase_order_items i on i.purchase_order_id = p.id
       left join products pr on pr.id = i.product_id
       where p.company_id = $1
       group by p.id, s.name
       order by p.id desc`,
      [companyId],
    ),
    sql<{ id: number; name: string; cost: string | number }>(
      "select id, name, cost from products where company_id = $1 order by name",
      [companyId],
    ),
  ]);
  const open = orders.filter((order) => order.status !== "received").length;

  return (
    <>
      <PageHeader
        eyebrow="Buying"
        title="Purchase orders"
        description="Order stock, then receive it into inventory."
        action={
          <Link href="/suppliers" className="btn btn-secondary">
            Suppliers
          </Link>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-[13px] text-[var(--muted)]">Open orders</p>
          <p className="mt-2 text-2xl font-semibold tabular">{open}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-[var(--muted)]">All purchase orders</p>
          <p className="mt-2 text-2xl font-semibold tabular">{orders.length}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-[var(--muted)]">On order</p>
          <p className="mt-2 text-2xl font-semibold tabular">
            {money(orders.filter((order) => order.status !== "received").reduce((sum, order) => sum + Number(order.total), 0))}
          </p>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Orders</h2>
          {orders.length === 0 ? (
            <EmptyState title="No purchase orders" body="Create a purchase order to restock the floor." />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Supplier</th>
                    <th>Items</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="font-medium">PO-{String(order.id).padStart(4, "0")}</td>
                      <td>{order.supplier_name}</td>
                      <td>{order.lines ?? "—"}</td>
                      <td>
                        <StatusBadge value={order.status} />
                      </td>
                      <td className="tabular">{money(order.total)}</td>
                      <td>
                        {order.status !== "received" ? (
                          <form action={receivePurchaseOrderAction}>
                            <input type="hidden" name="id" value={order.id} />
                            <button className="btn btn-secondary" type="submit">
                              Receive
                            </button>
                          </form>
                        ) : (
                          "Received"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Create purchase order</h2>
          {suppliers.length === 0 || products.length === 0 ? (
            <EmptyState title="Need a supplier and a product" body="Add both before creating a purchase order." />
          ) : (
            <ActionForm action={createPurchaseOrderAction} submitLabel="Create purchase order">
              <Field label="Supplier">
                <select className={inputClass} name="supplier_id">
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Product">
                <select className={inputClass} name="product_id" defaultValue={products[0]?.id}>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity">
                <input className={inputClass} name="quantity" type="number" min="1" defaultValue={1} />
              </Field>
              <Field label="Unit cost">
                <input
                  className={inputClass}
                  name="unit_cost"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={Number(products[0]?.cost ?? 0)}
                />
              </Field>
              <Field label="Expected date">
                <input className={inputClass} name="expected_on" type="date" />
              </Field>
            </ActionForm>
          )}
        </Panel>
      </div>
    </>
  );
}
