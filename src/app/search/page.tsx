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
        description="Find products, customers, orders, and invoices across this business."
      />
      {empty ? (
        <EmptyState title="No matches" body="Try a product name, SKU, customer, order number, or invoice." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 font-medium">Products</h2>
            <ul className="space-y-2 text-sm">
              {results.products.map((product) => (
                <li key={product.id}>
                  <Link href={`/products/${product.id}`} className="text-[var(--accent)]">
                    {product.name}
                  </Link>{" "}
                  <span className="text-[var(--muted)]">{product.sku}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Customers</h2>
            <ul className="space-y-2 text-sm">
              {results.customers.map((customer) => (
                <li key={customer.id}>
                  <Link href={`/customers/${customer.id}`} className="text-[var(--accent)]">
                    {customer.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Orders</h2>
            <ul className="space-y-2 text-sm">
              {results.orders.map((order) => (
                <li key={order.id} className="flex justify-between">
                  <Link href={`/orders/${order.id}`} className="text-[var(--accent)]">
                    Order #{order.id}
                  </Link>
                  <span>{money(order.total)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Invoices</h2>
            <ul className="space-y-2 text-sm">
              {results.invoices.map((invoice) => (
                <li key={invoice.id}>
                  <Link href={`/invoices/${invoice.id}`} className="text-[var(--accent)]">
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
