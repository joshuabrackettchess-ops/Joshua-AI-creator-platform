export type Company = {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: number;
  company_id: number;
  name: string;
  sku: string;
  barcode?: string | null;
  unit_price: string | number;
  stock_qty: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
};

export type Customer = {
  id: number;
  company_id: number;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Order = {
  id: number;
  company_id: number;
  customer_id: number | null;
  status: string;
  total: string | number;
  created_at: string;
  customer_name?: string | null;
};

export type OrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: string | number;
  product_name?: string;
  sku?: string;
};

export type Invoice = {
  id: number;
  company_id: number;
  order_id: number;
  customer_id: number | null;
  invoice_number: string;
  status: "unpaid" | "paid";
  amount: string | number;
  issued_at: string;
  due_at: string | null;
  paid_at: string | null;
  customer_name?: string | null;
};

export type DashboardStats = {
  productCount: number;
  customerCount: number;
  orderCount: number;
  unpaidInvoiceCount: number;
  unpaidTotal: number;
  overdueInvoiceCount: number;
  salesToday: number;
  salesTodayTotal: number;
  lowStock: Product[];
  recentOrders: Order[];
  unpaidInvoices: Invoice[];
};

export type PersistenceMode = "local" | "postgres" | "supabase";
