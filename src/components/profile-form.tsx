"use client";

import { useActionState } from "react";
import { updateProfile, type ActionState } from "@/lib/actions";
import { Banner } from "@/components/ui";

const inputClass =
  "w-full rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";

export function ProfileForm({
  displayName,
  bio,
}: {
  displayName: string;
  bio: string;
}) {
  const [state, formAction, pending] = useActionState(updateProfile, {} as ActionState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error ? <Banner tone="error">{state.error}</Banner> : null}
      {state.message ? <Banner tone="ok">{state.message}</Banner> : null}
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Display name</span>
        <input
          className={inputClass}
          name="display_name"
          defaultValue={displayName}
          maxLength={80}
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Bio</span>
        <textarea
          className={`${inputClass} min-h-28`}
          name="bio"
          defaultValue={bio}
          maxLength={500}
        />
      </label>
      <button
        className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
        disabled={pending}
      >
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
