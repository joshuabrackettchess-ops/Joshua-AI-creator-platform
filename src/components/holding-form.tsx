"use client";

import { useActionState } from "react";
import { addHolding, type ActionState } from "@/lib/actions";
import { CRYPTO_CATALOG } from "@/lib/crypto-catalog";
import { Banner } from "@/components/ui";

const inputClass =
  "w-full rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";

export function HoldingForm() {
  const [state, formAction, pending] = useActionState(addHolding, {} as ActionState);

  return (
    <form action={formAction} className="grid gap-3 md:grid-cols-[1fr_140px_auto]">
      {state.error ? (
        <div className="md:col-span-3">
          <Banner tone="error">{state.error}</Banner>
        </div>
      ) : null}
      {state.message ? (
        <div className="md:col-span-3">
          <Banner tone="ok">{state.message}</Banner>
        </div>
      ) : null}
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Cryptocurrency</span>
        <select className={inputClass} name="asset_id" required defaultValue="btc">
          {CRYPTO_CATALOG.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.name} ({asset.symbol})
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Quantity</span>
        <input
          className={inputClass}
          name="quantity"
          type="number"
          min="0"
          step="any"
          required
        />
      </label>
      <div className="flex items-end">
        <button
          className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
          disabled={pending}
        >
          {pending ? "Saving…" : "Add or update"}
        </button>
      </div>
    </form>
  );
}
