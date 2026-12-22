import { ActionForm } from "@/components/action-form";
import { DataTable } from "@/components/data-table";
import { Banner, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { createCustomerAction } from "@/lib/actions";
import { loadCompanyContext } from "@/lib/page-data";
import { listCustomers } from "@/lib/store";

export default async function CustomersPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before adding customers.</Banner>;
  }
  const customers = await listCustomers(companyId);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Customers"
        description="Keep names, contact details, and notes for the people who buy from this company."
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel>
          <DataTable
            exportName="customers"
            emptyTitle="No matching customers"
            emptyBody="Add a customer, or record walk-in sales without one."
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
            ]}
            rows={customers.map((customer) => ({
              id: String(customer.id),
              href: `/customers/${customer.id}`,
              search: `${customer.name} ${customer.email ?? ""} ${customer.phone ?? ""} ${customer.notes ?? ""}`,
              cells: {
                name: customer.name,
                email: customer.email ?? "—",
                phone: customer.phone ?? "—",
              },
            }))}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Add customer</h2>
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
      </div>
    </>
  );
}
