import { DataTable } from "@/components/data-table";
import { PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { listOrders } from "@/lib/store";

export default async function OrdersPage() {
  const companyId = await requireCompanyId();
  const orders = await listOrders(companyId);
  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Orders"
        description="Track in-store, phone, online, and wholesale orders from pending through completion."
      />
      <Panel>
        <DataTable
          defaultSortDir="desc"
          defaultSortKey="when"
          exportName="orders"
          emptyTitle="No orders yet"
          emptyBody="Record a sale from Point of sale."
          filters={[
            { value: "pending", label: "Pending" },
            { value: "processing", label: "Processing" },
            { value: "ready", label: "Ready" },
            { value: "completed", label: "Completed" },
            { value: "delivered", label: "Delivered" },
            { value: "cancelled", label: "Cancelled" },
          ]}
          columns={[
            { key: "customer", label: "Customer" },
            { key: "order", label: "Order" },
            { key: "status", label: "Status" },
            { key: "when", label: "When" },
            { key: "total", label: "Total", align: "right" },
          ]}
          rows={orders.map((order) => ({
            id: String(order.id),
            href: `/orders/${order.id}`,
            search: `${order.id} ${order.customer_name ?? "Walk-in"} ${order.status}`,
            status: order.status,
            sort: {
              customer: order.customer_name ?? "Walk-in",
              order: String(order.id).padStart(8, "0"),
              when: new Date(order.created_at).toISOString(),
              total: String(order.total),
            },
            cells: {
              customer: order.customer_name ?? "Walk-in",
              order: `#${order.id}`,
              status: order.status,
              total: money(order.total),
              when: when(order.created_at),
            },
          }))}
        />
      </Panel>
    </>
  );
}
