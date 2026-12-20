import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { setInvoiceStatusAction } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listInvoices } from "@/lib/store";

export default async function InvoicesPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before viewing invoices.</Banner>
    );
  }
  const invoices = await listInvoices(companyId);

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Every sale creates an invoice. Mark invoices paid or unpaid as money comes in."
      />
      <Panel>
        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices yet"
            body="Record a sale to generate the first invoice."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[var(--muted)]">
                <tr>
                  <th className="pb-2 font-medium">Invoice</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 font-medium">Issued</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-t border-[var(--line)]">
                    <td className="py-2">{invoice.invoice_number}</td>
                    <td className="py-2">{invoice.customer_name ?? "Walk-in"}</td>
                    <td className="py-2">{money(invoice.amount)}</td>
                    <td className="py-2">{when(invoice.issued_at)}</td>
                    <td className="py-2 capitalize">{invoice.status}</td>
                    <td className="py-2">
                      <form action={setInvoiceStatusAction}>
                        <input type="hidden" name="id" value={invoice.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={invoice.status === "paid" ? "unpaid" : "paid"}
                        />
                        <button className="rounded-lg border border-[var(--line)] px-2 py-1">
                          Mark {invoice.status === "paid" ? "unpaid" : "paid"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
