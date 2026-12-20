"use client";

import { useMemo, useState } from "react";
import { ActionForm } from "./action-form";
import { Field, inputClass } from "./ui";
import { createSaleAction } from "@/lib/actions";
import { money } from "@/lib/format";
import type { Customer, Product } from "@/lib/types";

type Line = { productId: string; quantity: string };

export function SaleForm({
  products,
  customers,
}: {
  products: Product[];
  customers: Customer[];
}) {
  const [lines, setLines] = useState<Line[]>([{ productId: "", quantity: "1" }]);
  const total = useMemo(() => {
    return lines.reduce((sum, line) => {
      const product = products.find((item) => String(item.id) === line.productId);
      const qty = Number(line.quantity);
      if (!product || !Number.isFinite(qty)) return sum;
      return sum + Number(product.unit_price) * qty;
    }, 0);
  }, [lines, products]);

  return (
    <ActionForm action={createSaleAction} submitLabel="Complete sale">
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
      <div className="space-y-3">
        {lines.map((line, index) => (
          <div key={index} className="grid gap-3 md:grid-cols-[1fr_120px_auto]">
            <Field label="Product">
              <select
                className={inputClass}
                name="product_id"
                value={line.productId}
                onChange={(event) => {
                  const next = [...lines];
                  next[index] = { ...line, productId: event.target.value };
                  setLines(next);
                }}
                required
              >
                <option value="">Select a product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} · {product.stock_qty} in stock ·{" "}
                    {money(product.unit_price)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Qty">
              <input
                className={inputClass}
                name="quantity"
                type="number"
                min="1"
                step="1"
                value={line.quantity}
                onChange={(event) => {
                  const next = [...lines];
                  next[index] = { ...line, quantity: event.target.value };
                  setLines(next);
                }}
                required
              />
            </Field>
            <button
              type="button"
              className="self-end rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
              onClick={() => setLines(lines.filter((_, i) => i !== index))}
              disabled={lines.length === 1}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
        onClick={() => setLines([...lines, { productId: "", quantity: "1" }])}
      >
        Add line
      </button>
      <p className="text-sm font-medium">Estimated total: {money(total)}</p>
    </ActionForm>
  );
}
