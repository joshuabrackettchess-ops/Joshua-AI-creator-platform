import { DataTable } from "@/components/data-table";
import { Banner, PageHeader, Panel } from "@/components/ui";
import { day, isOverdue, money } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listInvoices } from "@/lib/store";

export default async function InvoicesPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing invoices.</Banner>;
  }
  const invoices = await listInvoices(companyId);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Invoices"
        description="Every sale creates an invoice due in 14 days. Open an invoice to mark it paid or unpaid."
      />
      <Panel>
        <DataTable
          defaultSortDir="desc"
          exportName="invoices"
          emptyTitle="No matching invoices"
          emptyBody="Record a sale, or clear the search and status filter."
          filters={[
            { value: "unpaid", label: "Unpaid" },
            { value: "paid", label: "Paid" },
            { value: "overdue", label: "Overdue" },
          ]}
          columns={[
            { key: "customer", label: "Customer" },
            { key: "invoice", label: "Invoice" },
            { key: "due", label: "Due" },
            { key: "status", label: "Status" },
            { key: "amount", label: "Amount", align: "right" },
          ]}
          rows={invoices.map((invoice) => {
            const status = isOverdue(invoice) ? "overdue" : invoice.status;
            return {
              id: String(invoice.id),
              href: `/invoices/${invoice.id}`,
              search: `${invoice.invoice_number} ${invoice.customer_name ?? "Walk-in"} ${status}`,
              status,
              sort: {
                customer: invoice.customer_name ?? "Walk-in",
                invoice: String(invoice.id).padStart(8, "0"),
                due: invoice.due_at ?? "",
                amount: String(invoice.amount),
              },
              cells: {
                customer: invoice.customer_name ?? "Walk-in",
                invoice: invoice.invoice_number,
                amount: money(invoice.amount),
                due: day(invoice.due_at),
                status,
              },
            };
          })}
        />
      </Panel>
    </>
  );
}
