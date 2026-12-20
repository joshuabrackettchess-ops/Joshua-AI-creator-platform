import Link from "next/link";
import { notFound } from "next/navigation";
import { Banner, PageHeader, Panel } from "@/components/ui";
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
        title={`Sale #${detail.order.id}`}
        description={`${detail.order.customer_name ?? "Walk-in"} · ${when(detail.order.created_at)}`}
      />
      <Panel>
        <ul className="space-y-2 text-sm">
          {detail.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.product_name} ({item.sku}) × {item.quantity}
              </span>
              <span>{money(Number(item.unit_price) * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-medium">Total {money(detail.order.total)}</p>
        {invoice ? (
          <p className="mt-2 text-sm">
            Invoice{" "}
            <Link href={`/invoices/${invoice.id}`} className="underline">
              {invoice.invoice_number}
            </Link>{" "}
            is {invoice.status}.
          </p>
        ) : null}
      </Panel>
    </>
  );
}
