import { notFound } from "next/navigation";
import { PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money, when } from "@/lib/format";
import { orderStatusAction } from "@/lib/platform-actions";
import { sql } from "@/lib/db";
import { getOrder } from "@/lib/store";

const STATUSES = [
  "new",
  "processing",
  "pending",
  "ready",
  "completed",
  "delivered",
  "cancelled",
  "refunded",
];

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const companyId = await requireCompanyId();
  const orderId = Number((await params).id);
  const detail = await getOrder(companyId, orderId);
  if (!detail) notFound();
  const payments = await sql<{ method: string; amount: string; created_at: string }>(
    "select method, amount, created_at from payments where order_id = $1 order by id",
    [orderId],
  );

  return (
    <>
      <PageHeader
        title={`Order #${detail.order.id}`}
        description={`${detail.order.customer_name ?? "Walk-in"} · ${when(detail.order.created_at)}`}
      />
      <Panel>
        <p className="capitalize">Status: {detail.order.status}</p>
        <ul className="mt-4 space-y-2 text-sm">
          {detail.items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span>
                {item.product_name} × {item.quantity}
              </span>
              <span>{money(Number(item.unit_price) * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-semibold">Total {money(detail.order.total)}</p>
        <h2 className="mt-5 font-medium">Payments</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No payments recorded.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {payments.map((payment, index) => (
              <li key={index}>
                {payment.method} · {money(payment.amount)} · {when(payment.created_at)}
              </li>
            ))}
          </ul>
        )}
        <form action={orderStatusAction} className="no-print mt-5 flex gap-2">
          <input type="hidden" name="id" value={detail.order.id} />
          <select name="status" defaultValue={detail.order.status} className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
            Update status
          </button>
        </form>
      </Panel>
    </>
  );
}
