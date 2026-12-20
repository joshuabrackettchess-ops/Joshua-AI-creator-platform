import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { setInvoiceStatusAction } from "@/lib/actions";
import { isOverdue, matchesQuery, money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listInvoices } from "@/lib/store";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before viewing invoices.</Banner>
    );
  }
  const { q = "", status = "all" } = await searchParams;
  const invoices = (await listInvoices(companyId)).filter((invoice) => {
    if (!matchesQuery(q, invoice.invoice_number, invoice.customer_name)) {
      return false;
    }
    if (status === "paid" || status === "unpaid") {
      return invoice.status === status;
    }
    if (status === "overdue") return isOverdue(invoice);
    return true;
  });

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Every sale creates an invoice due in 14 days. Mark invoices paid or unpaid as money comes in."
      />
      <Panel>
        <SearchForm
          placeholder="Invoice number or customer"
          defaultValue={q}
          extra={
            <label className="text-sm">
              <span className="mb-1 block text-[var(--muted)]">Status</span>
              <select
                className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                name="status"
                defaultValue={status}
              >
                <option value="all">All</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </select>
            </label>
          }
        />
        {invoices.length === 0 ? (
          <EmptyState
            title="No matching invoices"
            body="Record a sale, or clear the search and status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[var(--muted)]">
                <tr>
                  <th className="pb-2 font-medium">Invoice</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 font-medium">Due</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-t border-[var(--line)]">
                    <td className="py-2">
                      <Link href={`/invoices/${invoice.id}`} className="underline">
                        {invoice.invoice_number}
                      </Link>
                    </td>
                    <td className="py-2">{invoice.customer_name ?? "Walk-in"}</td>
                    <td className="py-2">{money(invoice.amount)}</td>
                    <td className="py-2">{when(invoice.due_at)}</td>
                    <td className="py-2 capitalize">
                      {invoice.status}
                      {isOverdue(invoice) ? (
                        <span className="ml-2 rounded-full bg-[var(--warn-bg)] px-2 py-0.5 text-xs text-[var(--warn)]">
                          Overdue
                        </span>
                      ) : null}
                    </td>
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
