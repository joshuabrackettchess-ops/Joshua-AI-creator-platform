import Link from "next/link";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money } from "@/lib/format";
import { globalSearch } from "@/lib/platform";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const companyId = await requireCompanyId();
  const { q = "" } = await searchParams;
  const results = await globalSearch(companyId, q);
  const empty =
    results.products.length + results.customers.length + results.orders.length + results.invoices.length === 0;

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={q ? `Results for “${q}”` : "Search"}
        description="Find a product, customer, sale, or invoice."
      />
      <Panel className="mb-4">
        <form action="/search" className="flex gap-2">
          <input className="field-control" name="q" defaultValue={q} placeholder="Find a product, customer, or sale" />
          <button className="btn btn-primary" type="submit">
            Search
          </button>
        </form>
      </Panel>
      {!q ? (
        <EmptyState title="Search the company" body="Type a product name, SKU, customer, order number, or invoice." />
      ) : empty ? (
        <EmptyState title="No matches" body="Try a product name, SKU, customer, order number, or invoice." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Products</h2>
            <ul className="space-y-2 text-sm">
              {results.products.map((product) => (
                <li key={product.id}>
                  <Link href={`/products/${product.id}`} className="font-medium">
                    {product.name}
                  </Link>{" "}
                  <span className="text-[var(--muted)]">{product.sku}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Customers</h2>
            <ul className="space-y-2 text-sm">
              {results.customers.map((customer) => (
                <li key={customer.id}>
                  <Link href={`/customers/${customer.id}`} className="font-medium">
                    {customer.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Orders</h2>
            <ul className="space-y-2 text-sm">
              {results.orders.map((order) => (
                <li key={order.id} className="flex justify-between">
                  <Link href={`/orders/${order.id}`} className="font-medium">
                    {order.customer_name ?? "Walk-in"} · Order {order.id}
                  </Link>
                  <span className="tabular">{money(order.total)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Invoices</h2>
            <ul className="space-y-2 text-sm">
              {results.invoices.map((invoice) => (
                <li key={invoice.id}>
                  <Link href={`/invoices/${invoice.id}`} className="font-medium">
                    {invoice.invoice_number}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}
