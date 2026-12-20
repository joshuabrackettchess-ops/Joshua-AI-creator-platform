import { requireCompanyId } from "@/lib/actions";
import { listOrders } from "@/lib/store";

export async function GET() {
  const companyId = await requireCompanyId();
  const orders = await listOrders(companyId);
  const lines = [
    "id,customer,status,total,created_at",
    ...orders.map((order) =>
      [order.id, order.customer_name ?? "Walk-in", order.status, order.total, order.created_at]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    ),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=sales-report.csv",
    },
  });
}
