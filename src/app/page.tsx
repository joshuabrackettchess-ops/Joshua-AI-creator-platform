import Link from "next/link";
import { loadCompanyContext } from "@/lib/page-data";
import { getDashboard } from "@/lib/store";
import { money, when } from "@/lib/format";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { financeSummary, inventoryValue, salesSeries } from "@/lib/platform";

export default async function DashboardPage() {
  try {
    const { company, companyId } = await loadCompanyContext();
    if (!companyId || !company) {
      return (
        <>
          <PageHeader
            title="Dashboard"
            description="Create a company to start tracking inventory, customers, sales, and invoices."
          />
          <EmptyState
            title="No company yet"
            body="Add your first store or company, then come back here."
          />
          <p className="mt-4">
            <Link className="text-[var(--accent)] underline" href="/companies">
              Create a company
            </Link>
          </p>
        </>
      );
    }

    const stats = await getDashboard(companyId);
    const [finance, stockValue, series] = await Promise.all([
      financeSummary(companyId),
      inventoryValue(companyId),
      salesSeries(companyId),
    ]);
    const maxSale = Math.max(1, ...series.map((row) => Number(row.total)));
    return (
      <>
        <PageHeader
          title={company.name}
          description="Sales, profit estimates, inventory, and alerts for this business."
          action={
            <Link
              href="/sales/new"
              className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)]"
            >
              Record a sale
            </Link>
          }
        />
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="Products" value={String(stats.productCount)} href="/products" />
          <Stat label="Customers" value={String(stats.customerCount)} href="/customers" />
          <Stat
            label="Sales today"
            value={`${stats.salesToday} · ${money(stats.salesTodayTotal)}`}
            href="/sales"
          />
          <Stat
            label="Unpaid invoices"
            value={`${stats.unpaidInvoiceCount} · ${money(stats.unpaidTotal)}`}
            href="/invoices?status=unpaid"
          />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <Stat label="Revenue" value={money(finance.revenue)} href="/finance" />
          <Stat label="Expenses" value={money(finance.expenses)} href="/finance" />
          <Stat label="Estimated net profit" value={money(finance.netProfit)} href="/finance" />
          <Stat label="Inventory value" value={money(stockValue)} href="/products" />
        </div>
        <Panel className="mt-4">
          <h2 className="mb-3 font-medium">Daily sales, last 14 days</h2>
          {series.length === 0 ? (
            <EmptyState title="No completed sales yet" body="Complete a sale to populate this chart." />
          ) : (
            <div className="flex h-40 items-end gap-2">
              {series.map((row) => (
                <div key={row.day} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-[var(--accent)]"
                    style={{ height: `${(Number(row.total) / maxSale) * 100}%` }}
                    title={`${row.day}: ${money(row.total)}`}
                  />
                  <span className="text-[10px] text-[var(--muted)]">{row.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
        {stats.overdueInvoiceCount > 0 ? (
          <p className="mt-4 text-sm text-[var(--warn)]">
            {stats.overdueInvoiceCount} unpaid invoice
            {stats.overdueInvoiceCount === 1 ? "" : "s"} past due.{" "}
            <Link href="/invoices?status=overdue" className="underline">
              Review overdue invoices
            </Link>
          </p>
        ) : null}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 font-medium">Low stock</h2>
            {stats.lowStock.length === 0 ? (
              <EmptyState
                title="Stock looks healthy"
                body="No products are at or below their low-stock threshold."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {stats.lowStock.map((product) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between rounded-lg bg-[var(--warn-bg)] px-3 py-2 text-[var(--warn)]"
                  >
                    <span>
                      {product.name}{" "}
                      <span className="text-xs">({product.sku})</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span>
                        {product.stock_qty} left · alert at {product.low_stock_threshold}
                      </span>
                      <Link href="/products?stock=low" className="underline">
                        Restock
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Recent sales</h2>
            {stats.recentOrders.length === 0 ? (
              <EmptyState
                title="No sales yet"
                body="Record a sale to decrement inventory and create an invoice."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {stats.recentOrders.map((order) => (
                  <li key={order.id} className="flex justify-between gap-3">
                    <Link href={`/sales/${order.id}`} className="underline">
                      Sale #{order.id}
                    </Link>
                    <span className="text-[var(--muted)]">
                      {order.customer_name ?? "Walk-in"} · {money(order.total)} ·{" "}
                      {when(order.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </>
    );
  } catch (error) {
    return (
      <Banner tone="error">
        {error instanceof Error ? error.message : "Could not load the dashboard."}
      </Banner>
    );
  }
}

function Stat({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href: string;
}) {
  return (
    <Link href={href}>
      <Panel>
        <p className="text-sm text-[var(--muted)]">{label}</p>
        <p className="mt-2 text-xl font-semibold">{value}</p>
      </Panel>
    </Link>
  );
}
