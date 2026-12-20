import type { PGlite } from "@electric-sql/pglite";

export async function seedDemoData(db: PGlite): Promise<void> {
  await db.exec(`
    create table if not exists app_meta (
      key text primary key,
      value text not null
    )
  `);

  await db.transaction(async (tx) => {
    const claimed = await tx.query<{ key: string }>(
      `insert into app_meta (key, value)
       values ('demo_seed', 'pending')
       on conflict (key) do nothing
       returning key`,
    );
    if (claimed.rows.length === 0) return;

    const existing = await tx.query<{ count: string }>(
      "select count(*)::text as count from companies",
    );
    if (Number(existing.rows[0]?.count ?? 0) > 0) {
      await tx.query(
        "update app_meta set value = 'skipped' where key = 'demo_seed'",
      );
      return;
    }

    const companies = await tx.query<{ id: number }>(
      "insert into companies (name) values ($1) returning id",
      ["Northwind Market"],
    );
    const companyId = companies.rows[0].id;

    await tx.query(
      `insert into products (company_id, name, sku, unit_price, stock_qty, low_stock_threshold)
       values
         ($1, 'House Blend Coffee', 'HB-12', 14.50, 24, 6),
         ($1, 'Ceramic Mug', 'MG-04', 12.00, 4, 5),
         ($1, 'Canvas Tote', 'TT-01', 18.00, 11, 4),
         ($1, 'Oat Milk, 32 oz', 'OM-32', 4.25, 2, 8)`,
      [companyId],
    );

    await tx.query(
      `insert into customers (company_id, name, email, phone, notes)
       values
         ($1, 'Ada Chen', 'ada@example.com', '555-0142', 'Prefers email receipts'),
         ($1, 'Luis Ortega', 'luis@example.com', '555-0198', null),
         ($1, 'Walk-in guest', null, null, 'Counter sales')`,
      [companyId],
    );

    await tx.query(
      "update app_meta set value = 'done' where key = 'demo_seed'",
    );
  });
}
