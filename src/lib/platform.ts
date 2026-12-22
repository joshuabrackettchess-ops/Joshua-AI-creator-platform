import { modulesForIndustry, type ModuleKey } from "./modules";
import { sql } from "./db";
import { createOwnerAccount } from "./auth";

function num(value: unknown): number {
  return Number(value ?? 0);
}

export type Business = {
  id: number;
  name: string;
  business_type: string | null;
  industry: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  employee_count: number;
  location_count: number;
  currency: string;
  tax_rate: string | number;
  tax_name: string;
  hours: string | null;
  setup_complete: boolean;
  theme: string;
};

export async function getBusiness(id: number): Promise<Business | null> {
  const rows = await sql<Business>("select * from companies where id = $1", [id]);
  return rows[0] ?? null;
}

export async function listEnabledModules(companyId: number): Promise<ModuleKey[]> {
  const rows = await sql<{ module_key: ModuleKey }>(
    "select module_key from company_modules where company_id = $1 and enabled = true",
    [companyId],
  );
  return rows.map((row) => row.module_key);
}

export async function setModuleEnabled(
  companyId: number,
  moduleKey: string,
  enabled: boolean,
): Promise<void> {
  await sql(
    `insert into company_modules (company_id, module_key, enabled)
     values ($1, $2, $3)
     on conflict (company_id, module_key)
     do update set enabled = excluded.enabled`,
    [companyId, moduleKey, enabled],
  );
}

export async function applyIndustryModules(
  companyId: number,
  industry: string,
): Promise<void> {
  const enabled = new Set(modulesForIndustry(industry));
  const { MODULES } = await import("./modules");
  for (const entry of MODULES) {
    await setModuleEnabled(companyId, entry.key, enabled.has(entry.key));
  }
}

export async function completeSetup(input: {
  name: string;
  businessType: string;
  industry: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string | null;
  employeeCount: number;
  locationCount: number;
  currency: string;
  taxRate: number;
  taxName: string;
  hours: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
}): Promise<number> {
  const companies = await sql<{ id: number }>(
    `insert into companies (
       name, business_type, industry, address, phone, email, logo_url,
       employee_count, location_count, currency, tax_rate, tax_name, hours, setup_complete
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true)
     returning id`,
    [
      input.name,
      input.businessType,
      input.industry,
      input.address,
      input.phone,
      input.email,
      input.logoUrl,
      input.employeeCount,
      input.locationCount,
      input.currency,
      input.taxRate,
      input.taxName,
      input.hours,
    ],
  );
  const companyId = companies[0].id;
  const locationCount = Math.max(1, input.locationCount);
  for (let i = 1; i <= locationCount; i += 1) {
    await sql(
      "insert into locations (company_id, name, kind, address) values ($1, $2, $3, $4)",
      [
        companyId,
        i === 1 ? `${input.name} main` : `${input.name} location ${i}`,
        input.industry === "warehouse" ? "warehouse" : "store",
        input.address,
      ],
    );
  }
  await applyIndustryModules(companyId, input.industry);
  await createOwnerAccount({
    companyId,
    name: input.ownerName,
    email: input.ownerEmail,
    password: input.ownerPassword,
  });
  await audit(companyId, null, "setup", "company", companyId, input.industry);
  return companyId;
}

export async function updateBusiness(
  id: number,
  patch: Partial<{
    name: string;
    industry: string;
    business_type: string;
    address: string;
    phone: string;
    email: string;
    logo_url: string;
    currency: string;
    tax_rate: number;
    tax_name: string;
    hours: string;
    theme: string;
  }>,
): Promise<void> {
  await sql(
    `update companies set
       name = coalesce($2, name),
       industry = coalesce($3, industry),
       business_type = coalesce($4, business_type),
       address = coalesce($5, address),
       phone = coalesce($6, phone),
       email = coalesce($7, email),
       logo_url = coalesce($8, logo_url),
       currency = coalesce($9, currency),
       tax_rate = coalesce($10, tax_rate),
       tax_name = coalesce($11, tax_name),
       hours = coalesce($12, hours),
       theme = coalesce($13, theme),
       updated_at = now()
     where id = $1`,
    [
      id,
      patch.name ?? null,
      patch.industry ?? null,
      patch.business_type ?? null,
      patch.address ?? null,
      patch.phone ?? null,
      patch.email ?? null,
      patch.logo_url ?? null,
      patch.currency ?? null,
      patch.tax_rate ?? null,
      patch.tax_name ?? null,
      patch.hours ?? null,
      patch.theme ?? null,
    ],
  );
  if (patch.industry) await applyIndustryModules(id, patch.industry);
}

