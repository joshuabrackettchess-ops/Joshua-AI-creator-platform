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

export async function getDashboard(companyId: number): Promise<DashboardStats> {
  const [products, customers, orders, invoices] = await Promise.all([
    listProducts(companyId),
    listCustomers(companyId),
    listOrders(companyId),
    listInvoices(companyId),
  ]);
  const unpaid = invoices.filter((invoice) => invoice.status === "unpaid");
  return {
    productCount: products.length,
    customerCount: customers.length,
    orderCount: orders.length,
    unpaidInvoiceCount: unpaid.length,
    unpaidTotal: unpaid.reduce((sum, invoice) => sum + num(invoice.amount), 0),
    lowStock: products.filter(
      (product) => product.stock_qty <= product.low_stock_threshold,
    ),
    recentOrders: orders.slice(0, 6),
  };
}
