import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { createLocationAction, transferStockAction } from "@/lib/platform-actions";
import { listProducts } from "@/lib/store";

export default async function LocationsPage() {
  const companyId = await requireCompanyId();
  const [locations, bins, products] = await Promise.all([
    sql<{ id: number; name: string; kind: string; address: string | null }>(
      "select id, name, kind, address from locations where company_id = $1 order by name",
      [companyId],
    ),
    sql<{ label: string; location_id: number }>(
      "select label, location_id from storage_bins where company_id = $1",
      [companyId],
    ),
    listProducts(companyId),
  ]);

  return (
    <>
      <PageHeader eyebrow="Supply chain" title="Warehouse" description="Manage stores, warehouses, bins, and stock location." />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Panel>
          <h2 className="mb-3 font-medium">Locations and bins</h2>
          <ul className="space-y-3 text-sm">
            {locations.map((location) => (
              <li key={location.id} className="rounded-[10px] border border-[var(--line)] px-3 py-3">
                <p className="font-medium">{location.name}</p>
                <p className="text-[var(--muted)]">{location.kind} · {location.address ?? "No address"}</p>
                <p className="mt-2 text-[var(--muted)]">
                  {bins.filter((bin) => bin.location_id === location.id).map((bin) => bin.label).join(" · ") || "No bins yet"}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid gap-4">
        <Panel>
          <h2 className="mb-3 font-medium">Transfer stock</h2>
          <ActionForm action={transferStockAction} submitLabel="Transfer">
            <Field label="Product">
              <select className={inputClass} name="product_id">
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </Field>
            <Field label="Location">
              <select className={inputClass} name="location_id">
                {locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
              </select>
            </Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-medium">Add location</h2>
          <ActionForm action={createLocationAction} submitLabel="Add location">
            <Field label="Name"><input className={inputClass} name="name" required /></Field>
            <Field label="Kind">
              <select className={inputClass} name="kind" defaultValue="store">
                <option value="store">Store</option>
                <option value="warehouse">Warehouse</option>
                <option value="kitchen">Kitchen</option>
                <option value="office">Office</option>
              </select>
            </Field>
            <Field label="Address"><input className={inputClass} name="address" /></Field>
            <Field label="Aisle"><input className={inputClass} name="aisle" /></Field>
            <Field label="Shelf"><input className={inputClass} name="shelf" /></Field>
            <Field label="Bin"><input className={inputClass} name="bin" /></Field>
            <Field label="Bin label"><input className={inputClass} name="bin_label" /></Field>
          </ActionForm>
        </Panel>
        </div>
      </div>
    </>
  );
}
