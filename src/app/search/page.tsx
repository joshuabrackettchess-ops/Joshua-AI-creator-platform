import Link from "next/link";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { money } from "@/lib/format";
import { globalSearch } from "@/lib/platform";
import { listCustomers, listProducts } from "@/lib/store";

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
  const [products, customers] = q
    ? [[], []]
    : await Promise.all([listProducts(companyId), listCustomers(companyId)]);

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={q ? `Results for “${q}”` : "Search"}
        description="Find a product, customer, sale, or invoice."
      />
      <form action="/search" className="search-bar">
        <input className="field-control" name="q" defaultValue={q} placeholder="Find a product, customer, or sale" />
        <button className="btn btn-primary" type="submit">
          Search
        </button>
      </form>
      {!q ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Products</h2>
            <ul className="divide-y divide-[var(--line)]">
              {products.slice(0, 6).map((product) => (
                <li key={product.id} className="py-3">
                  <Link href={`/products/${product.id}`} className="font-serif text-xl">
                    {product.name}
                  </Link>
                  <p className="text-sm text-[var(--muted)]">{product.sku}</p>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Customers</h2>
            <ul className="divide-y divide-[var(--line)]">
              {customers.slice(0, 6).map((customer) => (
                <li key={customer.id} className="py-3">
                  <Link href={`/customers/${customer.id}`} className="font-serif text-xl">
                    {customer.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      ) : empty ? (
        <EmptyState title="No matches" body="Try a product name, SKU, customer, order number, or invoice." />
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Products</h2>
            {results.products.length === 0 ? <p className="text-sm text-[var(--muted)]">No products.</p> : (
              <ul className="divide-y divide-[var(--line)]">
                {results.products.map((product) => (
                  <li key={product.id} className="py-3">
                    <Link href={`/products/${product.id}`} className="font-serif text-xl">
                      {product.name}
                    </Link>
                    <p className="text-sm text-[var(--muted)]">{product.sku}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Customers</h2>
            {results.customers.length === 0 ? <p className="text-sm text-[var(--muted)]">No customers.</p> : (
              <ul className="divide-y divide-[var(--line)]">
                {results.customers.map((customer) => (
                  <li key={customer.id} className="py-3">
                    <Link href={`/customers/${customer.id}`} className="font-serif text-xl">
                      {customer.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Orders</h2>
            {results.orders.length === 0 ? <p className="text-sm text-[var(--muted)]">No orders.</p> : (
              <ul className="divide-y divide-[var(--line)]">
                {results.orders.map((order) => (
                  <li key={order.id} className="flex items-baseline justify-between gap-3 py-3">
                    <Link href={`/orders/${order.id}`} className="font-serif text-xl">
                      {order.customer_name ?? "Walk-in"}
                    </Link>
                    <span className="text-sm text-[var(--muted)]">
                      #{order.id} · {money(order.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Invoices</h2>
            {results.invoices.length === 0 ? <p className="text-sm text-[var(--muted)]">No invoices.</p> : (
              <ul className="divide-y divide-[var(--line)]">
                {results.invoices.map((invoice) => (
                  <li key={invoice.id} className="flex items-baseline justify-between gap-3 py-3">
                    <Link href={`/invoices/${invoice.id}`} className="font-serif text-xl">
                      {invoice.invoice_number}
                    </Link>
                    <span className="text-sm capitalize text-[var(--muted)]">{invoice.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
