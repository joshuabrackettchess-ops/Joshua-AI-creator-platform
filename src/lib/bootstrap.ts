import { hashPassword } from "./password";
import { modulesForIndustry } from "./modules";
import { rawSql as sql } from "./db";

export async function bootstrapPlatform(): Promise<void> {
  const companies = await sql<{
    id: number;
    name: string;
    industry: string | null;
  }>("select id, name, industry from companies");

  for (const company of companies) {
    const industry = company.industry || "retail";
    const locations = await sql<{ id: number }>(
      "select id from locations where company_id = $1 limit 1",
      [company.id],
    );
    if (!locations[0]) {
      await sql(
        "insert into locations (company_id, name, kind) values ($1, $2, 'store')",
        [company.id, `${company.name} main`],
      );
    }

    const modules = await sql<{ module_key: string }>(
      "select module_key from company_modules where company_id = $1",
      [company.id],
    );
    if (modules.length === 0) {
      for (const key of modulesForIndustry(industry)) {
        await sql(
          `insert into company_modules (company_id, module_key, enabled)
           values ($1, $2, true)
           on conflict do nothing`,
          [company.id, key],
        );
      }
    }

    const units = await sql<{ id: number }>(
      "select id from units where company_id = $1 limit 1",
      [company.id],
    );
    if (!units[0]) {
      for (const name of [
        "each",
        "box",
        "case",
        "pallet",
        "pound",
        "ounce",
        "kilogram",
        "liter",
        "gallon",
        "meter",
        "foot",
      ]) {
        await sql(
          "insert into units (company_id, name) values ($1, $2) on conflict do nothing",
          [company.id, name],
        );
      }
    }
  }

  const demoCompany =
    companies.find((company) => company.name === "Northwind Market") ??
    companies[0];
  if (!demoCompany) return;

  const existingDemo = await sql<{ id: number; company_id: number }>(
    "select id, company_id from users where email = 'owner@northwind.local' limit 1",
  );
  if (existingDemo[0]) {
    if (existingDemo[0].company_id !== demoCompany.id) {
      await sql("update users set company_id = $2 where id = $1", [
        existingDemo[0].id,
        demoCompany.id,
      ]);
      await sql("update employees set company_id = $2 where user_id = $1", [
        existingDemo[0].id,
        demoCompany.id,
      ]);
    }
    return;
  }

  const passwordHash = hashPassword("northwind-demo");
  const created = await sql<{ id: number }>(
    `insert into users (company_id, name, email, password_hash, role)
     values ($1, 'Northwind Owner', 'owner@northwind.local', $2, 'owner')
     returning id`,
    [demoCompany.id, passwordHash],
  );
  await sql(
    `insert into employees (company_id, user_id, name, role, email)
     values ($1, $2, 'Northwind Owner', 'owner', 'owner@northwind.local')`,
    [demoCompany.id, created[0].id],
  );
}
