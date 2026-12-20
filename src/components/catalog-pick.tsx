"use client";

import { money } from "@/lib/format";

export function CatalogPick({
  products,
}: {
  products: Array<{ id: number; name: string; sku: string; stock_qty: number; unit_price: string | number }>;
}) {
  function choose(productId: number) {
    const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('select[name="product_id"]'));
    const target = selects.find((select) => select.value === "") ?? selects[0];
    if (!target) return;
    target.value = String(productId);
    target.dispatchEvent(new Event("change", { bubbles: true }));
    const row = target.closest("div");
    const quantity = row?.querySelector<HTMLInputElement>('input[name="quantity"]');
    if (quantity && Number(quantity.value) <= 0) {
      quantity.value = "1";
    }
  }

  return (
    <ul className="divide-y divide-[var(--line)] text-sm">
      {products.map((product) => (
        <li key={product.id}>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 py-3 text-left"
            onClick={() => choose(product.id)}
          >
            <span>
              <span className="block font-medium">{product.name}</span>
              <span className="text-[var(--muted)]">{product.sku} · {product.stock_qty} in stock</span>
            </span>
            <span>{money(product.unit_price)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
