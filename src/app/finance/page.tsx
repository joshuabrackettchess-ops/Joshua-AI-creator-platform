import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, StatCard, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { day, label, money, when } from "@/lib/format";
import { createExpenseAction } from "@/lib/platform-actions";
import { financeSummary } from "@/lib/platform";

export default async function FinancePage() {
  const companyId = await requireCompanyId();
  const [summary, expenses, payments] = await Promise.all([
    financeSummary(companyId),
    sql<{ id: number; category: string; vendor: string | null; amount: string; incurred_on: string }>(
      "select id, category, vendor, amount, incurred_on from expenses where company_id = $1 order by incurred_on desc",
      [companyId],
    ),
    sql<{ method: string; amount: string; created_at: string; customer_name: string | null; invoice_number: string | null }>(
      `select p.method, p.amount, p.created_at, c.name as customer_name, i.invoice_number
       from payments p
       left join invoices i on i.id = p.invoice_id
       left join orders o on o.id = p.order_id
       left join customers c on c.id = coalesce(i.customer_id, o.customer_id)
       where p.company_id = $1
       order by p.id desc
       limit 20`,
      [companyId],
    ),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Money"
        title="Finance"
        description="Profit, cash collected, and what the company still owes or is owed."
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Net profit" value={money(summary.netProfit)} hint="All-time operating estimate" />
        <StatCard label="Revenue" value={money(summary.revenue)} hint="Completed and delivered sales" />
        <StatCard label="Receivables" value={money(summary.receivables)} hint="Unpaid invoices" />
        <StatCard label="Payables" value={money(summary.payables)} hint="Supplier balances" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="grid gap-4">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Recent expenses</h2>
            <ul className="divide-y divide-[var(--line)] text-sm">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {label(expense.category)} · {expense.vendor ?? "—"} · {day(expense.incurred_on)}
                  </span>
                  <span className="tabular">{money(expense.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Payments</h2>
            <ul className="divide-y divide-[var(--line)] text-sm">
              {payments.map((payment, index) => (
                <li key={index} className="flex justify-between gap-3 py-2">
                  <span>
                    {payment.customer_name ?? "Walk-in"} · {label(payment.method)}
                    {payment.invoice_number ? ` · ${payment.invoice_number}` : ""} · {when(payment.created_at)}
                  </span>
                  <span className="tabular">{money(payment.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel>
          <h2 className="mb-3 text-sm font-semibold">Record expense</h2>
          <ActionForm action={createExpenseAction} submitLabel="Save expense">
            <Field label="Category">
              <input className={inputClass} name="category" required />
            </Field>
            <Field label="Vendor">
              <input className={inputClass} name="vendor" />
            </Field>
            <Field label="Amount">
              <input className={inputClass} name="amount" type="number" min="0" step="0.01" required />
            </Field>
            <Field label="Date">
              <input className={inputClass} name="incurred_on" type="date" />
            </Field>
            <Field label="Notes">
              <input className={inputClass} name="notes" />
            </Field>
          </ActionForm>
          <p className="mt-4 text-[12px] text-[var(--muted)]">
            Operating estimate. Not a filed accounting statement.
          </p>
        </Panel>
      </div>
    </>
  );
}
