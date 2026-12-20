import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { SearchForm } from "@/components/search-form";
import {
  Banner,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
import { createCustomerAction } from "@/lib/actions";
import { matchesQuery } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";
import { listCustomers } from "@/lib/store";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before adding customers.</Banner>
    );
  }
  const { q = "" } = await searchParams;
  const customers = (await listCustomers(companyId)).filter((customer) =>
    matchesQuery(q, customer.name, customer.email, customer.phone, customer.notes),
  );

  return (
    <>
      <PageHeader
        title="Customers"
        description="Keep names, contact details, and notes for the people who buy from this company."
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel>
          <h2 className="mb-3 font-medium">Add customer</h2>
          <ActionForm action={createCustomerAction} submitLabel="Add customer">
            <Field label="Name">
              <input className={inputClass} name="name" required />
            </Field>
            <Field label="Email">
              <input className={inputClass} name="email" type="email" />
            </Field>
            <Field label="Phone">
              <input className={inputClass} name="phone" />
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} name="notes" rows={3} />
            </Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Customer records</h2>
          <SearchForm placeholder="Name, email, or phone" defaultValue={q} />
          {customers.length === 0 ? (
            <EmptyState
              title="No matching customers"
              body="Add a customer, or record walk-in sales without one."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-[var(--muted)]">
                  <tr>
                    <th className="pb-2 font-medium">Name</th>
                    <th className="pb-2 font-medium">Email</th>
                    <th className="pb-2 font-medium">Phone</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id} className="border-t border-[var(--line)]">
                      <td className="py-2">
                        <Link
                          href={`/customers/${customer.id}`}
                          className="underline"
                        >
                          {customer.name}
                        </Link>
                      </td>
                      <td className="py-2">{customer.email ?? "—"}</td>
                      <td className="py-2">{customer.phone ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
