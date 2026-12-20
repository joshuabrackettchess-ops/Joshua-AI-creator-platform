import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import {
  Banner,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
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
  const customerInvoices = invoices.filter(
    (invoice) => invoice.customer_id === customerId,
  );

  return (
    <>
      <PageHeader
        title={customer.name}
        description="Update this customer and review their sales and invoices."
        action={
          <Link href="/customers" className="text-sm underline">
            Back to customers
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel>
          <h2 className="mb-3 font-medium">Record</h2>
          <ActionForm action={updateCustomerAction} submitLabel="Update customer">
            <input type="hidden" name="id" value={customer.id} />
            <Field label="Name">
              <input
                className={inputClass}
                name="name"
                defaultValue={customer.name}
                required
              />
            </Field>
            <Field label="Email">
              <input
                className={inputClass}
                name="email"
                type="email"
                defaultValue={customer.email ?? ""}
              />
            </Field>
            <Field label="Phone">
              <input
                className={inputClass}
                name="phone"
                defaultValue={customer.phone ?? ""}
              />
            </Field>
            <Field label="Notes">
              <textarea
                className={inputClass}
                name="notes"
                rows={3}
                defaultValue={customer.notes ?? ""}
              />
            </Field>
          </ActionForm>
          <div className="mt-4">
            <ActionForm action={deleteCustomerAction} submitLabel="Delete customer">
              <input type="hidden" name="id" value={customer.id} />
              <p className="text-sm text-[var(--muted)]">
                Past sales stay on the books as walk-in records.
              </p>
            </ActionForm>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-medium">Sales</h2>
            {orders.length === 0 ? (
              <EmptyState
                title="No sales yet"
                body="This customer has not been attached to a sale."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {orders.map((order) => (
                  <li key={order.id} className="flex justify-between gap-3">
                    <Link href={`/sales/${order.id}`} className="underline">
                      Sale #{order.id}
                    </Link>
                    <span>
                      {money(order.total)} · {when(order.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Invoices</h2>
            {customerInvoices.length === 0 ? (
              <EmptyState
                title="No invoices yet"
                body="Invoices appear here after a sale is recorded."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {customerInvoices.map((invoice) => (
                  <li key={invoice.id} className="flex justify-between gap-3">
                    <Link href={`/invoices/${invoice.id}`} className="underline">
                      {invoice.invoice_number}
                    </Link>
                    <span className="capitalize">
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