export async function audit(
  companyId: number | null,
  userId: number | null,
  action: string,
  entity: string,
  entityId: number | null,
  detail?: string,
): Promise<void> {
  await sql(
    `insert into audit_logs (company_id, user_id, action, entity, entity_id, detail)
     values ($1, $2, $3, $4, $5, $6)`,
    [companyId, userId, action, entity, entityId, detail ?? null],
  );
}

export async function notify(
  companyId: number,
  title: string,
  body: string,
): Promise<void> {
  await sql(
    "insert into notifications (company_id, title, body) values ($1, $2, $3)",
    [companyId, title, body],
  );
}

export async function listNotifications(companyId: number) {
  return sql<{
    id: number;
    title: string;
    body: string;
    read_at: string | null;
    created_at: string;
  }>(
    "select * from notifications where company_id = $1 order by created_at desc limit 30",
    [companyId],
  );
}

export async function markNotificationsRead(companyId: number) {
  await sql(
    "update notifications set read_at = now() where company_id = $1 and read_at is null",
    [companyId],
  );
}

export async function refreshAlerts(companyId: number) {
  const low = await sql<{ name: string; stock_qty: number }>(
    `select name, stock_qty from products
     where company_id = $1 and stock_qty <= low_stock_threshold
     order by stock_qty asc limit 5`,
    [companyId],
  );
  for (const product of low) {
    const existing = await sql<{ id: number }>(
      `select id from notifications
       where company_id = $1 and title = $2 and created_at > now() - interval '2 days'`,
      [companyId, `Low stock: ${product.name}`],
    );
    if (!existing[0]) {
      await notify(
        companyId,
        `Low stock: ${product.name}`,
        `${product.stock_qty} remaining.`,
      );
    }
  }
  const overdue = await sql<{ invoice_number: string }>(
    `select invoice_number from invoices
     where company_id = $1 and status = 'unpaid' and due_at < now()`,
    [companyId],
  );
  for (const invoice of overdue) {
    const existing = await sql<{ id: number }>(
      `select id from notifications
       where company_id = $1 and title = $2 and created_at > now() - interval '1 day'`,
      [companyId, `Overdue invoice ${invoice.invoice_number}`],
    );
    if (!existing[0]) {
      await notify(
        companyId,
        `Overdue invoice ${invoice.invoice_number}`,
        "This invoice is past its due date.",
      );
    }
  }
}

