import Link from "next/link";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { getReports } from "@/lib/store";

export default async function ReportsPage() {
  const { company, companyId } = await loadCompanyContext();
  if (!companyId || !company) {
    return <Banner tone="info">Create a company before viewing reports.</Banner>;
  }
  const reports = await getReports(companyId);

  return (
    <>
      <PageHeader
        title="Reports"
        description={`Sales, collections, and stock movement for ${company.name}.`}
        action={
          <a className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm" href="/api/reports.csv">
            Export CSV
          </a>
        }
      />
      <div className="grid gap-4 md:grid-cols-4">
        <Panel>
          <p className="text-sm text-[var(--muted)]">Sales</p>
          <p className="mt-2 text-xl font-semibold">{reports.salesCount}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-[var(--muted)]">Sales total</p>
          <p className="mt-2 text-xl font-semibold">{money(reports.salesTotal)}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-[var(--muted)]">Collected</p>
          <p className="mt-2 text-xl font-semibold">{money(reports.paidTotal)}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-[var(--muted)]">Outstanding</p>
          <p className="mt-2 text-xl font-semibold">{money(reports.unpaidTotal)}</p>
        </Panel>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-medium">Top products</h2>
          {reports.topProducts.length === 0 ? (
            <EmptyState
              title="No sales yet"
              body="Product totals appear after the first sale."
            />
          ) : (
            <ul className="space-y-2 text-sm">
              {reports.topProducts.map((product) => (
                <li
                  key={`${product.sku}-${product.name}`}
                  className="flex justify-between gap-3"
                >
                  <span>
                    {product.name}{" "}
                    <span className="text-[var(--muted)]">{product.sku}</span>
                  </span>
                  <span>
                    {product.quantity} sold · {money(product.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Overdue invoices</h2>
          {reports.overdue.length === 0 ? (
            <EmptyState
              title="Nothing overdue"
              body="Unpaid invoices stay here after their 14-day due date."
            />
          ) : (
            <ul className="space-y-2 text-sm">
              {reports.overdue.map((invoice) => (
                <li key={invoice.id} className="flex justify-between gap-3">
                  <Link href={`/invoices/${invoice.id}`} className="underline">
                    {invoice.invoice_number}
                  </Link>
                  <span>
                    {invoice.customer_name ?? "Walk-in"} · {money(invoice.amount)} ·
                    due {when(invoice.due_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
