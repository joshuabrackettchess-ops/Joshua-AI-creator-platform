import Link from "next/link";
import { loadCompanyContext } from "@/lib/page-data";
import { getDashboard } from "@/lib/store";
import { money, when } from "@/lib/format";
import { Banner, EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/ui";
import { dashboardMetrics, financeSummary, inventoryValue } from "@/lib/platform";
import { readLocationCookie } from "@/lib/location-cookie";
import { BarChart, TrendChart } from "@/components/charts";
import { IconBox, IconCart, IconChart, IconUsers } from "@/components/icons";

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
            title="Dashboard"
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
    const [stats, finance, stockValue, metrics] = await Promise.all([
      getDashboard(companyId),
      financeSummary(companyId),
      inventoryValue(companyId),
      dashboardMetrics(companyId, days, locationId),
    ]);

    return (
      <>
        <PageHeader
          eyebrow="Overview"
          title={company.name}
          description="A private view of revenue, inventory, open work, and the people on the floor."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <form method="get" className="flex items-center gap-2">
                <select className="field-control" name="range" defaultValue={String(days)}>
                  <option value="7">Last 7 days</option>
                  <option value="14">Last 14 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="365">This year</option>
                </select>
                <button className="btn btn-secondary" type="submit">
                  Apply
                </button>
              </form>
              <Link href="/pos" className="btn btn-primary">
                Open point of sale
              </Link>
            </div>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Revenue"
            value={money(metrics.revenue)}
            delta={metrics.revenueDelta}
            icon={<IconChart className="h-4 w-4" />}
          />
          <StatCard
            label="Expenses"
            value={money(metrics.expenses)}
            delta={metrics.expenseDelta}
            icon={<IconChart className="h-4 w-4" />}
          />
          <StatCard
            label="Estimated net profit"
            value={money(finance.netProfit)}
            hint="Operational estimate"
            icon={<IconChart className="h-4 w-4" />}
          />
          <StatCard
            label="Orders"
            value={String(metrics.orders)}
            delta={metrics.orderDelta}
            icon={<IconCart className="h-4 w-4" />}
          />
          <StatCard
            label="Customers"
            value={String(metrics.customers)}
            hint="Active records"
            icon={<IconUsers className="h-4 w-4" />}
          />
          <StatCard
            label="Inventory value"
            value={money(stockValue)}
            hint="At purchase cost"
            icon={<IconBox className="h-4 w-4" />}
          />
          <StatCard
            label="Pending transactions"
            value={String(metrics.pending)}
            hint="Open orders"
            icon={<IconCart className="h-4 w-4" />}
          />
          <StatCard
            label="Employees on clock"
            value={String(metrics.onClock)}
            hint={`${stats.lowStock.length} low-stock alerts`}
            icon={<IconUsers className="h-4 w-4" />}
          />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <Panel>
            <TrendChart title="Sales trend" points={metrics.series} format="money" />
          </Panel>
          <Panel>
            <BarChart title="Best-selling products" points={metrics.topProducts} />
          </Panel>
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Panel>
            <TrendChart title="Expenses" points={metrics.expenseSeries} format="money" />
          </Panel>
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
                    className="flex items-center justify-between rounded-lg bg-[var(--warn-bg)] px-3 py-2"
                  >
                    <span>
                      {product.name} <span className="text-xs text-[var(--muted)]">({product.sku})</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <StatusBadge value="Low stock" />
                      <Link href={`/products/${product.id}`} className="text-[var(--accent)]">
                        Restock
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <Panel className="mt-4">
          <h2 className="mb-3 font-medium">Recent sales</h2>
          {stats.recentOrders.length === 0 ? (
            <EmptyState
              title="No sales yet"
              body="Record a sale to decrement inventory and create an invoice."
            />
          ) : (
            <ul className="divide-y divide-[var(--line)] text-sm">
              {stats.recentOrders.map((order) => (
                <li key={order.id} className="flex justify-between gap-3 py-3">
                  <Link href={`/sales/${order.id}`} className="font-medium text-[var(--accent)]">
                    Sale #{order.id}
                  </Link>
                  <span className="text-[var(--muted)]">
                    {order.customer_name ?? "Walk-in"} · {money(order.total)} · {when(order.created_at)}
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