export async function recordMovement(input: {
  companyId: number;
  productId: number;
  quantity: number;
  reason: string;
  reference?: string;
  locationId?: number | null;
}) {
  await sql(
    `insert into stock_movements (company_id, product_id, location_id, quantity, reason, reference)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      input.companyId,
      input.productId,
      input.locationId ?? null,
      input.quantity,
      input.reason,
      input.reference ?? null,
    ],
  );
}

export async function adjustStock(input: {
  companyId: number;
  productId: number;
  quantity: number;
  reason: string;
}) {
  const rows = await sql<{ stock_qty: number }>(
    "select stock_qty from products where id = $1 and company_id = $2",
    [input.productId, input.companyId],
  );
  if (!rows[0]) throw new Error("Product not found");
  const next = rows[0].stock_qty + input.quantity;
  if (next < 0) throw new Error("Stock cannot go below zero.");
  await sql(
    "update products set stock_qty = $3, updated_at = now() where id = $1 and company_id = $2",
    [input.productId, input.companyId, next],
  );
  await recordMovement({
    companyId: input.companyId,
    productId: input.productId,
    quantity: input.quantity,
    reason: input.reason,
  });
}

export async function checkoutSale(input: {
  companyId: number;
  customerId: number | null;
  items: Array<{ productId: number; quantity: number }>;
  discountAmount: number;
  payments: Array<{ method: string; amount: number }>;
  channel: string;
  completeNow: boolean;
}): Promise<number> {
  const business = await getBusiness(input.companyId);
  if (!business) throw new Error("Business not found");
  if (input.items.length === 0) throw new Error("Add at least one item.");

  let subtotal = 0;
  const lines: Array<{
    productId: number;
    quantity: number;
    unitPrice: number;
    name: string;
  }> = [];

  for (const item of input.items) {
    const products = await sql<{
      id: number;
      name: string;
      unit_price: string | number;
      stock_qty: number;
      item_kind: string;
    }>(
      "select id, name, unit_price, stock_qty, item_kind from products where id = $1 and company_id = $2",
      [item.productId, input.companyId],
    );
    const product = products[0];
    if (!product) throw new Error("Product not found");
    if (product.item_kind !== "service" && product.stock_qty < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }
    const unitPrice = num(product.unit_price);
    subtotal += unitPrice * item.quantity;
    lines.push({
      productId: product.id,
      quantity: item.quantity,
      unitPrice,
      name: product.name,
    });
  }

  const discount = Math.max(0, input.discountAmount);
  const taxable = Math.max(0, subtotal - discount);
  const tax = Number(((taxable * num(business.tax_rate)) / 100).toFixed(2));
  const total = Number((taxable + tax).toFixed(2));
  const paid = input.payments.reduce((sum, payment) => sum + payment.amount, 0);
  if (input.completeNow && paid + 0.001 < total) {
    throw new Error("Payments must cover the sale total.");
  }

  const status = input.completeNow ? "completed" : "pending";
  const orders = await sql<{ id: number }>(
    `insert into orders (
       company_id, customer_id, status, total, channel, order_type,
       subtotal, discount_amount, tax_amount
     ) values ($1,$2,$3,$4,$5,'sale',$6,$7,$8)
     returning id`,
    [
      input.companyId,
      input.customerId,
      status,
      total,
      input.channel,
      subtotal,
      discount,
      tax,
    ],
  );
  const orderId = orders[0].id;

  for (const line of lines) {
    await sql(
      `insert into order_items (order_id, product_id, quantity, unit_price)
       values ($1, $2, $3, $4)`,
      [orderId, line.productId, line.quantity, line.unitPrice],
    );
    if (input.completeNow) {
      await consumeForSale(input.companyId, line.productId, line.quantity, orderId);
    }
  }

  for (const payment of input.payments) {
    if (payment.amount > 0) {
      await sql(
        `insert into payments (company_id, order_id, method, amount)
         values ($1, $2, $3, $4)`,
        [input.companyId, orderId, payment.method, payment.amount],
      );
    }
  }

  const seq = await sql<{ n: string }>(
    `select coalesce(max(nullif(regexp_replace(invoice_number, '\\D', '', 'g'), '')::integer), 0)::text as n
     from invoices where company_id = $1`,
    [input.companyId],
  );
  const invoiceNumber = `INV-${String(Number(seq[0]?.n ?? 0) + 1).padStart(4, "0")}`;
  const invoices = await sql<{ id: number }>(
    `insert into invoices (
       company_id, order_id, customer_id, invoice_number, status, amount, due_at
     ) values ($1,$2,$3,$4,$5,$6, now() + interval '14 days')
     returning id`,
    [
      input.companyId,
      orderId,
      input.customerId,
      invoiceNumber,
      paid + 0.001 >= total ? "paid" : "unpaid",
      total,
    ],
  );
  if (paid + 0.001 >= total) {
    await sql("update invoices set paid_at = now() where id = $1", [
      invoices[0].id,
    ]);
  }

  if (input.customerId) {
    await sql(
      "update customers set loyalty_points = loyalty_points + $2 where id = $1",
      [input.customerId, Math.floor(total)],
    );
  }

  await audit(input.companyId, null, "checkout", "order", orderId, status);
  await notify(
    input.companyId,
    `Order #${orderId} ${status}`,
    `Total ${total.toFixed(2)}`,
  );
  return orderId;
}

async function consumeForSale(
  companyId: number,
  productId: number,
  quantity: number,
  orderId: number,
) {
  const recipes = await sql<{ id: number }>(
    "select id from recipes where company_id = $1 and product_id = $2",
    [companyId, productId],
  );
  if (recipes[0]) {
    const ingredients = await sql<{ ingredient_id: number; quantity: number }>(
      "select ingredient_id, quantity from recipe_items where recipe_id = $1",
      [recipes[0].id],
    );
    for (const ingredient of ingredients) {
      await adjustStock({
        companyId,
        productId: ingredient.ingredient_id,
        quantity: -ingredient.quantity * quantity,
        reason: `recipe for order ${orderId}`,
      });
    }
    return;
  }
  const products = await sql<{ item_kind: string }>(
    "select item_kind from products where id = $1",
    [productId],
  );
  if (products[0]?.item_kind === "service") return;
  await adjustStock({
    companyId,
    productId,
    quantity: -quantity,
    reason: `sale ${orderId}`,
  });
}

