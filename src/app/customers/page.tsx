import { ActionForm } from "@/components/action-form";
import { DataTable } from "@/components/data-table";
import { Banner, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { createCustomerAction } from "@/lib/actions";
import { sql } from "@/lib/db";
import { money, when } from "@/lib/format";
import { loadCompanyContext } from "@/lib/page-data";

export default async function CustomersPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before adding customers.</Banner>;
  }
  const customers = await sql<{
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    sales: string | number;
    spent: string | number;
    last_sale: string | null;
  }>(
    `select c.id, c.name, c.email, c.phone, c.notes,
            count(o.id) as sales,
            coalesce(sum(o.total), 0) as spent,
            max(o.created_at) as last_sale
     from customers c
     left join orders o on o.customer_id = c.id and o.company_id = c.company_id
     where c.company_id = $1
     group by c.id
     order by c.name`,
    [companyId],
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Customers"
        description="The people who buy here, with what they have spent and when they last came in."
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel>
          <DataTable
            exportName="customers"
            emptyTitle="No matching customers"
            emptyBody="Add a customer, or record walk-in sales without one."
            defaultSortKey="name"
            columns={[
              { key: "name", label: "Name" },
              { key: "contact", label: "Contact" },
              { key: "last", label: "Last sale" },
              { key: "spent", label: "Spent", align: "right" },
            ]}
            rows={customers.map((customer) => ({
              id: String(customer.id),
              href: `/customers/${customer.id}`,
              search: `${customer.name} ${customer.email ?? ""} ${customer.phone ?? ""} ${customer.notes ?? ""}`,
              sort: {
                name: customer.name,
                spent: String(customer.spent),
              },
              cells: {
                name: customer.name,
                contact: [customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact yet",
                last: customer.last_sale ? `${customer.sales} sales · ${when(customer.last_sale)}` : "No sales yet",
                spent: money(customer.spent),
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
