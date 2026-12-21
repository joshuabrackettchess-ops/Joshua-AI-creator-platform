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
  await fillCedarOperations();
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
  if (existingUser[0]) {
    const company = await sql<{ id: number }>(
      "select company_id as id from users where email = 'owner@cedarandco.test' limit 1",
    );
    if (company[0]) await enrichCedarCatalog(company[0].id);
    return;
  }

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
  await enrichCedarCatalog(companyId);
}

async function enrichCedarCatalog(companyId: number) {
  const extras = [
    ["Marble Coffee Table", "CD-510", 749, 6, 2, 310, "Tables", "White marble top on an oak plinth."],
    ["Leather Lounge Chair", "CD-520", 1180, 4, 2, 520, "Seating", "Full-grain leather with a walnut frame."],
    ["Oak Bed Frame", "CD-610", 1540, 3, 1, 690, "Bedroom", "Solid oak frame, queen size."],
    ["Wool Area Rug", "CD-710", 620, 7, 2, 240, "Textiles", "Hand-finished wool rug, 8 by 10."],
    ["Ceramic Table Lamp", "CD-450", 168, 9, 3, 54, "Lighting", "Glazed ceramic base with a linen shade."],
    ["Walnut Sideboard", "CD-340", 1290, 4, 1, 610, "Storage", "Four-door walnut sideboard with brass pulls."],
  ] as const;

  for (const [name, sku, price, stock, low, cost, category, description] of extras) {
    await sql(
      `insert into products (
         company_id, name, sku, unit_price, stock_qty, low_stock_threshold, cost, category, brand, description, barcode
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,'Cedar & Co.',$9,$10)
       on conflict (company_id, sku) do update
         set description = coalesce(products.description, excluded.description),
             barcode = coalesce(products.barcode, excluded.barcode),
             category = coalesce(products.category, excluded.category)`,
      [companyId, name, sku, price, stock, low, cost, category, description, `8400${sku.replace("-", "")}`],
    );
  }

  await sql(
    `update products
     set description = coalesce(description, name || ' from the Cedar showroom collection.'),
         barcode = coalesce(barcode, '8400' || replace(sku, '-', '')),
         brand = coalesce(brand, 'Cedar & Co.')
     where company_id = $1`,
    [companyId],
  );

  const customers = [
    ["Elena Voss", "elena@example.com", "555-0142", "Prefers white-glove delivery"],
    ["Marcus Reid", "marcus@example.com", "555-0177", "Repeat showroom client"],
    ["The Alden Hotel", "design@alden.example", "555-0190", "Hospitality account"],
    ["Northline Interiors", "studio@northline.example", "555-0133", "Trade pricing"],
  ] as const;
  for (const [name, email, phone, notes] of customers) {
    const found = await sql<{ id: number }>(
      "select id from customers where company_id = $1 and email = $2 limit 1",
      [companyId, email],
    );
    if (!found[0]) {
      await sql(
        "insert into customers (company_id, name, email, phone, notes) values ($1,$2,$3,$4,$5)",
        [companyId, name, email, phone, notes],
      );
    }
  }
}