export async function updateOrderStatus(
  companyId: number,
  orderId: number,
  status: string,
) {
  const orders = await sql<{ status: string }>(
    "select status from orders where id = $1 and company_id = $2",
    [orderId, companyId],
  );
  if (!orders[0]) throw new Error("Order not found");
  if (
    orders[0].status !== "completed" &&
    (status === "completed" || status === "delivered")
  ) {
    const items = await sql<{ product_id: number; quantity: number }>(
      "select product_id, quantity from order_items where order_id = $1",
      [orderId],
    );
    for (const item of items) {
      await consumeForSale(companyId, item.product_id, item.quantity, orderId);
    }
  }
  await sql("update orders set status = $3 where id = $1 and company_id = $2", [
    orderId,
    companyId,
    status,
  ]);
  await audit(companyId, null, "status", "order", orderId, status);
}

export async function receivePurchaseOrder(companyId: number, poId: number) {
  const pos = await sql<{ status: string; supplier_id: number; total: string }>(
    "select status, supplier_id, total from purchase_orders where id = $1 and company_id = $2",
    [poId, companyId],
  );
  if (!pos[0]) throw new Error("Purchase order not found");
  if (pos[0].status === "received") throw new Error("Already received");
  const items = await sql<{ product_id: number; quantity: number }>(
    "select product_id, quantity from purchase_order_items where purchase_order_id = $1",
    [poId],
  );
  for (const item of items) {
    await adjustStock({
      companyId,
      productId: item.product_id,
      quantity: item.quantity,
      reason: `receive PO ${poId}`,
    });
  }
  await sql(
    "update purchase_orders set status = 'received' where id = $1 and company_id = $2",
    [poId, companyId],
  );
  await sql(
    "update suppliers set balance = balance + $2 where id = $1",
    [pos[0].supplier_id, num(pos[0].total)],
  );
  await audit(companyId, null, "receive", "purchase_order", poId);
}

export async function completeWorkOrder(companyId: number, workOrderId: number) {
  const rows = await sql<{ status: string }>(
    "select status from work_orders where id = $1 and company_id = $2",
    [workOrderId, companyId],
  );
  if (!rows[0]) throw new Error("Work order not found");
  if (rows[0].status === "completed") return;
  const materials = await sql<{ product_id: number; quantity: number }>(
    "select product_id, quantity from work_order_materials where work_order_id = $1",
    [workOrderId],
  );
  for (const material of materials) {
    await adjustStock({
      companyId,
      productId: material.product_id,
      quantity: -material.quantity,
      reason: `work order ${workOrderId}`,
    });
  }
  await sql(
    "update work_orders set status = 'completed' where id = $1 and company_id = $2",
    [workOrderId, companyId],
  );
}

export async function financeSummary(companyId: number) {
  const sales = await sql<{ total: string }>(
    `select coalesce(sum(total),0)::text as total from orders
     where company_id = $1 and status in ('completed','delivered')`,
    [companyId],
  );
  const cogs = await sql<{ total: string }>(
    `select coalesce(sum(i.quantity * p.cost),0)::text as total
     from order_items i
     join orders o on o.id = i.order_id
     join products p on p.id = i.product_id
     where o.company_id = $1 and o.status in ('completed','delivered')`,
    [companyId],
  );
  const expenses = await sql<{ total: string }>(
    "select coalesce(sum(amount),0)::text as total from expenses where company_id = $1",
    [companyId],
  );
  const ar = await sql<{ total: string }>(
    `select coalesce(sum(amount),0)::text as total from invoices
     where company_id = $1 and status = 'unpaid'`,
    [companyId],
  );
  const ap = await sql<{ total: string }>(
    "select coalesce(sum(balance),0)::text as total from suppliers where company_id = $1",
    [companyId],
  );
  const revenue = num(sales[0]?.total);
  const cost = num(cogs[0]?.total);
  const expenseTotal = num(expenses[0]?.total);
  return {
    revenue,
    cogs: cost,
    expenses: expenseTotal,
    grossProfit: revenue - cost,
    netProfit: revenue - cost - expenseTotal,
    receivables: num(ar[0]?.total),
    payables: num(ap[0]?.total),
  };
}

