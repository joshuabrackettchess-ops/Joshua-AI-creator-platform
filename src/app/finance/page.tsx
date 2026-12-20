import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { money, when } from "@/lib/format";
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
    sql<{ method: string; amount: string; created_at: string }>(
      "select method, amount, created_at from payments where company_id = $1 order by id desc limit 20",
      [companyId],
    ),
  ]);

  return (
    <>
      <PageHeader
        title="Finance"
        description="Revenue, cost of goods, expenses, and estimated profit. These figures are operational estimates, not finalized accounting statements."
      />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Revenue" value={money(summary.revenue)} />
        <Stat label="COGS" value={money(summary.cogs)} />
        <Stat label="Expenses" value={money(summary.expenses)} />
        <Stat label="Estimated net profit" value={money(summary.netProfit)} />
        <Stat label="Gross profit" value={money(summary.grossProfit)} />
        <Stat label="Receivables" value={money(summary.receivables)} />
        <Stat label="Payables" value={money(summary.payables)} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-medium">Record expense</h2>
          <ActionForm action={createExpenseAction} submitLabel="Save expense">
            <Field label="Category"><input className={inputClass} name="category" required /></Field>
            <Field label="Vendor"><input className={inputClass} name="vendor" /></Field>
            <Field label="Amount"><input className={inputClass} name="amount" type="number" min="0" step="0.01" required /></Field>
            <Field label="Date"><input className={inputClass} name="incurred_on" type="date" /></Field>
            <Field label="Notes"><input className={inputClass} name="notes" /></Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Recent expenses</h2>
          <ul className="space-y-2 text-sm">
            {expenses.map((expense) => (
              <li key={expense.id} className="flex justify-between">
                <span>{expense.category} · {expense.vendor ?? "—"} · {String(expense.incurred_on).slice(0, 10)}</span>
                <span>{money(expense.amount)}</span>
              </li>
            ))}
          </ul>
          <h2 className="mb-3 mt-5 font-medium">Payment history</h2>
          <ul className="space-y-2 text-sm">
            {payments.map((payment, index) => (
              <li key={index} className="flex justify-between">
                <span>{payment.method} · {when(payment.created_at)}</span>
                <span>{money(payment.amount)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Panel>
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </Panel>
  );
}
