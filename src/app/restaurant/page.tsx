import { ActionForm } from "@/components/action-form";
import { ClosedRoom, roomIsOpen } from "@/components/closed-room";
import { Field, PageHeader, Panel, inputClass } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { sql } from "@/lib/db";
import { createRecipeAction, createTableAction } from "@/lib/platform-actions";
import { listProducts } from "@/lib/store";

export default async function RestaurantPage() {
  if (!(await roomIsOpen("restaurant"))) {
    return <ClosedRoom title="Restaurant" />;
  }

  const companyId = await requireCompanyId();
  const [products, recipes, tables] = await Promise.all([
    listProducts(companyId),
    sql<{ id: number; name: string; product_id: number }>(
      "select id, name, product_id from recipes where company_id = $1",
      [companyId],
    ),
    sql<{ id: number; name: string; seats: number; status: string }>(
      "select id, name, seats, status from dining_tables where company_id = $1",
      [companyId],
    ),
  ]);
  const recipeItems = await sql<{ recipe_id: number; quantity: number; name: string }>(
    `select r.recipe_id, r.quantity, p.name
     from recipe_items r join products p on p.id = r.ingredient_id`,
  );

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Restaurant"
        description="Menus use inventory items. Completing a sale deducts recipe ingredients."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Recipe</h2>
          <ActionForm action={createRecipeAction} submitLabel="Save recipe line">
            <Field label="Recipe name"><input className={inputClass} name="name" required /></Field>
            <Field label="Menu item">
              <select className={inputClass} name="product_id">
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </Field>
            <Field label="Ingredient">
              <select className={inputClass} name="ingredient_id">
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </Field>
            <Field label="Quantity"><input className={inputClass} name="quantity" type="number" min="1" defaultValue={1} /></Field>
          </ActionForm>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-serif text-2xl">Tables</h2>
          <ActionForm action={createTableAction} submitLabel="Add table">
            <Field label="Name"><input className={inputClass} name="name" required /></Field>
            <Field label="Seats"><input className={inputClass} name="seats" type="number" min="1" defaultValue={2} /></Field>
          </ActionForm>
          <ul className="mt-4 space-y-2 text-sm">
            {tables.length === 0 ? <li className="text-[var(--muted)]">No tables yet.</li> : null}
            {tables.map((table) => (
              <li key={table.id}>{table.name} · {table.seats} seats · {table.status}</li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel className="mt-4">
        <h2 className="mb-3 font-serif text-2xl">Kitchen tickets</h2>
        {recipes.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Save a recipe to see the ingredients a ticket will use.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                {recipe.name}: {recipeItems.filter((item) => item.recipe_id === recipe.id).map((item) => `${item.quantity} ${item.name}`).join(", ")}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
