import { persistenceMode, sql } from "./db";
import { getSupabaseAdmin } from "./supabase-admin";
import type {
  Company,
  Customer,
  DashboardStats,
  Invoice,
  Order,
  OrderItem,
  Product,
} from "./types";

function num(value: unknown): number {
  return Number(value ?? 0);
}

export async function listCompanies(): Promise<Company[]> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("companies")
      .select("*")
      .order("name");
    if (error) throw new Error(error.message);
    return (data ?? []) as Company[];
  }
  return sql<Company>("select * from companies order by name");
}

export async function getCompany(id: number): Promise<Company | null> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("companies")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Company | null) ?? null;
  }
  const rows = await sql<Company>("select * from companies where id = $1", [id]);
  return rows[0] ?? null;
}

export async function createCompany(name: string): Promise<Company> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("companies")
      .insert({ name })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Company;
  }
  const rows = await sql<Company>(
    "insert into companies (name) values ($1) returning *",
    [name],
  );
  return rows[0];
}

export async function updateCompany(id: number, name: string): Promise<Company> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("companies")
      .update({ name, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Company;
  }
  const rows = await sql<Company>(
    "update companies set name = $2, updated_at = now() where id = $1 returning *",
    [id, name],
  );
  if (!rows[0]) throw new Error("Company not found");
  return rows[0];
}

export async function listProducts(companyId: number): Promise<Product[]> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("products")
      .select("*")
      .eq("company_id", companyId)
      .order("name");
    if (error) throw new Error(error.message);
    return (data ?? []) as Product[];
  }
  return sql<Product>(
    "select * from products where company_id = $1 order by name",
    [companyId],
  );
}

export async function createProduct(input: {
  companyId: number;
  name: string;
  sku: string;
  unitPrice: number;
  stockQty: number;
  lowStockThreshold: number;
}): Promise<Product> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("products")
      .insert({
        company_id: input.companyId,
        name: input.name,
        sku: input.sku,
        unit_price: input.unitPrice,
        stock_qty: input.stockQty,
        low_stock_threshold: input.lowStockThreshold,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Product;
  }
  const rows = await sql<Product>(
    `insert into products (company_id, name, sku, unit_price, stock_qty, low_stock_threshold)
     values ($1, $2, $3, $4, $5, $6) returning *`,
    [
      input.companyId,
      input.name,
      input.sku,
      input.unitPrice,
      input.stockQty,
      input.lowStockThreshold,
    ],
  );
  return rows[0];
}

export async function updateProduct(input: {
  id: number;
  companyId: number;
  name: string;
  sku: string;
  unitPrice: number;
  stockQty: number;
  lowStockThreshold: number;
}): Promise<Product> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("products")
      .update({
        name: input.name,
        sku: input.sku,
        unit_price: input.unitPrice,
        stock_qty: input.stockQty,
        low_stock_threshold: input.lowStockThreshold,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id)
      .eq("company_id", input.companyId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Product;
  }
  const rows = await sql<Product>(
    `update products
     set name = $3, sku = $4, unit_price = $5, stock_qty = $6,
         low_stock_threshold = $7, updated_at = now()
     where id = $1 and company_id = $2
     returning *`,
    [
      input.id,
      input.companyId,
      input.name,
      input.sku,
      input.unitPrice,
      input.stockQty,
      input.lowStockThreshold,
    ],
  );
  if (!rows[0]) throw new Error("Product not found");
  return rows[0];
}

export async function listCustomers(companyId: number): Promise<Customer[]> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .select("*")
      .eq("company_id", companyId)
      .order("name");
    if (error) throw new Error(error.message);
    return (data ?? []) as Customer[];
  }
  return sql<Customer>(
    "select * from customers where company_id = $1 order by name",
    [companyId],
  );
}

export async function createCustomer(input: {
  companyId: number;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
}): Promise<Customer> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .insert({
        company_id: input.companyId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        notes: input.notes,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Customer;
  }
  const rows = await sql<Customer>(
    `insert into customers (company_id, name, email, phone, notes)
     values ($1, $2, $3, $4, $5) returning *`,
    [input.companyId, input.name, input.email, input.phone, input.notes],
  );
  return rows[0];
}

