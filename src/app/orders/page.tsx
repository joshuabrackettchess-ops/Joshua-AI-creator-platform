import Link from "next/link";
import { PageHeader, Panel, EmptyState } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { listOrders } from "@/lib/store";

export default async function OrdersPage() {
  const companyId = await requireCompanyId();
  const orders = await listOrders(companyId);
  return (
    <>
      <PageHeader
        title="Orders"
        description="Track in-store, phone, online, and wholesale orders from pending through completion."
      />
      <Panel>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" body="Record a sale from Point of sale." />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-[var(--muted)]">
              <tr>
                <th className="pb-2">Order</th>
                <th className="pb-2">Customer</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Total</th>
                <th className="pb-2">When</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-[var(--line)]">
                  <td className="py-2">
                    <Link className="underline" href={`/orders/${order.id}`}>
                      #{order.id}
                    </Link>
                  </td>
                  <td className="py-2">{order.customer_name ?? "Walk-in"}</td>
                  <td className="py-2 capitalize">{order.status}</td>
                  <td className="py-2">{money(order.total)}</td>
                  <td className="py-2">{when(order.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}
