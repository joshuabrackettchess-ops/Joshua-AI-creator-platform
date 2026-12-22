"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COMPANY_COOKIE } from "./company-cookie";
import { LOCATION_COOKIE } from "./location-cookie";
import { getSessionUser, login, logout } from "./auth";
import { hashPassword } from "./password";
import { sql } from "./db";
import {
  adjustStock,
  applyIndustryModules,
  audit,
  checkoutSale,
  completeSetup,
  completeWorkOrder,
  receivePurchaseOrder,
  updateBusiness,
  updateOrderStatus,
} from "./platform";
import type { ActionState } from "./actions";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await login(text(formData, "email"), text(formData, "password"));
    const store = await cookies();
    store.set(COMPANY_COOKIE, String(user.company_id), { path: "/" });
    redirect("/");
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { error: error instanceof Error ? error.message : "Could not sign in." };
  }
}

export async function demoLoginAction(formData: FormData) {
  const account = text(formData, "account");
  const credentials =
    account === "northwind"
      ? { email: "owner@northwind.local", password: "northwind-demo" }
      : { email: "owner@cedarandco.test", password: "cedar-demo" };
  const user = await login(credentials.email, credentials.password);
  const store = await cookies();
  store.set(COMPANY_COOKIE, String(user.company_id), { path: "/" });
  redirect("/");
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function setupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const companyId = await completeSetup({
      name: text(formData, "name"),
      businessType: text(formData, "business_type"),
      industry: text(formData, "industry") || "other",
      address: text(formData, "address"),
      phone: text(formData, "phone"),
      email: text(formData, "email"),
      logoUrl: text(formData, "logo_url") || null,
      employeeCount: Number(text(formData, "employee_count") || 1),
      locationCount: Number(text(formData, "location_count") || 1),
      currency: text(formData, "currency") || "USD",
      taxRate: Number(text(formData, "tax_rate") || 0),
      taxName: text(formData, "tax_name") || "Sales tax",
      hours: text(formData, "hours"),
      ownerName: text(formData, "owner_name"),
      ownerEmail: text(formData, "owner_email"),
      ownerPassword: text(formData, "owner_password"),
    });
    const user = await login(
      text(formData, "owner_email"),
      text(formData, "owner_password"),
    );
    const store = await cookies();
    store.set(COMPANY_COOKIE, String(companyId), { path: "/" });
    void user;
    redirect("/");
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { error: error instanceof Error ? error.message : "Could not finish setup." };
  }
}

export async function checkoutAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const productIds = formData.getAll("product_id").map(Number);
    const quantities = formData.getAll("quantity").map(Number);
    const items = productIds
      .map((productId, index) => ({
        productId,
        quantity: quantities[index] ?? 0,
      }))
      .filter((item) => item.productId && item.quantity > 0);
    const orderId = await checkoutSale({
      companyId: user.company_id,
      customerId: text(formData, "customer_id")
        ? Number(text(formData, "customer_id"))
        : null,
      items,
      discountAmount: Number(text(formData, "discount") || 0),
      payments: [
        {
          method: text(formData, "method") || "cash",
          amount: Number(text(formData, "payment_amount") || 0),
        },
        {
          method: text(formData, "method_2") || "card",
          amount: Number(text(formData, "payment_amount_2") || 0),
        },
      ].filter((payment) => payment.amount > 0),
      channel: text(formData, "channel") || "in_store",
      completeNow: text(formData, "complete_now") !== "no",
    });
    refresh();
    redirect(`/orders/${orderId}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { error: error instanceof Error ? error.message : "Checkout failed." };
  }
}

export async function orderStatusAction(formData: FormData) {
  const user = await requireUser();
  await updateOrderStatus(
    user.company_id,
    Number(text(formData, "id")),
    text(formData, "status"),
  );
  refresh();
}

export async function adjustStockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await adjustStock({
      companyId: user.company_id,
      productId: Number(text(formData, "id")),
      quantity: Number(text(formData, "quantity")),
      reason: text(formData, "reason") || "adjustment",
    });
    refresh();
    return { ok: "Stock adjusted." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not adjust stock." };
  }
}

export async function saveProductDetailsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql(
      `update products set
         barcode = $3, description = $4, category = $5, brand = $6,
         cost = $7, unit = $8, item_kind = $9, expires_on = $10,
         lot_number = $11, variation = $12, image_url = $13, updated_at = now()
       where id = $1 and company_id = $2`,
      [
        Number(text(formData, "id")),
        user.company_id,
        text(formData, "barcode") || null,
        text(formData, "description") || null,
        text(formData, "category") || null,
        text(formData, "brand") || null,
        Number(text(formData, "cost") || 0),
        text(formData, "unit") || "each",
        text(formData, "item_kind") || "product",
        text(formData, "expires_on") || null,
        text(formData, "lot_number") || null,
        text(formData, "variation") || null,
        text(formData, "image_url") || null,
      ],
    );
    refresh();
    return { ok: "Product details saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save product." };
  }
}

export async function createSupplierAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql(
      `insert into suppliers (company_id, name, contact_name, email, phone, notes)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        user.company_id,
        text(formData, "name"),
        text(formData, "contact_name") || null,
        text(formData, "email") || null,
        text(formData, "phone") || null,
        text(formData, "notes") || null,
      ],
    );
    refresh();
    return { ok: "Supplier added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add supplier." };
  }
}