export async function updateCustomer(input: {
  id: number;
  companyId: number;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
}): Promise<Customer> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .update({
        name: input.name,
        email: input.email,
        phone: input.phone,
        notes: input.notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id)
      .eq("company_id", input.companyId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Customer;
  }
  const rows = await sql<Customer>(
    `update customers
     set name = $3, email = $4, phone = $5, notes = $6, updated_at = now()
     where id = $1 and company_id = $2
     returning *`,
    [
      input.id,
      input.companyId,
      input.name,
      input.email,
      input.phone,
      input.notes,
    ],
  );
  if (!rows[0]) throw new Error("Customer not found");
  return rows[0];
}

export async function listOrders(companyId: number): Promise<Order[]> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("orders")
      .select("*, customers(name)")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Order & { customers?: { name: string } | null }>).map(
      (row) => ({
        ...row,
        customer_name: row.customers?.name ?? null,
      }),
    );
  }
  return sql<Order>(
    `select o.*, c.name as customer_name
     from orders o
     left join customers c on c.id = o.customer_id
     where o.company_id = $1
     order by o.created_at desc`,
    [companyId],
  );
}

export async function getOrder(
  companyId: number,
  orderId: number,
): Promise<{ order: Order; items: OrderItem[] } | null> {
  const orders = await listOrders(companyId);
  const order = orders.find((row) => row.id === orderId) ?? null;
  if (!order) return null;

  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("order_items")
      .select("*, products(name, sku)")
      .eq("order_id", orderId);
    if (error) throw new Error(error.message);
    const items = (
      (data ?? []) as Array<
        OrderItem & { products?: { name: string; sku: string } | null }
      >
    ).map((row) => ({
      ...row,
      product_name: row.products?.name,
      sku: row.products?.sku,
    }));
    return { order, items };
  }

  const items = await sql<OrderItem>(
    `select i.*, p.name as product_name, p.sku
     from order_items i
     join products p on p.id = i.product_id
     where i.order_id = $1
     order by i.id`,
    [orderId],
  );
  return { order, items };
}

export async function createSale(input: {
  companyId: number;
  customerId: number | null;
  items: Array<{ productId: number; quantity: number }>;
}): Promise<number> {
  const payload = input.items.map((item) => ({
    product_id: item.productId,
    quantity: item.quantity,
  }));

  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin().rpc("create_sale", {
      p_company_id: input.companyId,
      p_customer_id: input.customerId,
      p_items: payload,
    });
    if (error) throw new Error(error.message);
    return Number(data);
  }

  const rows = await sql<{ create_sale: number }>(
    "select create_sale($1, $2, $3::jsonb) as create_sale",
    [input.companyId, input.customerId, JSON.stringify(payload)],
  );
  return num(rows[0]?.create_sale);
}

export async function listInvoices(companyId: number): Promise<Invoice[]> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("invoices")
      .select("*, customers(name)")
      .eq("company_id", companyId)
      .order("issued_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (
      (data ?? []) as Array<Invoice & { customers?: { name: string } | null }>
    ).map((row) => ({
      ...row,
      customer_name: row.customers?.name ?? null,
    }));
  }
  return sql<Invoice>(
    `select i.*, c.name as customer_name
     from invoices i
     left join customers c on c.id = i.customer_id
     where i.company_id = $1
     order by i.issued_at desc`,
    [companyId],
  );
}

export async function setInvoiceStatus(input: {
  id: number;
  companyId: number;
  status: "paid" | "unpaid";
}): Promise<Invoice> {
  const paidAt = input.status === "paid" ? new Date().toISOString() : null;
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("invoices")
      .update({ status: input.status, paid_at: paidAt })
      .eq("id", input.id)
      .eq("company_id", input.companyId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Invoice;
  }
  const rows = await sql<Invoice>(
    `update invoices
     set status = $3, paid_at = $4
     where id = $1 and company_id = $2
     returning *`,
    [input.id, input.companyId, input.status, paidAt],
  );
  if (!rows[0]) throw new Error("Invoice not found");
  return rows[0];
}

