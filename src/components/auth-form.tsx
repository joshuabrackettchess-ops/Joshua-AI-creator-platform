"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/actions";
import { Banner } from "@/components/ui";

const inputClass =
  "w-full rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";

export function AuthForm({
  action,
  mode,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "signin" | "signup";
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-3">
      {state.error ? <Banner tone="error">{state.error}</Banner> : null}
      {state.message ? <Banner tone="ok">{state.message}</Banner> : null}
      {mode === "signup" ? (
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">Display name</span>
          <input className={inputClass} name="display_name" maxLength={80} />
        </label>
      ) : null}
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Email</span>
        <input
          className={inputClass}
          type="email"
          name="email"
          autoComplete="email"
          required
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Password</span>
        <input
          className={inputClass}
          type="password"
          name="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          minLength={8}
          required
        />
      </label>
      <button
        className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
        disabled={pending}
      >
        {pending ? "Working…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
