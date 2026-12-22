import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { Banner, PageHeader, StatusBadge } from "@/components/ui";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { getOrder, listInvoices } from "@/lib/store";

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing sales.</Banner>;
  }
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();
  const detail = await getOrder(companyId, orderId);
  if (!detail) notFound();
  const invoices = await listInvoices(companyId);
  const invoice = invoices.find((row) => row.order_id === orderId);

  return (
    <>
      <PageHeader
        eyebrow="Sale"
        title={detail.order.customer_name ?? "Walk-in"}
        description={`Sale #${detail.order.id} · ${when(detail.order.created_at)}`}
        action={<PrintButton label="Print sale" />}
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
        {invoice ? (
          <p className="receipt-pay text-sm">
            Invoice{" "}
            <Link href={`/invoices/${invoice.id}`} className="underline">
              {invoice.invoice_number}
            </Link>{" "}
            is {invoice.status}.
          </p>
        ) : null}
      </section>
    </>
  );
}
