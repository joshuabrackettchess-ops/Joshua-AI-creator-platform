import { ActionForm } from "@/components/action-form";
import {
  EmptyState,
  Field,
  PageHeader,
  Panel,
  inputClass,
} from "@/components/ui";
import { createCompanyAction, updateCompanyAction } from "@/lib/actions";
import { listCompanies } from "@/lib/store";

export default async function CompaniesPage() {
  const companies = await listCompanies();
  return (
    <>
      <PageHeader
        title="Companies"
        description="Each company or store is a separate account with its own products, customers, sales, and invoices."
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel>
          <h2 className="mb-3 font-medium">Add company</h2>
          <ActionForm action={createCompanyAction} submitLabel="Create company">
            <Field label="Name">
              <input className={inputClass} name="name" required />
            </Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Your companies</h2>
          {companies.length === 0 ? (
            <EmptyState
              title="No companies yet"
              body="Create a company to unlock inventory, customers, and invoices."
            />
          ) : (
            <div className="space-y-4">
              {companies.map((company) => (
                <ActionForm
                  key={company.id}
                  action={updateCompanyAction}
                  submitLabel="Save name"
                >
                  <input type="hidden" name="id" value={company.id} />
                  <Field label={`Company #${company.id}`}>
                    <input
                      className={inputClass}
                      name="name"
                      defaultValue={company.name}
                      required
                    />
                  </Field>
                </ActionForm>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
