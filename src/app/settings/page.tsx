import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { INDUSTRIES, INDUSTRY_LABELS, MODULES } from "@/lib/modules";
import {
  addCustomFieldAction,
  addUnitAction,
  saveSettingsAction,
  toggleModuleAction,
} from "@/lib/platform-actions";
import { getBusiness, listEnabledModules } from "@/lib/platform";
import { when } from "@/lib/format";

export default async function SettingsPage() {
  const companyId = await requireCompanyId();
  const business = await getBusiness(companyId);
  const enabled = new Set(await listEnabledModules(companyId));
  const units = await sql<{ name: string }>("select name from units where company_id = $1 order by name", [companyId]);
  const fields = await sql<{ entity: string; name: string; field_type: string }>(
    "select entity, name, field_type from custom_fields where company_id = $1",
    [companyId],
  );
  const audit = await sql<{ action: string; entity: string; created_at: string }>(
    "select action, entity, created_at from audit_logs where company_id = $1 order by id desc limit 12",
    [companyId],
  );

  return (
    <>
      <PageHeader
        eyebrow="Company"
        title={business?.name ?? "Settings"}
        description="Industry, rooms, tax, theme, units, and the record of changes."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-serif text-2xl">Company</h2>
          <ActionForm action={saveSettingsAction} submitLabel="Save settings">
            <Field label="Business name"><input className={inputClass} name="name" defaultValue={business?.name} /></Field>
            <Field label="Business type"><input className={inputClass} name="business_type" defaultValue={business?.business_type ?? ""} /></Field>
            <Field label="Industry">
              <select className={inputClass} name="industry" defaultValue={business?.industry ?? "retail"}>
                {INDUSTRIES.map((industry) => <option key={industry} value={industry}>{INDUSTRY_LABELS[industry]}</option>)}
              </select>
            </Field>
            <Field label="Address"><input className={inputClass} name="address" defaultValue={business?.address ?? ""} /></Field>
            <Field label="Phone"><input className={inputClass} name="phone" defaultValue={business?.phone ?? ""} /></Field>
            <Field label="Email"><input className={inputClass} name="email" defaultValue={business?.email ?? ""} /></Field>
            <Field label="Logo URL"><input className={inputClass} name="logo_url" defaultValue={business?.logo_url ?? ""} /></Field>
            <Field label="Currency"><input className={inputClass} name="currency" defaultValue={business?.currency ?? "USD"} /></Field>
            <Field label="Tax name"><input className={inputClass} name="tax_name" defaultValue={business?.tax_name ?? "Sales tax"} /></Field>
            <Field label="Tax rate %"><input className={inputClass} name="tax_rate" type="number" step="0.01" defaultValue={Number(business?.tax_rate ?? 0)} /></Field>
            <Field label="Hours"><input className={inputClass} name="hours" defaultValue={business?.hours ?? ""} /></Field>
            <Field label="Theme">
              <select className={inputClass} name="theme" defaultValue={business?.theme ?? "light"}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </Field>
          </ActionForm>
        </Panel>
        <div className="space-y-5">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Rooms</h2>
            <ul className="divide-y divide-[var(--line)]">
              {MODULES.map((module) => (
                <li key={module.key} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="font-serif text-xl">{module.label}</span>
                    <span className="mt-1 block text-sm text-[var(--muted)]">
                      {enabled.has(module.key) ? "Open" : "Closed"}
                    </span>
                  </span>
                  <form action={toggleModuleAction}>
                    <input type="hidden" name="module_key" value={module.key} />
                    <input type="hidden" name="enabled" value={enabled.has(module.key) ? "false" : "true"} />
                    <button className="btn btn-secondary">
                      {enabled.has(module.key) ? "Close" : "Open"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Units</h2>
            <p className="mb-3 text-sm text-[var(--muted)]">{units.length ? units.map((unit) => unit.name).join(", ") : "No units yet."}</p>
            <ActionForm action={addUnitAction} submitLabel="Add unit">
              <Field label="Custom unit"><input className={inputClass} name="name" required /></Field>
            </ActionForm>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Custom fields</h2>
            <ul className="mb-3 text-sm">{fields.map((field) => <li key={`${field.entity}-${field.name}`}>{field.entity}: {field.name}</li>)}</ul>
            <ActionForm action={addCustomFieldAction} submitLabel="Add field">
              <Field label="Entity"><input className={inputClass} name="entity" defaultValue="customer" /></Field>
              <Field label="Name"><input className={inputClass} name="name" required /></Field>
            </ActionForm>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Audit log</h2>
            <ul className="divide-y divide-[var(--line)] text-sm">
              {audit.length === 0 ? <li className="py-3 text-[var(--muted)]">No changes recorded yet.</li> : null}
              {audit.map((row, index) => (
                <li key={index} className="flex justify-between gap-3 py-3">
                  <span className="capitalize">{row.action} {row.entity}</span>
                  <span className="text-[var(--muted)]">{when(row.created_at)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