async function fillCedarOperations() {
  const company = await sql<{ id: number }>(
    "select id from companies where name = 'Cedar & Co. Furniture' limit 1",
  );
  const companyId = company[0]?.id;
  if (!companyId) return;

  const orders = await sql<{ count: string }>(
    "select count(*)::text as count from orders where company_id = $1",
    [companyId],
  );
  if (Number(orders[0]?.count ?? 0) > 0) return;

  const location = await sql<{ id: number }>(
    "select id from locations where company_id = $1 order by id limit 1",
    [companyId],
  );
  const locationId = location[0]?.id ?? null;

  const staff = [
    ["Luis Ortega", "manager", "555-0102", "luis@cedarandco.test", 32],
    ["Hannah Brooks", "cashier", "555-0103", "hannah@cedarandco.test", 24],
    ["Devon Clarke", "warehouse", "555-0104", "devon@cedarandco.test", 26],
    ["Amelia Cho", "sales", "555-0105", "amelia@cedarandco.test", 28],
  ] as const;
  for (const [name, role, phone, email, rate] of staff) {
    const found = await sql<{ id: number }>(
      "select id from employees where company_id = $1 and email = $2 limit 1",
      [companyId, email],
    );
    if (!found[0]) {
      await sql(
        `insert into employees (company_id, name, role, phone, email, hourly_rate)
         values ($1,$2,$3,$4,$5,$6)`,
        [companyId, name, role, phone, email, rate],
      );
    }
  }

  const onClock = await sql<{ id: number }>(
    "select id from employees where company_id = $1 and email in ('luis@cedarandco.test','hannah@cedarandco.test')",
    [companyId],
  );
  for (const employee of onClock) {
    await sql(
      "insert into time_entries (company_id, employee_id, clock_in) values ($1,$2, now() - interval '3 hours')",
      [companyId, employee.id],
    );
  }

  const suppliers = [
    ["Willamette Hardwoods", "Owen Hale", "owen@willamette.example", "555-0201", 1840],
    ["Atelier Textile", "Mina Shah", "mina@atelier.example", "555-0202", 960],
    ["Harbor Lighting", "Chris Adeyemi", "chris@harbor.example", "555-0203", 420],
  ] as const;
  const supplierIds: number[] = [];
  for (const [name, contact, email, phone, balance] of suppliers) {
    const created = await sql<{ id: number }>(
      `insert into suppliers (company_id, name, contact_name, email, phone, balance)
       values ($1,$2,$3,$4,$5,$6) returning id`,
      [companyId, name, contact, email, phone, balance],
    );
    supplierIds.push(created[0].id);
  }

  const products = await sql<{ id: number; sku: string; unit_price: string; cost: string }>(
    "select id, sku, unit_price::text, cost::text from products where company_id = $1",
    [companyId],
  );
  const bySku = new Map(products.map((product) => [product.sku, product]));
  const customers = await sql<{ id: number; name: string }>(
    "select id, name from customers where company_id = $1 order by id",
    [companyId],
  );

  const catalog = ["CD-100", "CD-210", "CD-330", "CD-440", "CD-510", "CD-520", "CD-610", "CD-710", "CD-450", "CD-340"];
  for (let day = 27; day >= 0; day -= 1) {
    const salesToday = day % 5 === 0 ? 3 : day % 2 === 0 ? 2 : 1;
    for (let sale = 0; sale < salesToday; sale += 1) {
      const sku = catalog[(day + sale) % catalog.length];
      const product = bySku.get(sku);
      const customer = customers[(day + sale) % customers.length];
      if (!product || !customer) continue;
      const quantity = sku === "CD-440" || sku === "CD-450" ? 2 : 1;
      const unit = Number(product.unit_price);
      const subtotal = unit * quantity;
      const tax = Math.round(subtotal * 0.085 * 100) / 100;
      const total = Math.round((subtotal + tax) * 100) / 100;
      const status = day === 0 && sale === 0 ? "processing" : "completed";
      const order = await sql<{ id: number }>(
        `insert into orders (
           company_id, customer_id, status, total, location_id, channel, order_type,
           subtotal, discount_amount, tax_amount, created_at
         ) values ($1,$2,$3,$4,$5,$6,'sale',$7,0,$8, now() - ($9::int * interval '1 day') - ($10::int * interval '2 hours'))
         returning id`,
        [
          companyId,
          customer.id,
          status,
          total,
          locationId,
          sale === 1 ? "online" : "in_store",
          subtotal,
          tax,
          day,
          sale + 1,
        ],
      );
      await sql(
        "insert into order_items (order_id, product_id, quantity, unit_price) values ($1,$2,$3,$4)",
        [order[0].id, product.id, quantity, unit],
      );
      if (status === "completed") {
        const invoice = await sql<{ id: number }>(
          `insert into invoices (
             company_id, order_id, customer_id, invoice_number, status, amount, issued_at, paid_at, due_at
           ) values ($1,$2,$3,$4,$5,$6, now() - ($7::int * interval '1 day'), $8, now() - ($7::int * interval '1 day') + interval '14 days')
           returning id`,
          [
            companyId,
            order[0].id,
            customer.id,
            `INV-${String(order[0].id).padStart(4, "0")}`,
            day < 3 && sale === 0 ? "unpaid" : "paid",
            total,
            day,
            day < 3 && sale === 0 ? null : new Date().toISOString(),
          ],
        );
        if (!(day < 3 && sale === 0)) {
          await sql(
            `insert into payments (company_id, order_id, invoice_id, method, amount, created_at)
             values ($1,$2,$3,$4,$5, now() - ($6::int * interval '1 day') - ($7::int * interval '47 minutes'))`,
            [companyId, order[0].id, invoice[0].id, sale === 1 ? "card" : "cash", total, day, sale + 2],
          );
        }
      }
    }
  }

  const expenses = [
    [27, "Rent", "Market Street Holdings", 4200],
    [20, "Freight", "Willamette Hardwoods", 640],
    [14, "Payroll", "Cedar payroll", 8600],
    [12, "Marketing", "Portland Design Week", 980],
    [7, "Utilities", "Pacific Power", 310],
    [3, "Freight", "Harbor Lighting", 185],
    [1, "Supplies", "Showroom care", 146],
  ] as const;
  for (const [daysAgo, category, vendor, amount] of expenses) {
    await sql(
      `insert into expenses (company_id, category, vendor, amount, incurred_on, notes)
       values ($1,$2,$3,$4, current_date - $5::int, $6)`,
      [companyId, category, vendor, amount, daysAgo, `${category} for the showroom`],
    );
  }

  const table = bySku.get("CD-100");
  if (table && supplierIds[0]) {
    const po = await sql<{ id: number }>(
      `insert into purchase_orders (company_id, supplier_id, location_id, status, expected_on, total)
       values ($1,$2,$3,'ordered', current_date + 4, 1680) returning id`,
      [companyId, supplierIds[0], locationId],
    );
    await sql(
      "insert into purchase_order_items (purchase_order_id, product_id, quantity, unit_cost) values ($1,$2,4,420)",
      [po[0].id, table.id],
    );
  }

  await sql(
    `insert into notifications (company_id, title, body) values
     ($1, 'Low stock', 'Brass Floor Lamp is below the showroom threshold.'),
     ($1, 'Delivery window', 'The Alden Hotel order is being prepared for delivery.'),
     ($1, 'Receiving', 'A hardwood purchase order is due in four days.')`,
    [companyId],
  );
}
