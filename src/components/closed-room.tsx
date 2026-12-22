import Link from "next/link";
import { PageHeader, Panel } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import type { ModuleKey } from "@/lib/modules";
import { listEnabledModules } from "@/lib/platform";

export async function roomIsOpen(module: ModuleKey) {
  const companyId = await requireCompanyId();
  const enabled = await listEnabledModules(companyId);
  return enabled.includes(module);
}

export function ClosedRoom({ title }: { title: string }) {
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title={title}
        description="This room is closed for the company that is signed in."
      />
      <Panel>
        <p className="max-w-xl text-[15px] leading-6 text-[var(--muted)]">
          Open it from Settings if this company needs the room. Until then the rest of the house stays as it is.
        </p>
        <Link href="/settings" className="btn btn-secondary mt-5">
          Open settings
        </Link>
      </Panel>
    </>
  );
}
