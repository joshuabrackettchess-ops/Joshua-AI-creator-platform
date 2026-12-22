import Link from "next/link";
import { PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { getBusiness } from "@/lib/platform";

export default async function CompaniesPage() {
  const companyId = await requireCompanyId();
  const company = await getBusiness(companyId);

  return (
    <>
      <PageHeader
        eyebrow="Company"
        title="This house"
        description="The signed-in company, with its rooms, tax, and hours kept in settings."
        action={
          <Link href="/settings" className="btn btn-secondary">
            Open settings
          </Link>
        }
      />
      <Panel>
        <p className="home-kicker">Signed in</p>
        <h2 className="mt-2 font-serif text-4xl">{company?.name ?? "Company"}</h2>
        <p className="mt-3 max-w-xl text-[15px] leading-6 text-[var(--muted)]">
          {[company?.address, company?.phone, company?.email].filter(Boolean).join(" · ") || "Add the address and contact details in settings."}
        </p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-[var(--muted)]">Industry</dt>
            <dd className="mt-1 font-serif text-2xl capitalize">{company?.industry?.replaceAll("_", " ") ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">Hours</dt>
            <dd className="mt-1 font-serif text-2xl">{company?.hours || "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">Tax</dt>
            <dd className="mt-1 font-serif text-2xl">
              {company ? `${company.tax_name} ${Number(company.tax_rate)}%` : "—"}
            </dd>
          </div>
        </dl>
      </Panel>
    </>
  );
}
