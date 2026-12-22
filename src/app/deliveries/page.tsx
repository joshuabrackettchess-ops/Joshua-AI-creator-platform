import { DataTable } from "@/components/data-table";
import { PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { listOrders } from "@/lib/store";

export default async function DeliveriesPage() {
  const companyId = await requireCompanyId();
  const orders = (await listOrders(companyId)).filter((order) =>
    ["ready", "processing", "delivered", "pending"].includes(order.status),
  );

  return (
    <>
      <PageHeader
        eyebrow="Supply chain"
        title="Deliveries"
        description="Follow orders that are ready to leave, in transit, or already delivered."
      />
      <Panel>
        <DataTable
          defaultSortDir="desc"
          defaultSortKey="when"
          exportName="deliveries"
          emptyTitle="No delivery orders"
          emptyBody="Orders appear here when they are pending, ready, or delivered."
          filters={[
            { value: "pending", label: "Pending" },
            { value: "ready", label: "Ready" },
            { value: "processing", label: "Processing" },
            { value: "delivered", label: "Delivered" },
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
