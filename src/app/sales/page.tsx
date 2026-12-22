import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { Banner, PageHeader, Panel } from "@/components/ui";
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
        eyebrow="Sales"
        title="Sales"
        description="Completed sales decrement inventory and create an invoice for the recorded payment."
        action={
          <Link href="/pos" className="btn btn-primary">
            New sale
          </Link>
        }
      />
      <Panel>
        <DataTable
          defaultSortDir="desc"
          defaultSortKey="when"
          exportName="sales"
          emptyTitle="No matching sales"
          emptyBody="Record a sale to update stock and generate an invoice."
          columns={[
            { key: "sale", label: "Sale" },
            { key: "customer", label: "Customer" },
            { key: "status", label: "Status" },
            { key: "total", label: "Total", align: "right" },
            { key: "when", label: "When" },
          ]}
          rows={orders.map((order) => ({
            id: String(order.id),
            href: `/sales/${order.id}`,
            search: `${order.id} ${order.customer_name ?? "Walk-in"} ${order.status}`,
            status: order.status,
            sort: { sale: String(order.id).padStart(8, "0"), when: new Date(order.created_at).toISOString() },
            cells: {
              sale: `#${order.id}`,
              customer: order.customer_name ?? "Walk-in",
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
