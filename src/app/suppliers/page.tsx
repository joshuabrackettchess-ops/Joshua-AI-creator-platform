import { ActionForm } from "@/components/action-form";
import { DataTable } from "@/components/data-table";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { money } from "@/lib/format";
import { createSupplierAction } from "@/lib/platform-actions";

export default async function SuppliersPage() {
  const companyId = await requireCompanyId();
  const suppliers = await sql<{
    id: number;
    name: string;
    contact_name: string | null;
    email: string | null;
    phone: string | null;
    balance: string;
  }>(
    "select id, name, contact_name, email, phone, balance from suppliers where company_id = $1 order by name",
    [companyId],
  );

  return (
    <>
      <PageHeader
        eyebrow="Supply chain"
        title="Suppliers"
        description="Keep supplier contacts, balances, and purchasing relationships."
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel>
          <DataTable
            exportName="suppliers"
            emptyTitle="No suppliers"
            emptyBody="Add a supplier to start purchasing."
            columns={[
              { key: "name", label: "Supplier" },
              { key: "contact", label: "Contact" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
              { key: "balance", label: "Balance", align: "right" },
            ]}
            rows={suppliers.map((supplier) => ({
              id: String(supplier.id),
              search: `${supplier.name} ${supplier.contact_name ?? ""} ${supplier.email ?? ""}`,
              cells: {
                name: supplier.name,
                contact: supplier.contact_name ?? "—",
                email: supplier.email ?? "—",
                phone: supplier.phone ?? "—",
                balance: money(supplier.balance),
              },
            }))}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Add supplier</h2>
          <ActionForm action={createSupplierAction} submitLabel="Add supplier">
            <Field label="Name"><input className={inputClass} name="name" required /></Field>
            <Field label="Contact"><input className={inputClass} name="contact_name" /></Field>
            <Field label="Email"><input className={inputClass} name="email" /></Field>
            <Field label="Phone"><input className={inputClass} name="phone" /></Field>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
