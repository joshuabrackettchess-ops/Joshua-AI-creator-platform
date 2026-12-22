import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { completeWorkOrderAction, createWorkOrderAction } from "@/lib/platform-actions";
import { listCustomers, listProducts } from "@/lib/store";

export async function WorkOrders({
  kind,
  title,
  description,
}: {
  kind: string;
  title: string;
  description: string;
}) {
  const companyId = await requireCompanyId();
  const [orders, products, customers] = await Promise.all([
    sql<{ id: number; title: string; status: string; assignee: string | null }>(
      "select id, title, status, assignee from work_orders where company_id = $1 and kind = $2 order by id desc",
      [companyId, kind],
    ),
    listProducts(companyId),
    listCustomers(companyId),
  ]);

  return (
    <>
      <PageHeader eyebrow="Operations" title={title} description={description} />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel>
          <ActionForm action={createWorkOrderAction} submitLabel="Create work order">
            <input type="hidden" name="kind" value={kind} />
            <Field label="Title"><input className={inputClass} name="title" required /></Field>
            <Field label="Customer">
              <select className={inputClass} name="customer_id" defaultValue="">
                <option value="">None</option>
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
            </Field>
            <Field label="Assignee"><input className={inputClass} name="assignee" /></Field>
            <Field label="Material">
              <select className={inputClass} name="product_id" defaultValue="">
                <option value="">None</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </Field>
            <Field label="Material quantity"><input className={inputClass} name="quantity" type="number" min="0" defaultValue={0} /></Field>
            <Field label="Notes"><input className={inputClass} name="notes" /></Field>
          </ActionForm>
        </Panel>
        <Panel>
          <ul className="divide-y divide-[var(--line)]">
            {orders.length === 0 ? (
              <li className="py-8">
                <p className="font-serif text-2xl">No work on the floor</p>
                <p className="mt-2 text-sm text-[var(--muted)]">Create the first order on the left. Completing it uses the material you assign.</p>
              </li>
            ) : null}
            {orders.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 py-4">
                <span>
                  <span className="font-serif text-2xl">{order.title}</span>
                  <span className="mt-1 block text-sm capitalize text-[var(--muted)]">
                    {order.status} · {order.assignee ?? "Unassigned"}
                  </span>
                </span>
                {order.status !== "completed" ? (
                  <form action={completeWorkOrderAction}>
                    <input type="hidden" name="id" value={order.id} />
                    <button className="btn btn-secondary">Complete</button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
