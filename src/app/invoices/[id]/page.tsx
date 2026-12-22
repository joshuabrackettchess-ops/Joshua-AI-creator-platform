import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { Banner, PageHeader, StatusBadge } from "@/components/ui";
import { setInvoiceStatusAction } from "@/lib/actions";
import { day, isOverdue, money, when } from "@/lib/format";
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
  const status = isOverdue(invoice) ? "overdue" : invoice.status;

  return (
    <>
      <PageHeader
        eyebrow="Invoice"
        title={invoice.invoice_number}
        description={`${company?.name ?? "Company"} · ${invoice.customer_name ?? "Walk-in"}`}
        action={
          <div className="flex gap-2">
            <Link href="/invoices" className="no-print btn btn-secondary">
              All invoices
            </Link>
            <PrintButton label="Print invoice" />
          </div>
        }
      />
      <section className="receipt">
        <div className="receipt-head">
          <div>
            <StatusBadge value={status} />
            <p className="mt-3 text-sm text-[var(--muted)]">
              Issued {when(invoice.issued_at)} · Due {day(invoice.due_at)}
              {invoice.paid_at ? ` · Paid ${when(invoice.paid_at)}` : ""}
            </p>
            <p className="mt-2 text-sm">
              Sale{" "}
              <Link href={`/sales/${invoice.order_id}`} className="underline">
                #{invoice.order_id}
              </Link>
            </p>
          </div>
          <p className="home-figure">{money(invoice.amount)}</p>
        </div>
        <ul className="receipt-lines">
          {items.map((item) => (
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
        <form action={setInvoiceStatusAction} className="no-print receipt-actions">
          <input type="hidden" name="id" value={invoice.id} />
          <input type="hidden" name="status" value={invoice.status === "paid" ? "unpaid" : "paid"} />
          <button className="btn btn-primary">Mark {invoice.status === "paid" ? "unpaid" : "paid"}</button>
        </form>
      </section>
    </>
  );
}
