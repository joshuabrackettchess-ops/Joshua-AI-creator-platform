import Link from "next/link";
import { notFound } from "next/navigation";
import { Banner, PageHeader, Panel } from "@/components/ui";
import { setInvoiceStatusAction } from "@/lib/actions";
import { isOverdue, money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { getCompany, getInvoice } from "@/lib/store";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before viewing invoices.</Banner>;
  }
  const { id } = await params;
  const invoiceId = Number(id);
  if (!Number.isInteger(invoiceId)) notFound();
  const detail = await getInvoice(companyId, invoiceId);
  if (!detail) notFound();
  const company = await getCompany(companyId);
  const { invoice, items } = detail;

  return (
    <>
      <PageHeader
        title={invoice.invoice_number}
        description={`${company?.name ?? "Company"} · ${invoice.customer_name ?? "Walk-in"}`}
        action={
          <Link href="/invoices" className="no-print text-sm underline">
            Back to invoices
          </Link>
        }
      />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm capitalize">
            Status: {invoice.status}
            {isOverdue(invoice) ? " · overdue" : ""}
          </p>
          <form action={setInvoiceStatusAction} className="no-print">
            <input type="hidden" name="id" value={invoice.id} />
            <input
              type="hidden"
              name="status"
              value={invoice.status === "paid" ? "unpaid" : "paid"}
            />
            <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
              Mark {invoice.status === "paid" ? "unpaid" : "paid"}
            </button>
          </form>
        </div>
        <p className="text-sm text-[var(--muted)]">
          Issued {when(invoice.issued_at)} · Due {when(invoice.due_at)}
          {invoice.paid_at ? ` · Paid ${when(invoice.paid_at)}` : ""}
        </p>
        <p className="mt-2 text-sm">
          Sale{" "}
          <Link href={`/sales/${invoice.order_id}`} className="underline">
            #{invoice.order_id}
          </Link>
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.product_name} ({item.sku}) × {item.quantity}
              </span>
              <span>{money(Number(item.unit_price) * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-lg font-semibold">
          Total {money(invoice.amount)}
        </p>
      </Panel>
    </>
  );
}