export async function createPurchaseOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const supplierId = Number(text(formData, "supplier_id"));
    const productId = Number(text(formData, "product_id"));
    const quantity = Number(text(formData, "quantity"));
    const unitCost = Number(text(formData, "unit_cost") || 0);
    const total = quantity * unitCost;
    const pos = await sql<{ id: number }>(
      `insert into purchase_orders (company_id, supplier_id, status, expected_on, total)
       values ($1,$2,'ordered',$3,$4) returning id`,
      [user.company_id, supplierId, text(formData, "expected_on") || null, total],
    );
    await sql(
      `insert into purchase_order_items (purchase_order_id, product_id, quantity, unit_cost)
       values ($1,$2,$3,$4)`,
      [pos[0].id, productId, quantity, unitCost],
    );
    refresh();
    return { ok: "Purchase order created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create purchase order." };
  }
}

export async function receivePurchaseOrderAction(formData: FormData) {
  const user = await requireUser();
  await receivePurchaseOrder(user.company_id, Number(text(formData, "id")));
  refresh();
}

export async function createEmployeeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const email = text(formData, "email");
    const password = text(formData, "password");
    let userId: number | null = null;
    if (email && password) {
      const created = await sql<{ id: number }>(
        `insert into users (company_id, name, email, password_hash, role)
         values ($1,$2,$3,$4,$5) returning id`,
        [
          user.company_id,
          text(formData, "name"),
          email,
          hashPassword(password),
          text(formData, "role") || "cashier",
        ],
      );
      userId = created[0].id;
    }
    await sql(
      `insert into employees (company_id, user_id, name, role, phone, email, hourly_rate)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        user.company_id,
        userId,
        text(formData, "name"),
        text(formData, "role") || "cashier",
        text(formData, "phone") || null,
        email || null,
        Number(text(formData, "hourly_rate") || 0),
      ],
    );
    refresh();
    return { ok: "Employee added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add employee." };
  }
}

export async function clockAction(formData: FormData) {
  const user = await requireUser();
  const employeeId = Number(text(formData, "employee_id"));
  const open = await sql<{ id: number }>(
    `select id from time_entries
     where company_id = $1 and employee_id = $2 and clock_out is null
     order by id desc limit 1`,
    [user.company_id, employeeId],
  );
  if (open[0]) {
    await sql("update time_entries set clock_out = now() where id = $1", [open[0].id]);
  } else {
    await sql(
      "insert into time_entries (company_id, employee_id) values ($1,$2)",
      [user.company_id, employeeId],
    );
  }
  refresh();
}

export async function createExpenseAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql(
      `insert into expenses (company_id, category, vendor, amount, incurred_on, notes)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        user.company_id,
        text(formData, "category"),
        text(formData, "vendor") || null,
        Number(text(formData, "amount") || 0),
        text(formData, "incurred_on") || new Date().toISOString().slice(0, 10),
        text(formData, "notes") || null,
      ],
    );
    refresh();
    return { ok: "Expense recorded." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not record expense." };
  }
}

export async function createLocationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const locations = await sql<{ id: number }>(
      `insert into locations (company_id, name, kind, address)
       values ($1,$2,$3,$4) returning id`,
      [
        user.company_id,
        text(formData, "name"),
        text(formData, "kind") || "store",
        text(formData, "address") || null,
      ],
    );
    if (text(formData, "bin_label")) {
      await sql(
        `insert into storage_bins (company_id, location_id, aisle, shelf, bin, label)
         values ($1,$2,$3,$4,$5,$6)`,
        [
          user.company_id,
          locations[0].id,
          text(formData, "aisle") || null,
          text(formData, "shelf") || null,
          text(formData, "bin") || null,
          text(formData, "bin_label"),
        ],
      );
    }
    refresh();
    return { ok: "Location saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save location." };
  }
}

