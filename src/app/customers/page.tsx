import { ActionForm } from "@/components/action-form";
import {
  Banner,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
import { createCustomerAction, updateCustomerAction } from "@/lib/actions";
import { loadCompanyContext } from "@/lib/page-data";
import { listCustomers } from "@/lib/store";

export default async function CustomersPage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return (
      <Banner tone="info">Create a company before adding customers.</Banner>
    );
  }
  const customers = await listCustomers(companyId);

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
          {customers.length === 0 ? (
            <EmptyState
              title="No customers yet"
              body="Add a customer, or record walk-in sales without one."
            />
          ) : (
            <div className="space-y-5">
              {customers.map((customer) => (
                <div
                  key={customer.id}
                  className="rounded-xl border border-[var(--line)] p-4"
                >
                  <ActionForm
                    action={updateCustomerAction}
                    submitLabel="Update customer"
                  >
                    <input type="hidden" name="id" value={customer.id} />
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Name">
                        <input
                          className={inputClass}
                          name="name"
                          defaultValue={customer.name}
                          required
                        />
                      </Field>
                      <Field label="Email">
                        <input
                          className={inputClass}
                          name="email"
                          type="email"
                          defaultValue={customer.email ?? ""}
                        />
                      </Field>
                      <Field label="Phone">
                        <input
                          className={inputClass}
                          name="phone"
                          defaultValue={customer.phone ?? ""}
                        />
                      </Field>
                      <Field label="Notes">
                        <input
                          className={inputClass}
                          name="notes"
                          defaultValue={customer.notes ?? ""}
                        />
                      </Field>
                    </div>
                  </ActionForm>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
