import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { INDUSTRIES, INDUSTRY_LABELS } from "@/lib/modules";
import { setupAction } from "@/lib/platform-actions";

function SetupFields() {
  return (
    <ActionForm action={setupAction} submitLabel="Create business">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Business name">
          <input className={inputClass} name="name" required />
        </Field>
        <Field label="Business type">
          <input className={inputClass} name="business_type" placeholder="Store, shop, firm..." required />
        </Field>
        <Field label="Industry">
          <select className={inputClass} name="industry" defaultValue="retail">
            {INDUSTRIES.map((industry) => (
              <option key={industry} value={industry}>
                {INDUSTRY_LABELS[industry]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Currency">
          <input className={inputClass} name="currency" defaultValue="USD" />
        </Field>
        <Field label="Address">
          <input className={inputClass} name="address" />
        </Field>
        <Field label="Phone">
          <input className={inputClass} name="phone" />
        </Field>
        <Field label="Email">
          <input className={inputClass} name="email" type="email" />
        </Field>
        <Field label="Logo URL">
          <input className={inputClass} name="logo_url" />
        </Field>
        <Field label="Employees">
          <input className={inputClass} name="employee_count" type="number" min="1" defaultValue={1} />
        </Field>
        <Field label="Locations">
          <input className={inputClass} name="location_count" type="number" min="1" defaultValue={1} />
        </Field>
        <Field label="Tax name">
          <input className={inputClass} name="tax_name" defaultValue="Sales tax" />
        </Field>
        <Field label="Tax rate %">
          <input className={inputClass} name="tax_rate" type="number" min="0" step="0.01" defaultValue={0} />
        </Field>
        <Field label="Business hours">
          <input className={inputClass} name="hours" placeholder="Mon-Fri 9-6" />
        </Field>
        <Field label="Owner name">
          <input className={inputClass} name="owner_name" required />
        </Field>
        <Field label="Owner email">
          <input className={inputClass} name="owner_email" type="email" required />
        </Field>
        <Field label="Owner password">
          <input className={inputClass} name="owner_password" type="password" required />
        </Field>
      </div>
    </ActionForm>
  );
}

export default async function SetupPage() {
  const user = await getSessionUser();
  if (user) {
    return (
      <>
        <PageHeader
          eyebrow="Company"
          title="Start another company"
          description="Create a separate house with its own rooms, stock, and owner sign-in."
        />
        <Panel className="max-w-3xl">
          <SetupFields />
        </Panel>
      </>
    );
  }

  return (
    <div className="login-atelier">
      <div className="login-atelier-copy">
        <p className="home-kicker">Business OS</p>
        <h1>Set up the company.</h1>
        <p>Choose the industry and the rooms it needs. You can change modules later.</p>
        <p className="mt-6">
          <Link href="/login" className="underline">
            Back to sign in
          </Link>
        </p>
      </div>
      <div className="login-card setup-card">
        <p className="home-kicker">New company</p>
        <h2 className="font-serif text-4xl">Start setup</h2>
        <div className="mt-5">
          <SetupFields />
        </div>
      </div>
    </div>
  );
}
