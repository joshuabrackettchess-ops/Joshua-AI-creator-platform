import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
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
      <section className="mb-2">
        <p className="home-kicker">Net profit</p>
        <p className="home-figure">{money(summary.netProfit)}</p>
        <p className="mt-3 text-sm text-[var(--muted)]">All-time operating estimate</p>
      </section>
      <section className="home-ledger">
        <div>
          <p className="text-sm text-[var(--muted)]">Revenue</p>
          <p className="mt-1 font-serif text-3xl">{money(summary.revenue)}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Receivables</p>
          <p className="mt-1 font-serif text-3xl">{money(summary.receivables)}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Payables</p>
          <p className="mt-1 font-serif text-3xl">{money(summary.payables)}</p>
        </div>
      </section>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="grid gap-5">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Recent expenses</h2>
            <ul className="divide-y divide-[var(--line)]">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex items-baseline justify-between gap-3 py-3">
                  <span>
                    <span className="font-serif text-xl">{expense.vendor ?? label(expense.category)}</span>
                    <span className="mt-1 block text-sm text-[var(--muted)]">
                      {label(expense.category)} · {day(expense.incurred_on)}
                    </span>
                  </span>
                  <span className="tabular">{money(expense.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Payments</h2>
            <ul className="divide-y divide-[var(--line)]">
              {payments.map((payment, index) => (
                <li key={index} className="flex items-baseline justify-between gap-3 py-3">
                  <span>
                    <span className="font-serif text-xl">{payment.customer_name ?? "Walk-in"}</span>
                    <span className="mt-1 block text-sm text-[var(--muted)]">
                      {label(payment.method)}
                      {payment.invoice_number ? ` · ${payment.invoice_number}` : ""} · {when(payment.created_at)}
                    </span>
                  </span>
                  <span className="tabular">{money(payment.amount)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Record expense</h2>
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
