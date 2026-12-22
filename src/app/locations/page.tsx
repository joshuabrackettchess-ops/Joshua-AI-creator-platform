import { ActionForm } from "@/components/action-form";
import { EmptyState, Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { label } from "@/lib/format";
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
  const stock = await sql<{ location_id: number | null; skus: string; units: string }>(
    `select location_id, count(*)::text as skus, coalesce(sum(stock_qty),0)::text as units
     from products where company_id = $1
     group by location_id`,
    [companyId],
  );
  const unassigned = stock.find((row) => row.location_id == null);

  return (
    <>
      <PageHeader
        eyebrow="Buying"
        title="Locations"
        description="Stores, warehouses, bins, and where stock sits."
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Locations and bins</h2>
          {unassigned ? (
            <p className="mb-3 text-[13px] text-[var(--muted)]">
              {unassigned.skus} products and {unassigned.units} units are not assigned to a location yet.
            </p>
          ) : null}
          {locations.length === 0 ? (
            <EmptyState title="No locations yet" body="Add the store or warehouse where stock is kept." />
          ) : (
            <ul className="space-y-3 text-sm">
              {locations.map((location) => {
                const counts = stock.find((row) => row.location_id === location.id);
                return (
                  <li key={location.id} className="border-b border-[var(--line)] py-4 last:border-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif text-2xl">{location.name}</p>
                        <p className="mt-1 text-[var(--muted)]">
                          {label(location.kind)} · {location.address ?? "No address"}
                        </p>
                      </div>
                      <p className="font-serif text-2xl tabular">
                        {counts ? counts.units : "0"}
                        <span className="mt-1 block text-right text-sm font-sans text-[var(--muted)]">
                          {counts ? `${counts.skus} SKUs` : "No stock"}
                        </span>
                      </p>
                    </div>
                    <p className="mt-2 text-[var(--muted)]">
                      {bins
                        .filter((bin) => bin.location_id === location.id)
                        .map((bin) => bin.label)
                        .join(" · ") || "No bins yet"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <div className="grid gap-4">
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Move stock</h2>
            <ActionForm action={transferStockAction} submitLabel="Move stock">
              <Field label="Product">
                <select className={inputClass} name="product_id">
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Destination">
                <select className={inputClass} name="location_id">
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </select>
              </Field>
            </ActionForm>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-serif text-2xl">Add location</h2>
            <ActionForm action={createLocationAction} submitLabel="Add location">
              <Field label="Name">
                <input className={inputClass} name="name" required />
              </Field>
              <Field label="Kind">
                <select className={inputClass} name="kind" defaultValue="store">
                  <option value="store">Store</option>
                  <option value="warehouse">Warehouse</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="office">Office</option>
                </select>
              </Field>
              <Field label="Address">
                <input className={inputClass} name="address" />
              </Field>
              <Field label="Aisle">
                <input className={inputClass} name="aisle" />
              </Field>
              <Field label="Shelf">
                <input className={inputClass} name="shelf" />
              </Field>
              <Field label="Bin">
                <input className={inputClass} name="bin" />
              </Field>
              <Field label="Bin label">
                <input className={inputClass} name="bin_label" />
              </Field>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
