"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COMPANY_COOKIE, readCompanyCookie } from "./company-cookie";
import {
  createCompany,
  createCustomer,
  createProduct,
  createSale,
  deleteCustomer,
  deleteProduct,
  getCompany,
  listCompanies,
  restockProduct,
  setInvoiceStatus,
  updateCompany,
  updateCustomer,
  updateProduct,
} from "./store";

export type ActionState = { error?: string; ok?: string } | null;

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function optional(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value === "" ? null : value;
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function requireCompanyId(): Promise<number> {
  const { getSessionUser } = await import("./auth");
  const user = await getSessionUser();
  if (user) return user.company_id;
  const companies = await listCompanies();
  const cookieId = await readCompanyCookie();
  if (cookieId && companies.some((company) => company.id === cookieId)) {
    return cookieId;
  }
  if (companies[0]) return companies[0].id;
  throw new Error("Create a company to get started.");
}

export async function selectCompany(formData: FormData) {
  const id = Number(text(formData, "company_id"));
  const company = await getCompany(id);
  if (!company) return;
  const store = await cookies();
  store.set(COMPANY_COOKIE, String(company.id), { path: "/" });
  refresh();
}

export async function createCompanyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const name = text(formData, "name");
    if (!name) return { error: "Company name is required." };
    const company = await createCompany(name);
    const store = await cookies();
    store.set(COMPANY_COOKIE, String(company.id), { path: "/" });
    refresh();
    return { ok: "Company created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create company." };
  }
}

export async function updateCompanyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = Number(text(formData, "id"));
    const name = text(formData, "name");
    if (!name) return { error: "Company name is required." };
    await updateCompany(id, name);
    refresh();
    return { ok: "Company updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update company." };
  }
}

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const name = text(formData, "name");
    const sku = text(formData, "sku");
    const unitPrice = Number(text(formData, "unit_price"));
    const stockQty = Number(text(formData, "stock_qty"));
    const lowStockThreshold = Number(text(formData, "low_stock_threshold"));
    if (!name || !sku) return { error: "Name and SKU are required." };
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return { error: "Enter a valid price." };
    }
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      return { error: "Stock must be a whole number of zero or more." };
    }
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      return { error: "Low-stock threshold must be a whole number of zero or more." };
    }
    await createProduct({
      companyId,
      name,
      sku,
      unitPrice,
      stockQty,
      lowStockThreshold,
    });
    refresh();
    return { ok: "Product added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add product." };
  }
}

export async function updateProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const id = Number(text(formData, "id"));
    const name = text(formData, "name");
    const sku = text(formData, "sku");
    const unitPrice = Number(text(formData, "unit_price"));
    const stockQty = Number(text(formData, "stock_qty"));
    const lowStockThreshold = Number(text(formData, "low_stock_threshold"));
    if (!name || !sku) return { error: "Name and SKU are required." };
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return { error: "Enter a valid price." };
    }
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      return { error: "Stock must be a whole number of zero or more." };
    }
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      return { error: "Low-stock threshold must be a whole number of zero or more." };
    }
    await updateProduct({
      id,
      companyId,
      name,
      sku,
      unitPrice,
      stockQty,
      lowStockThreshold,
    });
    refresh();
    return { ok: "Product updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update product." };
  }
}

export async function createCustomerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const name = text(formData, "name");
    if (!name) return { error: "Customer name is required." };
    await createCustomer({
      companyId,
      name,
      email: optional(formData, "email"),
      phone: optional(formData, "phone"),
      notes: optional(formData, "notes"),
    });
    refresh();
    return { ok: "Customer added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add customer." };
  }
}

export async function updateCustomerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const id = Number(text(formData, "id"));
    const name = text(formData, "name");
    if (!name) return { error: "Customer name is required." };
    await updateCustomer({
      id,
      companyId,
      name,
      email: optional(formData, "email"),
      phone: optional(formData, "phone"),
      notes: optional(formData, "notes"),
    });
    refresh();
    return { ok: "Customer updated." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not update customer.",
    };
  }
}

export async function createSaleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const customerRaw = text(formData, "customer_id");
    const customerId = customerRaw ? Number(customerRaw) : null;
    const productIds = formData.getAll("product_id").map((value) => Number(value));
    const quantities = formData.getAll("quantity").map((value) => Number(value));
    const items = productIds
      .map((productId, index) => ({
        productId,
        quantity: quantities[index] ?? 0,
      }))
      .filter((item) => item.productId && item.quantity > 0);
    if (items.length === 0) {
      return { error: "Add at least one product with a quantity." };
    }
    const orderId = await createSale({ companyId, customerId, items });
    refresh();
    redirect(`/sales/${orderId}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { error: error instanceof Error ? error.message : "Could not record sale." };
  }
}

export async function setInvoiceStatusAction(formData: FormData) {
  const companyId = await requireCompanyId();
  const id = Number(text(formData, "id"));
  const status = text(formData, "status") === "paid" ? "paid" : "unpaid";
  await setInvoiceStatus({ id, companyId, status });
  refresh();
}

export async function restockProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const id = Number(text(formData, "id"));
    const quantity = Number(text(formData, "quantity"));
    await restockProduct({ id, companyId, quantity });
    refresh();
    return { ok: "Stock updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not restock." };
  }
}

export async function deleteProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const id = Number(text(formData, "id"));
    await deleteProduct({ id, companyId });
    refresh();
    return { ok: "Product deleted." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not delete product.",
    };
  }
}

export async function deleteCustomerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await requireCompanyId();
    const id = Number(text(formData, "id"));
    await deleteCustomer({ id, companyId });
    refresh();
    redirect("/customers");
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return {
      error: error instanceof Error ? error.message : "Could not delete customer.",
    };
  }
}