export async function transferStockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await adjustStock({
      companyId: user.company_id,
      productId: Number(text(formData, "product_id")),
      quantity: 0,
      reason: `transfer to location ${text(formData, "location_id")}`,
    });
    await sql(
      "update products set location_id = $3, updated_at = now() where id = $1 and company_id = $2",
      [
        Number(text(formData, "product_id")),
        user.company_id,
        Number(text(formData, "location_id")),
      ],
    );
    refresh();
    return { ok: "Stock location updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not transfer stock." };
  }
}

export async function saveSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await updateBusiness(user.company_id, {
      name: text(formData, "name"),
      industry: text(formData, "industry"),
      business_type: text(formData, "business_type"),
      address: text(formData, "address"),
      phone: text(formData, "phone"),
      email: text(formData, "email"),
      logo_url: text(formData, "logo_url"),
      currency: text(formData, "currency"),
      tax_rate: Number(text(formData, "tax_rate") || 0),
      tax_name: text(formData, "tax_name"),
      hours: text(formData, "hours"),
      theme: text(formData, "theme") || "light",
    });
    refresh();
    return { ok: "Settings saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save settings." };
  }
}

export async function toggleModuleAction(formData: FormData) {
  const user = await requireUser();
  const { setModuleEnabled } = await import("./platform");
  await setModuleEnabled(
    user.company_id,
    text(formData, "module_key"),
    text(formData, "enabled") === "true",
  );
  refresh();
}

export async function applyIndustryAction(formData: FormData) {
  const user = await requireUser();
  await applyIndustryModules(user.company_id, text(formData, "industry"));
  refresh();
}

export async function createRecipeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const recipes = await sql<{ id: number }>(
      `insert into recipes (company_id, product_id, name)
       values ($1,$2,$3)
       on conflict (company_id, product_id) do update set name = excluded.name
       returning id`,
      [user.company_id, Number(text(formData, "product_id")), text(formData, "name")],
    );
    await sql(
      "insert into recipe_items (recipe_id, ingredient_id, quantity) values ($1,$2,$3)",
      [
        recipes[0].id,
        Number(text(formData, "ingredient_id")),
        Number(text(formData, "quantity")),
      ],
    );
    refresh();
    return { ok: "Recipe saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save recipe." };
  }
}

export async function createTableAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql(
      "insert into dining_tables (company_id, name, seats) values ($1,$2,$3)",
      [user.company_id, text(formData, "name"), Number(text(formData, "seats") || 2)],
    );
    refresh();
    return { ok: "Table added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add table." };
  }
}

export async function createWorkOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const orders = await sql<{ id: number }>(
      `insert into work_orders (company_id, title, kind, customer_id, assignee, notes)
       values ($1,$2,$3,$4,$5,$6) returning id`,
      [
        user.company_id,
        text(formData, "title"),
        text(formData, "kind") || "service",
        text(formData, "customer_id") ? Number(text(formData, "customer_id")) : null,
        text(formData, "assignee") || null,
        text(formData, "notes") || null,
      ],
    );
    if (text(formData, "product_id") && Number(text(formData, "quantity")) > 0) {
      await sql(
        `insert into work_order_materials (work_order_id, product_id, quantity)
         values ($1,$2,$3)`,
        [
          orders[0].id,
          Number(text(formData, "product_id")),
          Number(text(formData, "quantity")),
        ],
      );
    }
    refresh();
    return { ok: "Work order created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create work order." };
  }
}

export async function completeWorkOrderAction(formData: FormData) {
  const user = await requireUser();
  await completeWorkOrder(user.company_id, Number(text(formData, "id")));
  refresh();
}

export async function addCustomFieldAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql(
      `insert into custom_fields (company_id, entity, name, field_type)
       values ($1,$2,$3,$4)`,
      [
        user.company_id,
        text(formData, "entity"),
        text(formData, "name"),
        text(formData, "field_type") || "text",
      ],
    );
    await audit(user.company_id, user.id, "create", "custom_field", null, text(formData, "name"));
    refresh();
    return { ok: "Custom field added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add custom field." };
  }
}

export async function addUnitAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    await sql("insert into units (company_id, name) values ($1,$2)", [
      user.company_id,
      text(formData, "name"),
    ]);
    refresh();
    return { ok: "Unit added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add unit." };
  }
}

export async function setLocationAction(formData: FormData) {
  await requireUser();
  const store = await cookies();
  const value = text(formData, "location_id") || "all";
  store.set(LOCATION_COOKIE, value, { path: "/", sameSite: "lax" });
  refresh();
}

export async function setCompanyAction(formData: FormData) {
  const user = await requireUser();
  const companyId = Number(text(formData, "company_id"));
  if (!Number.isInteger(companyId) || companyId !== user.company_id) {
    return;
  }
  const store = await cookies();
  store.set(COMPANY_COOKIE, String(companyId), { path: "/", sameSite: "lax" });
  refresh();
}
