import { ActionForm } from "@/components/action-form";
import { EmptyState, Field, PageHeader, Panel, StatusBadge, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { clockAction, createEmployeeAction } from "@/lib/platform-actions";
import { money, when } from "@/lib/format";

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
    phone: string | null;
    hourly_rate: string | number;
  }>(
    "select id, name, role, email, phone, hourly_rate from employees where company_id = $1 order by name",
    [companyId],
  );
  const open = await sql<{ employee_id: number; name: string; clock_in: string }>(
    `select t.employee_id, e.name, t.clock_in
     from time_entries t
     join employees e on e.id = t.employee_id
     where t.company_id = $1 and t.clock_out is null
     order by e.name`,
    [companyId],
  );
  const openIds = new Set(open.map((row) => row.employee_id));

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Employees"
        description="See who is on the floor, then add staff or clock someone in."
      />
      <section className="home-ledger">
        <div>
          <p className="text-sm text-[var(--muted)]">Team</p>
          <p className="mt-1 font-serif text-3xl">{employees.length}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">On the clock</p>
          <p className="mt-1 font-serif text-3xl">{open.length}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Showroom coverage</p>
          <p className="mt-2 text-sm leading-6">
            {open.length === 0
              ? "No one is clocked in."
              : open.map((row) => `${row.name} since ${when(row.clock_in)}`).join(" · ")}
          </p>
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Panel>
          {employees.length === 0 ? (
            <EmptyState title="No employees" body="Add the first employee record." />
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {employees.map((employee) => (
                <li key={employee.id} className="flex items-center justify-between gap-3 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="person-mark">{employee.name.slice(0, 1)}</span>
                    <span>
                      <span className="font-serif text-2xl">{employee.name}</span>
                      <span className="mt-1 block text-sm capitalize text-[var(--muted)]">
                        {employee.role} · {employee.email ?? "No login"} · {money(employee.hourly_rate)}/hr
                      </span>
                    </span>
                    {openIds.has(employee.id) ? <StatusBadge value="On clock" /> : null}
                  </div>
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
        </Panel>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Add employee</h2>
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
      </div>
    </>
  );
}