export async function salesSeries(companyId: number) {
  return sql<{ day: string; total: string }>(
    `select to_char(created_at::date, 'YYYY-MM-DD') as day,
            coalesce(sum(total),0)::text as total
     from orders
     where company_id = $1
       and status in ('completed','delivered')
       and created_at > now() - interval '14 days'
     group by created_at::date
     order by created_at::date`,
    [companyId],
  );
}

export async function inventoryValue(companyId: number) {
  const rows = await sql<{ total: string }>(
    `select coalesce(sum(stock_qty * cost),0)::text as total
     from products where company_id = $1`,
    [companyId],
  );
  return num(rows[0]?.total);
}

function localDayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftDayKey(key: string, offset: number) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function fillDailySeries(days: number, rows: Array<{ day: string; total: string }>) {
  const totals = new Map(rows.map((row) => [row.day, num(row.total)]));
  const today = localDayKey();
  const points = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = shiftDayKey(today, -offset);
    points.push({
      label: offset === 0 ? "Today" : key.slice(5),
      value: totals.get(key) ?? 0,
      incomplete: offset === 0,
    });
  }
  if (points.length > 1 && points[points.length - 1]?.value === 0) {
    return points.slice(0, -1);
  }
  return points;
}

function pctChange(current: number, previous: number) {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export async function dashboardMetrics(companyId: number, days: number, locationId: number | null) {
  const locationClause = locationId ? "and location_id = $3" : "";
  const params = locationId ? [companyId, days, locationId] : [companyId, days];
  const current = await sql<{ sales: string; revenue: string; orders: string }>(
    `select count(*)::text as sales,
            coalesce(sum(total),0)::text as revenue,
            count(*)::text as orders
     from orders
     where company_id = $1
       and status in ('completed','delivered')
       and (created_at at time zone 'America/Los_Angeles')::date
         >= ((now() at time zone 'America/Los_Angeles')::date - ($2::int - 1))
       ${locationClause}`,
    params,
  );
  const previous = await sql<{ sales: string; revenue: string }>(
    `select count(*)::text as sales, coalesce(sum(total),0)::text as revenue
     from orders
     where company_id = $1
       and status in ('completed','delivered')
       and (created_at at time zone 'America/Los_Angeles')::date
         >= ((now() at time zone 'America/Los_Angeles')::date - ($2::int * 2 - 1))
       and (created_at at time zone 'America/Los_Angeles')::date
         < ((now() at time zone 'America/Los_Angeles')::date - ($2::int - 1))
       ${locationId ? "and location_id = $3" : ""}`,
    params,
  );
  const expenses = await sql<{ total: string }>(
    `select coalesce(sum(amount),0)::text as total from expenses
     where company_id = $1 and incurred_on >= current_date - $2::int`,
    [companyId, days],
  );
  const prevExpenses = await sql<{ total: string }>(
    `select coalesce(sum(amount),0)::text as total from expenses
     where company_id = $1
       and incurred_on >= current_date - ($2::int * 2)
       and incurred_on < current_date - $2::int`,
    [companyId, days],
  );
  const series = await sql<{ day: string; total: string }>(
    `select to_char((created_at at time zone 'America/Los_Angeles')::date, 'YYYY-MM-DD') as day,
            coalesce(sum(total),0)::text as total
     from orders
     where company_id = $1
       and status in ('completed','delivered')
       and (created_at at time zone 'America/Los_Angeles')::date
         >= ((now() at time zone 'America/Los_Angeles')::date - ($2::int - 1))
       ${locationClause}
     group by 1
     order by 1`,
    params,
  );
  const expenseSeries = await sql<{ day: string; total: string }>(
    `select to_char(incurred_on, 'YYYY-MM-DD') as day, coalesce(sum(amount),0)::text as total
     from expenses
     where company_id = $1 and incurred_on >= current_date - $2::int
     group by incurred_on
     order by incurred_on`,
    [companyId, days],
  );
  const topProducts = await sql<{ name: string; quantity: string }>(
    `select p.name, coalesce(sum(i.quantity),0)::text as quantity
     from order_items i
     join orders o on o.id = i.order_id
     join products p on p.id = i.product_id
     where o.company_id = $1
       and o.status in ('completed','delivered')
       and (o.created_at at time zone 'America/Los_Angeles')::date
         >= ((now() at time zone 'America/Los_Angeles')::date - ($2::int - 1))
     group by p.name
     order by sum(i.quantity) desc
     limit 6`,
    [companyId, days],
  );
  const pending = await sql<{ count: string }>(
    `select count(*)::text as count from orders
     where company_id = $1 and status in ('new','processing','pending','ready')`,
    [companyId],
  );
  const customers = await sql<{ count: string }>(
    "select count(*)::text as count from customers where company_id = $1",
    [companyId],
  );
  const employees = await sql<{ count: string }>(
    "select count(*)::text as count from time_entries where company_id = $1 and clock_out is null",
    [companyId],
  );
  const revenue = num(current[0]?.revenue);
  const expenseTotal = num(expenses[0]?.total);
  const prevRevenue = num(previous[0]?.revenue);
  const prevExpenseTotal = num(prevExpenses[0]?.total);
  return {
    revenue,
    expenses: expenseTotal,
    orders: num(current[0]?.orders),
    customers: num(customers[0]?.count),
    pending: num(pending[0]?.count),
    onClock: num(employees[0]?.count),
    previousRevenue: prevRevenue,
    previousOrders: num(previous[0]?.sales),
    averageSale: num(current[0]?.orders) ? revenue / num(current[0]?.orders) : 0,
    periodProfit: revenue - expenseTotal,
    revenueDelta: pctChange(revenue, prevRevenue),
    expenseDelta: pctChange(expenseTotal, prevExpenseTotal),
    orderDelta: pctChange(num(current[0]?.sales), num(previous[0]?.sales)),
    series: fillDailySeries(days, series),
    expenseSeries: fillDailySeries(days, expenseSeries),
    topProducts: topProducts.map((row) => ({ label: row.name, value: num(row.quantity) })),
  };
}

export async function globalSearch(companyId: number, query: string) {
  const needle = `%${query.trim()}%`;
  if (!query.trim()) {
    return { products: [], customers: [], orders: [], invoices: [] };
  }
  const [products, customers, orders, invoices] = await Promise.all([
    sql<{ id: number; name: string; sku: string }>(
      `select id, name, sku from products
       where company_id = $1 and (name ilike $2 or sku ilike $2 or coalesce(barcode,'') ilike $2)
       order by name limit 8`,
      [companyId, needle],
    ),
    sql<{ id: number; name: string; email: string | null }>(
      `select id, name, email from customers
       where company_id = $1 and (name ilike $2 or coalesce(email,'') ilike $2 or coalesce(phone,'') ilike $2)
       order by name limit 8`,
      [companyId, needle],
    ),
    sql<{ id: number; status: string; total: string; customer_name: string | null; created_at: string }>(
      `select distinct o.id, o.status, o.total::text, c.name as customer_name, o.created_at::text
       from orders o
       left join customers c on c.id = o.customer_id
       left join order_items i on i.order_id = o.id
       left join products p on p.id = i.product_id
       where o.company_id = $1
         and (
           cast(o.id as text) like $2
           or lower(o.status) like lower($2)
           or lower(coalesce(c.name, '')) like lower($2)
           or lower(coalesce(p.name, '')) like lower($2)
           or lower(coalesce(p.sku, '')) like lower($2)
         )
       order by o.id desc limit 8`,
      [companyId, needle],
    ),
    sql<{ id: number; invoice_number: string; status: string }>(
      `select distinct i.id, i.invoice_number, i.status
       from invoices i
       left join customers c on c.id = i.customer_id
       left join order_items oi on oi.order_id = i.order_id
       left join products p on p.id = oi.product_id
       where i.company_id = $1
         and (
           lower(i.invoice_number) like lower($2)
           or lower(i.status) like lower($2)
           or lower(coalesce(c.name, '')) like lower($2)
           or lower(coalesce(p.name, '')) like lower($2)
           or lower(coalesce(p.sku, '')) like lower($2)
         )
       order by i.id desc limit 8`,
      [companyId, needle],
    ),
  ]);
  return { products, customers, orders, invoices };
}
