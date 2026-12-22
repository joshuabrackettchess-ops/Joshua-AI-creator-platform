import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Banner, EmptyState, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { deleteCustomerAction, updateCustomerAction } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { getCustomer, listCustomerOrders, listInvoices } from "@/lib/store";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing customers.</Banner>;
  }
  const { id } = await params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId)) notFound();
  const customer = await getCustomer(companyId, customerId);
  if (!customer) notFound();
  const [orders, invoices] = await Promise.all([
    listCustomerOrders(companyId, customerId),
    listInvoices(companyId),
  ]);
  const customerInvoices = invoices.filter((invoice) => invoice.customer_id === customerId);
  const spent = orders.reduce((sum, order) => sum + Number(order.total), 0);

  return (
    <>
      <PageHeader
        eyebrow="Customer"
        title={customer.name}
        description={[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details yet."}
        action={
          <Link href="/customers" className="btn btn-secondary">
            All customers
          </Link>
        }
      />
      <section className="home-ledger">
        <div>
          <p className="text-sm text-[var(--muted)]">Sales</p>
          <p className="mt-1 font-serif text-3xl">{orders.length}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Spent</p>
          <p className="mt-1 font-serif text-3xl">{money(spent)}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Open invoices</p>
          <p className="mt-1 font-serif text-3xl">
            {customerInvoices.filter((invoice) => invoice.status !== "paid").length}
          </p>
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Record</h2>
          <ActionForm action={updateCustomerAction} submitLabel="Update customer">
            <input type="hidden" name="id" value={customer.id} />
            <Field label="Name">
              <input className={inputClass} name="name" defaultValue={customer.name} required />
            </Field>
            <Field label="Email">
              <input className={inputClass} name="email" type="email" defaultValue={customer.email ?? ""} />
            </Field>
            <Field label="Phone">
              <input className={inputClass} name="phone" defaultValue={customer.phone ?? ""} />
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} name="notes" rows={3} defaultValue={customer.notes ?? ""} />
            </Field>
          </ActionForm>
          <div className="mt-4">
            <ActionForm action={deleteCustomerAction} submitLabel="Delete customer">
              <input type="hidden" name="id" value={customer.id} />
              <p className="text-sm text-[var(--muted)]">Past sales stay on the books as walk-in records.</p>
            </ActionForm>
          </div>
        </Panel>
        <div className="space-y-5">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Sales</h2>
            {orders.length === 0 ? (
              <EmptyState title="No sales yet" body="This customer has not been attached to a sale." />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {orders.map((order) => (
                  <li key={order.id} className="flex items-baseline justify-between gap-3 py-3">
                    <Link href={`/sales/${order.id}`} className="font-serif text-xl">
                      Sale #{order.id}
                    </Link>
                    <span className="text-sm text-[var(--muted)]">
                      {money(order.total)} · {when(order.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Invoices</h2>
            {customerInvoices.length === 0 ? (
              <EmptyState title="No invoices yet" body="Invoices appear here after a sale is recorded." />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {customerInvoices.map((invoice) => (
                  <li key={invoice.id} className="flex items-baseline justify-between gap-3 py-3">
                    <Link href={`/invoices/${invoice.id}`} className="font-serif text-xl">
                      {invoice.invoice_number}
                    </Link>
                    <span className="text-sm capitalize text-[var(--muted)]">
                      {money(invoice.amount)} · {invoice.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
