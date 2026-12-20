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
  if (demoCompany) {
    await ensureOwner({
      companyId: demoCompany.id,
      name: "Northwind Owner",
      email: "owner@northwind.local",
      password: "northwind-demo",
    });
  }

  await ensureTestBusiness();
}

async function ensureOwner(input: {
  companyId: number;
  name: string;
  email: string;
  password: string;
}) {
  const existing = await sql<{ id: number; company_id: number }>(
    "select id, company_id from users where email = $1 limit 1",
    [input.email],
  );
  if (existing[0]) {
    if (existing[0].company_id !== input.companyId) {
      await sql("update users set company_id = $2 where id = $1", [
        existing[0].id,
        input.companyId,
      ]);
      await sql("update employees set company_id = $2 where user_id = $1", [
        existing[0].id,
        input.companyId,
      ]);
    }
    return;
  }

  const created = await sql<{ id: number }>(
    `insert into users (company_id, name, email, password_hash, role)
     values ($1, $2, $3, $4, 'owner')
     returning id`,
    [input.companyId, input.name, input.email, hashPassword(input.password)],
  );
  await sql(
    `insert into employees (company_id, user_id, name, role, email)
     values ($1, $2, $3, 'owner', $4)`,
    [input.companyId, created[0].id, input.name, input.email],
  );
}

async function ensureTestBusiness() {
  const existingUser = await sql<{ id: number }>(
    "select id from users where email = 'owner@cedarandco.test' limit 1",
  );
  if (existingUser[0]) return;

  const existingCompany = await sql<{ id: number }>(
    "select id from companies where name = 'Cedar & Co. Furniture' limit 1",
  );
  let companyId = existingCompany[0]?.id;
  if (!companyId) {
    const created = await sql<{ id: number }>(
      `insert into companies (
         name, business_type, industry, address, phone, email,
         employee_count, location_count, currency, tax_rate, tax_name, hours, setup_complete
       ) values (
         'Cedar & Co. Furniture', 'Furniture store', 'furniture',
         '418 Market Street, Portland, OR', '555-0188', 'hello@cedarandco.test',
         6, 1, 'USD', 8.5, 'Sales tax', 'Mon-Sat 10-7', true
       ) returning id`,
    );
    companyId = created[0].id;
    await sql(
      "insert into locations (company_id, name, kind, address) values ($1, 'Cedar showroom', 'store', '418 Market Street, Portland, OR')",
      [companyId],
    );
    for (const key of modulesForIndustry("furniture")) {
      await sql(
        `insert into company_modules (company_id, module_key, enabled)
         values ($1, $2, true)
         on conflict do nothing`,
        [companyId, key],
      );
    }
    await sql(
      `insert into products (company_id, name, sku, unit_price, stock_qty, low_stock_threshold, cost, category, brand)
       values
         ($1, 'Oak Dining Table', 'CD-100', 899.00, 8, 2, 420.00, 'Tables', 'Cedar & Co.'),
         ($1, 'Linen Sofa', 'CD-210', 1299.00, 5, 2, 640.00, 'Seating', 'Cedar & Co.'),
         ($1, 'Walnut Bookshelf', 'CD-330', 449.00, 11, 3, 190.00, 'Storage', 'Cedar & Co.'),
         ($1, 'Brass Floor Lamp', 'CD-440', 189.00, 2, 4, 72.00, 'Lighting', 'Cedar & Co.')`,
      [companyId],
    );
    await sql(
      `insert into customers (company_id, name, email, phone, notes)
       values
         ($1, 'Jordan Hale', 'jordan@example.com', '555-0114', 'Asked about delivery'),
         ($1, 'Priya Shah', 'priya@example.com', '555-0160', 'Trade account')`,
      [companyId],
    );
  }

  await ensureOwner({
    companyId,
    name: "Maya Chen",
    email: "owner@cedarandco.test",
    password: "cedar-demo",
  });
}
