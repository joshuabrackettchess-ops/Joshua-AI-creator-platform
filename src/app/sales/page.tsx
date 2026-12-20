import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { matchesQuery, money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listOrders } from "@/lib/store";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before recording sales.</Banner>;
  }
  const { q = "" } = await searchParams;
  const orders = (await listOrders(companyId)).filter((order) =>
    matchesQuery(q, String(order.id), order.customer_name, money(order.total)),
  );

  return (
    <>
      <PageHeader
        title="Sales"
        description="Completed sales decrement inventory and create an unpaid invoice."
        action={
          <Link
            href="/sales/new"
            className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)]"
          >
            New sale
          </Link>
        }
      />
      <Panel>
        <SearchForm placeholder="Sale number or customer" defaultValue={q} />
        {orders.length === 0 ? (
          <EmptyState
            title="No matching sales"
            body="Record a sale to update stock and generate an invoice."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[var(--muted)]">
                <tr>
                  <th className="pb-2 font-medium">Sale</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Total</th>
                  <th className="pb-2 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-t border-[var(--line)]">
                    <td className="py-2">
                      <Link href={`/sales/${order.id}`} className="underline">
                        #{order.id}
                      </Link>
                    </td>
                    <td className="py-2">{order.customer_name ?? "Walk-in"}</td>
                    <td className="py-2">{money(order.total)}</td>
                    <td className="py-2">{when(order.created_at)}</td>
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
