import Link from "next/link";
import { loadCompanyContext } from "@/lib/page-data";
import { getDashboard } from "@/lib/store";
import { label, money, when } from "@/lib/format";
import { Banner, EmptyState, Panel } from "@/components/ui";
import { dashboardMetrics, inventoryValue } from "@/lib/platform";
import { readLocationCookie } from "@/lib/location-cookie";
import { BarChart, TrendChart } from "@/components/charts";
import { RangeSelect } from "@/components/range-select";
import { sql } from "@/lib/db";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  try {
    const { company, companyId } = await loadCompanyContext();
    if (!companyId || !company) {
      return (
        <EmptyState
          title="No company yet"
          body="Add your first store or company, then come back here."
        />
      );
    }

    const { range = "14" } = await searchParams;
    const days = [7, 14, 30, 90, 365].includes(Number(range)) ? Number(range) : 14;
    const locationId = await readLocationCookie();
    const [stats, stockValue, metrics, floor] = await Promise.all([
      getDashboard(companyId),
      inventoryValue(companyId),
      dashboardMetrics(companyId, days, locationId),
      sql<{ name: string; role: string; clock_in: string }>(
        `select e.name, e.role, t.clock_in
         from time_entries t
         join employees e on e.id = t.employee_id
         where t.company_id = $1 and t.clock_out is null
         order by e.name`,
        [companyId],
      ),
    ]);

    return (
      <>
        <section className="home-hero">
          <div>
            <p className="home-kicker">The last {days} days</p>
            <h1>{company.name}</h1>
            <p className="mt-4 max-w-md text-[15px] leading-6 text-[var(--muted)]">
              Today is still open. The floor, the open work, and the money sit on this page.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <RangeSelect value={days} />
              <Link href="/pos" className="btn btn-primary">
                Open the register
              </Link>
            </div>
          </div>
          <div>
            <p className="home-kicker">Sales</p>
            <p className="home-figure">{money(metrics.revenue)}</p>
            <p className="mt-3 text-sm text-[var(--muted)]">
              {metrics.revenueDelta == null
                ? "No prior sales to compare"
                : `${metrics.revenueDelta > 0 ? "+" : ""}${metrics.revenueDelta.toFixed(0)}% vs ${money(metrics.previousRevenue)} previous ${days} days`}
            </p>
          </div>
        </section>

        <section className="home-ledger">
          <div>
            <p className="text-sm text-[var(--muted)]">Orders</p>
            <p className="mt-1 font-serif text-3xl">{metrics.orders}</p>
          </div>
          <div>
            <p className="text-sm text-[var(--muted)]">Average sale</p>
            <p className="mt-1 font-serif text-3xl">{metrics.orders ? money(metrics.averageSale) : "—"}</p>
          </div>
          <div>
            <p className="text-sm text-[var(--muted)]">After expenses</p>
            <p className="mt-1 font-serif text-3xl">{money(metrics.periodProfit)}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{money(metrics.expenses)} spent</p>
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-[1.45fr_0.75fr]">
          <Panel>
            <TrendChart
              title="Sales"
              points={metrics.series}
              format="money"
              caption={`${money(metrics.revenue)} this period`}
            />
          </Panel>
          <div className="grid gap-5">
            <Panel>
              <h2 className="mb-3 font-serif text-2xl">Needs attention</h2>
              {stats.lowStock.length === 0 && metrics.pending === 0 && stats.unpaidInvoiceCount === 0 ? (
                <EmptyState title="The floor is clear" body="No low stock, open orders, or unpaid invoices." />
              ) : (
                <ul className="space-y-3 text-sm">
                  {stats.lowStock.map((product) => (
                    <li key={product.id} className="flex items-center justify-between gap-3">
                      <span>
                        {product.name}
                        <span className="mt-1 block text-[var(--muted)]">{product.stock_qty} left</span>
                      </span>
                      <Link href={`/products/${product.id}`} className="font-medium">
                        Restock
                      </Link>
                    </li>
                  ))}
                  {metrics.pending > 0 ? (
                    <li>
                      <Link href="/orders">{metrics.pending} open orders</Link>
                    </li>
                  ) : null}
                  {stats.unpaidInvoiceCount > 0 ? (
                    <li>
                      <Link href="/invoices">{stats.unpaidInvoiceCount} unpaid invoices</Link>
                    </li>
                  ) : null}
                </ul>
              )}
            </Panel>
            <Panel>
              <h2 className="mb-3 font-serif text-2xl">On the floor</h2>
              {floor.length === 0 ? (
                <EmptyState title="Nobody is clocked in" body="Clocked-in staff appear here during the shift." />
              ) : (
                <ul className="divide-y divide-[var(--line)] text-sm">
                  {floor.map((person) => (
                    <li key={`${person.name}-${person.clock_in}`} className="py-2">
                      <p className="font-medium">{person.name}</p>
                      <p className="text-[var(--muted)]">
                        {label(person.role)} · since {when(person.clock_in)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-sm text-[var(--muted)]">Stock at cost {money(stockValue)}</p>
            </Panel>
          </div>
        </div>

        <div className="mt-5 grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <Panel>
            <BarChart title="What sold" points={metrics.topProducts} />
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Recent sales</h2>
            {stats.recentOrders.length === 0 ? (
              <EmptyState title="No sales yet" body="Open the register to record the first sale." />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {stats.recentOrders.map((order) => (
                  <li key={order.id} className="recent-sale flex items-baseline justify-between gap-3 py-3">
                    <Link href={`/sales/${order.id}`} className="font-serif text-xl">
                      {order.customer_name ?? "Walk-in"}
                    </Link>
                    <span className="text-sm text-[var(--muted)]">
                      {money(order.total)} · {when(order.created_at)}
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