export async function restockProduct(input: {
  id: number;
  companyId: number;
  quantity: number;
}): Promise<Product> {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error("Restock quantity must be a whole number greater than zero.");
  }
  if (persistenceMode() === "supabase") {
    const current = (await listProducts(input.companyId)).find(
      (product) => product.id === input.id,
    );
    if (!current) throw new Error("Product not found");
    const { data, error } = await getSupabaseAdmin()
      .from("products")
      .update({
        stock_qty: current.stock_qty + input.quantity,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id)
      .eq("company_id", input.companyId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Product;
  }
  const rows = await sql<Product>(
    `update products
     set stock_qty = stock_qty + $3, updated_at = now()
     where id = $1 and company_id = $2
     returning *`,
    [input.id, input.companyId, input.quantity],
  );
  if (!rows[0]) throw new Error("Product not found");
  await sql(
    `insert into stock_movements (company_id, product_id, quantity, reason, reference)
     values ($1, $2, $3, 'restock', $4)`,
    [input.companyId, input.id, input.quantity, `product ${input.id}`],
  );
  return rows[0];
}

export async function deleteProduct(input: {
  id: number;
  companyId: number;
}): Promise<void> {
  if (persistenceMode() === "supabase") {
    const { data: used, error: usedError } = await getSupabaseAdmin()
      .from("order_items")
      .select("id")
      .eq("product_id", input.id)
      .limit(1);
    if (usedError) throw new Error(usedError.message);
    if ((used ?? []).length > 0) {
      throw new Error("This product is on a sale and cannot be deleted.");
    }
    const { error } = await getSupabaseAdmin()
      .from("products")
      .delete()
      .eq("id", input.id)
      .eq("company_id", input.companyId);
    if (error) throw new Error(error.message);
    return;
  }
  const used = await sql<{ count: string }>(
    "select count(*)::text as count from order_items where product_id = $1",
    [input.id],
  );
  if (Number(used[0]?.count ?? 0) > 0) {
    throw new Error("This product is on a sale and cannot be deleted.");
  }
  const rows = await sql<{ id: number }>(
    "delete from products where id = $1 and company_id = $2 returning id",
    [input.id, input.companyId],
  );
  if (!rows[0]) throw new Error("Product not found");
}

export async function getCustomer(
  companyId: number,
  customerId: number,
): Promise<Customer | null> {
  if (persistenceMode() === "supabase") {
    const { data, error } = await getSupabaseAdmin()
      .from("customers")
      .select("*")
      .eq("company_id", companyId)
      .eq("id", customerId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Customer | null) ?? null;
  }
  const rows = await sql<Customer>(
    "select * from customers where company_id = $1 and id = $2",
    [companyId, customerId],
  );
  return rows[0] ?? null;
}

export async function deleteCustomer(input: {
  id: number;
  companyId: number;
}): Promise<void> {
  if (persistenceMode() === "supabase") {
    const { error } = await getSupabaseAdmin()
      .from("customers")
      .delete()
      .eq("id", input.id)
      .eq("company_id", input.companyId);
    if (error) throw new Error(error.message);
    return;
  }
  const rows = await sql<{ id: number }>(
    "delete from customers where id = $1 and company_id = $2 returning id",
    [input.id, input.companyId],
  );
  if (!rows[0]) throw new Error("Customer not found");
}

export async function listCustomerOrders(
  companyId: number,
  customerId: number,
): Promise<Order[]> {
  const orders = await listOrders(companyId);
  return orders.filter((order) => order.customer_id === customerId);
}

export async function getInvoice(
  companyId: number,
  invoiceId: number,
): Promise<{ invoice: Invoice; items: OrderItem[] } | null> {
  const invoices = await listInvoices(companyId);
  const invoice = invoices.find((row) => row.id === invoiceId) ?? null;
  if (!invoice) return null;
  const sale = await getOrder(companyId, invoice.order_id);
  return { invoice, items: sale?.items ?? [] };
}

export async function getReports(companyId: number): Promise<{
  salesCount: number;
  salesTotal: number;
  paidTotal: number;
  unpaidTotal: number;
  overdue: Invoice[];
  topProducts: Array<{ name: string; sku: string; quantity: number; revenue: number }>;
}> {
  const [orders, invoices] = await Promise.all([
    listOrders(companyId),
    listInvoices(companyId),
  ]);
  const unpaid = invoices.filter((invoice) => invoice.status === "unpaid");
  const paid = invoices.filter((invoice) => invoice.status === "paid");
  const completed = orders.filter((order) => order.status === "completed" || order.status === "delivered");

  let topProducts: Array<{
    name: string;
    sku: string;
    quantity: number;
    revenue: number;
  }> = [];

  if (persistenceMode() === "supabase") {
    const orderIds = completed.map((order) => order.id);
    if (orderIds.length > 0) {
      const { data, error } = await getSupabaseAdmin()
        .from("order_items")
        .select("quantity, unit_price, products(name, sku)")
        .in("order_id", orderIds);
      if (error) throw new Error(error.message);
      const totals = new Map<
        string,
        { name: string; sku: string; quantity: number; revenue: number }
      >();
      for (const row of data ?? []) {
        const product = Array.isArray(row.products)
          ? row.products[0]
          : row.products;
        const name = product?.name ?? "Unknown";
        const sku = product?.sku ?? "";
        const quantity = Number(row.quantity);
        const unitPrice = Number(row.unit_price);
        const key = `${name}:${sku}`;
        const current = totals.get(key) ?? {
          name,
          sku,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += quantity;
        current.revenue += quantity * unitPrice;
        totals.set(key, current);
      }
      topProducts = [...totals.values()].sort((a, b) => b.revenue - a.revenue);
    }
  } else {
    topProducts = await sql<{
      name: string;
      sku: string;
      quantity: number;
      revenue: string | number;
    }>(
      `select p.name, p.sku,
              coalesce(sum(i.quantity), 0)::int as quantity,
              coalesce(sum(i.quantity * i.unit_price), 0) as revenue
       from order_items i
       join orders o on o.id = i.order_id
       join products p on p.id = i.product_id
       where o.company_id = $1
         and o.status in ('completed', 'delivered')
       group by p.id, p.name, p.sku
       order by revenue desc`,
      [companyId],
    ).then((rows) =>
      rows.map((row) => ({
        ...row,
        quantity: Number(row.quantity),
        revenue: Number(row.revenue),
      })),
    );
  }

  return {
    salesCount: completed.length,
    salesTotal: completed.reduce((sum, order) => sum + num(order.total), 0),
    paidTotal: paid.reduce((sum, invoice) => sum + num(invoice.amount), 0),
    unpaidTotal: unpaid.reduce((sum, invoice) => sum + num(invoice.amount), 0),
    overdue: unpaid.filter(
      (invoice) =>
        invoice.due_at && new Date(invoice.due_at).getTime() < Date.now(),
    ),
    topProducts: topProducts.slice(0, 8),
  };
}

export async function getDashboard(companyId: number): Promise<DashboardStats> {
  const [products, customers, orders, invoices] = await Promise.all([
    listProducts(companyId),
    listCustomers(companyId),
    listOrders(companyId),
    listInvoices(companyId),
  ]);
  const unpaid = invoices.filter((invoice) => invoice.status === "unpaid");
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter(
    (order) => new Date(order.created_at).getTime() >= startOfToday.getTime(),
  );
  return {
    productCount: products.length,
    customerCount: customers.length,
    orderCount: orders.length,
    unpaidInvoiceCount: unpaid.length,
    unpaidTotal: unpaid.reduce((sum, invoice) => sum + num(invoice.amount), 0),
    overdueInvoiceCount: unpaid.filter(
      (invoice) =>
        invoice.due_at && new Date(invoice.due_at).getTime() < Date.now(),
    ).length,
    salesToday: todayOrders.length,
    salesTodayTotal: todayOrders.reduce(
      (sum, order) => sum + num(order.total),
      0,
    ),
    lowStock: products.filter(
      (product) => product.stock_qty <= product.low_stock_threshold,
    ),
    recentOrders: orders.slice(0, 6),
    unpaidInvoices: unpaid.slice(0, 6),
  };
}
