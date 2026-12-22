import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { PageHeader, StatusBadge } from "@/components/ui";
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
        eyebrow="Sales"
        title={detail.order.customer_name ?? "Walk-in"}
        description={`Order #${detail.order.id} · ${when(detail.order.created_at)}`}
        action={
          <div className="flex gap-2">
            <Link href="/orders" className="btn btn-secondary no-print">
              All orders
            </Link>
            <PrintButton label="Print order" />
          </div>
        }
      />
      <section className="receipt">
        <div className="receipt-head">
          <StatusBadge value={detail.order.status} />
          <p className="home-figure">{money(detail.order.total)}</p>
        </div>
        <ul className="receipt-lines">
          {detail.items.map((item) => (
            <li key={item.id}>
              <span>
                <span className="font-serif text-2xl">{item.product_name}</span>
                <span className="mt-1 block text-sm text-[var(--muted)]">
                  {item.sku} · {item.quantity} × {money(item.unit_price)}
                </span>
              </span>
              <span className="tabular">{money(Number(item.unit_price) * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="receipt-pay">
          <h2 className="font-serif text-2xl">Payments</h2>
          {payments.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">No payments recorded.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {payments.map((payment, index) => (
                <li key={index} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="capitalize">{payment.method.replaceAll("_", " ")}</span>
                  <span>
                    {money(payment.amount)} · {when(payment.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <form action={orderStatusAction} className="no-print receipt-actions">
          <input type="hidden" name="id" value={detail.order.id} />
          <select name="status" defaultValue={detail.order.status} className="field-control">
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          <button className="btn btn-primary">Update status</button>
        </form>
      </section>
    </>
  );
}
