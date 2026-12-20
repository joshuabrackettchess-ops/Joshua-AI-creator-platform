import { ActionForm } from "@/components/action-form";
import { EmptyState, Field, PageHeader, Panel, StatusBadge, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { clockAction, createEmployeeAction } from "@/lib/platform-actions";
import { when } from "@/lib/format";

const ROLES = [
  "owner",
  "administrator",
  "manager",
  "supervisor",
  "salesperson",
  "cashier",
  "warehouse",
  "restaurant",
  "driver",
  "accounting",
];

export default async function EmployeesPage() {
  const companyId = await requireCompanyId();
  const employees = await sql<{
    id: number;
    name: string;
    role: string;
    email: string | null;
  }>("select id, name, role, email from employees where company_id = $1 order by name", [companyId]);
  const open = await sql<{ employee_id: number; clock_in: string }>(
    "select employee_id, clock_in from time_entries where company_id = $1 and clock_out is null",
    [companyId],
  );
  const openIds = new Set(open.map((row) => row.employee_id));

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Employees"
        description="Add staff, create login accounts, and clock in or out."
      />
      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <Panel>
          <ActionForm action={createEmployeeAction} submitLabel="Add employee">
            <Field label="Name"><input className={inputClass} name="name" required /></Field>
            <Field label="Role">
              <select className={inputClass} name="role" defaultValue="cashier">
                {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
            </Field>
            <Field label="Email"><input className={inputClass} name="email" type="email" /></Field>
            <Field label="Password for login"><input className={inputClass} name="password" type="password" /></Field>
            <Field label="Phone"><input className={inputClass} name="phone" /></Field>
            <Field label="Hourly rate"><input className={inputClass} name="hourly_rate" type="number" min="0" step="0.01" defaultValue={0} /></Field>
          </ActionForm>
        </Panel>
        <Panel>
          {employees.length === 0 ? <EmptyState title="No employees" body="Add the first employee record." /> : (
            <ul className="space-y-3 text-sm">
              {employees.map((employee) => (
                <li key={employee.id} className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--line)] p-3">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{employee.name}</span>
                    <span className="text-[var(--muted)]">{employee.role}</span>
                    <span className="text-[var(--muted)]">{employee.email ?? "no login"}</span>
                    {openIds.has(employee.id) ? <StatusBadge value="On clock" /> : null}
                  </span>
                  <form action={clockAction}>
                    <input type="hidden" name="employee_id" value={employee.id} />
                    <button className="btn btn-secondary" type="submit">
                      {openIds.has(employee.id) ? "Clock out" : "Clock in"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          {open.length > 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              On the clock: {open.map((row) => when(row.clock_in)).join(", ")}
            </p>
          ) : null}
        </Panel>
      </div>
    </>
  );
}
