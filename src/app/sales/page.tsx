import Link from "next/link";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listOrders } from "@/lib/store";

export default async function SalesPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before recording sales.</Banner>;
  }
  const orders = await listOrders(companyId);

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
        {orders.length === 0 ? (
          <EmptyState
            title="No sales yet"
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
