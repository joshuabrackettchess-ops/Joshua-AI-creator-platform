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
        eyebrow="Finance"
        title="Reports"
        description={`Sales, collections, and stock movement for ${company.name}.`}
        action={
          <a className="btn btn-secondary" href="/api/reports.csv">
            Export CSV
          </a>
        }
      />
      <section className="home-hero">
        <div>
          <p className="home-kicker">Sales total</p>
          <p className="home-figure">{money(reports.salesTotal)}</p>
          <p className="mt-3 text-sm text-[var(--muted)]">{reports.salesCount} completed and delivered sales</p>
        </div>
        <div className="grid gap-4">
          <div>
            <p className="text-sm text-[var(--muted)]">Collected</p>
            <p className="mt-1 font-serif text-3xl">{money(reports.paidTotal)}</p>
          </div>
          <div>
            <p className="text-sm text-[var(--muted)]">Outstanding</p>
            <p className="mt-1 font-serif text-3xl">{money(reports.unpaidTotal)}</p>
          </div>
        </div>
      </section>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Top products</h2>
          {reports.topProducts.length === 0 ? (
            <EmptyState
              title="No sales yet"
              body="Product totals appear after the first sale."
            />
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {reports.topProducts.map((product) => (
                <li
                  key={`${product.sku}-${product.name}`}
                  className="flex items-baseline justify-between gap-3 py-3"
                >
                  <span>
                    <span className="font-serif text-xl">{product.name}</span>
                    <span className="mt-1 block text-sm text-[var(--muted)]">{product.sku}</span>
                  </span>
                  <span className="text-sm">
                    {product.quantity} sold · {money(product.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Overdue invoices</h2>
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
