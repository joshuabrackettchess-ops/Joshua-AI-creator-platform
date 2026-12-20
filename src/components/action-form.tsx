"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/actions";
import { Banner, PrimaryButton } from "./ui";

export function ActionForm({
  action,
  children,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      {state?.error ? <Banner tone="error">{state.error}</Banner> : null}
      {state?.ok ? <Banner tone="ok">{state.ok}</Banner> : null}
      {children}
      <PrimaryButton type="submit" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </PrimaryButton>
    </form>
  );
}
