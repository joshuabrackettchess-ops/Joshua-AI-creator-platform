import Link from "next/link";
import { loadCompanyContext } from "@/lib/page-data";
import { getDashboard } from "@/lib/store";
import { label, money, when } from "@/lib/format";
import { Banner, EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/ui";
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
        <>
          <PageHeader
            title="Home"
            description="Create a company to start tracking inventory, customers, sales, and invoices."
          />
          <EmptyState
            title="No company yet"
            body="Add your first store or company, then come back here."
          />
        </>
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

    const salesHint =
      metrics.previousRevenue > 0
        ? `vs ${money(metrics.previousRevenue)} previous ${days} days`
        : metrics.revenue > 0
          ? "No prior sales"
          : "No sales in this period";

    return (
      <>
        <PageHeader
          eyebrow="Home"
          title={company.name}
          description={`Sales, open work, and the floor for the last ${days} days. Today is still open, so the chart runs through yesterday.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <RangeSelect value={days} />
              <Link href="/pos" className="btn btn-primary">
                Open the register
              </Link>
            </div>
          }
        />
        {stats.lowStock.length > 0 || metrics.pending > 0 || stats.unpaidInvoiceCount > 0 ? (
          <div className="mb-4 flex flex-wrap gap-2 text-[13px]">
            {stats.lowStock.length > 0 ? (
              <Link href="/inventory" className="rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1">
                {stats.lowStock.length} low-stock {stats.lowStock.length === 1 ? "item" : "items"}
              </Link>
            ) : null}
            {metrics.pending > 0 ? (
              <Link href="/orders" className="rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1">
                {metrics.pending} open {metrics.pending === 1 ? "order" : "orders"}
              </Link>
            ) : null}
            {stats.unpaidInvoiceCount > 0 ? (
              <Link href="/invoices" className="rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1">
                {stats.unpaidInvoiceCount} unpaid {stats.unpaidInvoiceCount === 1 ? "invoice" : "invoices"}
              </Link>
            ) : null}
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Sales"
            value={money(metrics.revenue)}
            delta={metrics.revenueDelta}
            hint={salesHint}
          />
          <StatCard
            label="Orders"
            value={String(metrics.orders)}
            delta={metrics.orderDelta}
            hint={
              metrics.previousOrders > 0
                ? `${metrics.previousOrders} previous period`
                : "No prior orders"
            }
          />
          <StatCard
            label="Average sale"
            value={metrics.orders ? money(metrics.averageSale) : "—"}
            hint="Completed sales in this period"
          />
          <StatCard
            label="After expenses"
            value={money(metrics.periodProfit)}
            hint={`${money(metrics.expenses)} expenses this period`}
          />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <Panel>
            <TrendChart
              title="Sales"
              points={metrics.series}
              format="money"
              caption={`${money(metrics.revenue)} this period`}
            />
          </Panel>
          <Panel>
            <BarChart title="Best-selling products" points={metrics.topProducts} />
          </Panel>
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Needs attention</h2>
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
                    className="flex items-center justify-between rounded-md bg-[var(--warn-bg)] px-3 py-2"
                  >
                    <span>
                      {product.name}{" "}
                      <span className="text-xs text-[var(--muted)]">{product.sku}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <StatusBadge value="Low stock" />
                      <Link href={`/products/${product.id}`} className="font-medium">
                        Restock
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">On the floor</h2>
            {floor.length === 0 ? (
              <EmptyState title="Nobody is clocked in" body="Clocked-in staff appear here during the shift." />
            ) : (
              <ul className="divide-y divide-[var(--line)] text-sm">
                {floor.map((person) => (
                  <li key={`${person.name}-${person.clock_in}`} className="flex justify-between gap-3 py-2">
                    <span className="font-medium">{person.name}</span>
                    <span className="text-[var(--muted)]">
                      {label(person.role)} · since {when(person.clock_in)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[13px] text-[var(--muted)]">
              Inventory at cost {money(stockValue)}
            </p>
          </Panel>
        </div>
        <Panel className="mt-4">
          <h2 className="mb-3 text-sm font-semibold">Recent sales</h2>
          {stats.recentOrders.length === 0 ? (
            <EmptyState
              title="No sales yet"
              body="Open the register to record the first sale."
            />
          ) : (
            <ul className="divide-y divide-[var(--line)] text-sm">
              {stats.recentOrders.map((order) => (
                <li key={order.id} className="flex justify-between gap-3 py-3">
                  <Link href={`/sales/${order.id}`} className="font-medium">
                    {order.customer_name ?? "Walk-in"}
                  </Link>
                  <span className="text-[var(--muted)]">
                    {money(order.total)} · {when(order.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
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
