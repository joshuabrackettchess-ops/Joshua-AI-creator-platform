"use client";

import { useMemo, useState } from "react";
import { ActionForm } from "./action-form";
import { Field, inputClass } from "./ui";
import { checkoutAction } from "@/lib/platform-actions";
import { money } from "@/lib/format";

type Product = {
  id: number;
  name: string;
  sku: string;
  barcode?: string | null;
  stock_qty: number;
  unit_price: string | number;
  category?: string | null;
};

function swatch(category?: string | null) {
  const key = (category ?? "").toLowerCase();
  if (key.includes("table")) return "swatch-tables";
  if (key.includes("seat")) return "swatch-seating";
  if (key.includes("stor")) return "swatch-storage";
  if (key.includes("light")) return "swatch-lighting";
  if (key.includes("bed")) return "swatch-bedroom";
  if (key.includes("textile") || key.includes("rug")) return "swatch-textiles";
  return "swatch-default";
}

type Customer = { id: number; name: string };

type Line = { productId: number; quantity: number };

export function PosRegister({
  products,
  customers,
  taxRate,
  taxName,
}: {
  products: Product[];
  customers: Customer[];
  taxRate: number;
  taxName: string;
}) {
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState("cash");

  const catalog = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return products;
    return products.filter((product) =>
      `${product.name} ${product.sku} ${product.barcode ?? ""} ${product.category ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  }, [products, query]);

  const detailed = lines.map((line) => {
    const product = products.find((item) => item.id === line.productId);
    return { ...line, product };
  });
  const subtotal = detailed.reduce(
    (sum, line) => sum + Number(line.product?.unit_price ?? 0) * line.quantity,
    0,
  );
  const taxable = Math.max(0, subtotal - discount);
  const tax = taxable * (taxRate / 100);
  const total = taxable + tax;

  function addProduct(product: Product) {
    if (product.stock_qty <= 0) return;
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: Math.min(product.stock_qty, line.quantity + 1) }
            : line,
        );
      }
      return [...current, { productId: product.id, quantity: 1 }];
    });
  }

  function scan() {
    const needle = query.trim().toLowerCase();
    if (!needle) return;
    const match = products.find(
      (product) =>
        product.sku.toLowerCase() === needle ||
        (product.barcode ?? "").toLowerCase() === needle,
    );
    if (match) {
      addProduct(match);
      setQuery("");
    }
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="card p-4">
        <Field label="Scan or search">
          <input
            className={inputClass}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                scan();
              }
            }}
            placeholder="Name, SKU, or barcode"
          />
        </Field>
        <div className="product-gallery mt-4">
          {catalog.map((product) => (
            <button
              key={product.id}
              type="button"
              className="product-tile text-left disabled:opacity-50"
              onClick={() => addProduct(product)}
              disabled={product.stock_qty <= 0}
            >
              <span className={`product-swatch ${swatch(product.category)}`}>
                <span>{product.name.slice(0, 1)}</span>
              </span>
              <span className="product-tile-body block">
                <span className="block font-serif text-xl leading-tight">{product.name}</span>
                <span className="mt-2 flex justify-between text-[12px] text-[var(--muted)]">
                  <span>
                    {product.sku} · {product.stock_qty} left
                  </span>
                  <span className="tabular text-[var(--foreground)]">{money(product.unit_price)}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="card p-4">
        <h2 className="text-sm font-semibold">Ticket</h2>
        {detailed.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Tap a product or scan a barcode to start the sale.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {detailed.map((line) => (
              <li key={line.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{line.product?.name}</p>
                  <p className="text-[12px] text-[var(--muted)]">{line.product?.sku}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-icon"
                    onClick={() =>
                      setLines((current) =>
                        current
                          .map((item) =>
                            item.productId === line.productId
                              ? { ...item, quantity: item.quantity - 1 }
                              : item,
                          )
                          .filter((item) => item.quantity > 0),
                      )
                    }
                  >
                    −
                  </button>
                  <span className="w-6 text-center tabular">{line.quantity}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-icon"
                    onClick={() => line.product && addProduct(line.product)}
                  >
                    +
                  </button>
                  <span className="w-20 text-right tabular">
                    {money(Number(line.product?.unit_price ?? 0) * line.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={checkoutAction} submitLabel={`Charge ${money(total)}`}>
          {lines.map((line) => (
            <span key={line.productId}>
              <input type="hidden" name="product_id" value={line.productId} />
              <input type="hidden" name="quantity" value={line.quantity} />
            </span>
          ))}
          <Field label="Customer">
            <select className={inputClass} name="customer_id" defaultValue="">
              <option value="">Walk-in</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </Field>
          <input type="hidden" name="channel" value="in_store" />
          <Field label="Discount">
            <input
              className={inputClass}
              name="discount"
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(event) => setDiscount(Number(event.target.value) || 0)}
            />
          </Field>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-[var(--muted)]">
              <span>Subtotal</span>
              <span className="tabular">{money(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[var(--muted)]">
              <span>
                {taxName} {taxRate.toFixed(1)}%
              </span>
              <span className="tabular">{money(tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span className="tabular">{money(total)}</span>
            </div>
          </div>
          <Field label="Payment">
            <select
              className={inputClass}
              name="method"
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="credit_card">Card</option>
              <option value="debit_card">Debit card</option>
            </select>
          </Field>
          <input type="hidden" name="payment_amount" value={total.toFixed(2)} />
          <input type="hidden" name="payment_amount_2" value="0" />
          <input type="hidden" name="complete_now" value="yes" />
        </ActionForm>
      </section>
    </div>
  );
}
