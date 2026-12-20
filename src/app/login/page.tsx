import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, Panel, inputClass } from "@/components/ui";
import { loginAction } from "@/lib/platform-actions";

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <Panel className="w-full">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
          Universal business platform
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Local demo: owner@northwind.local / northwind-demo
        </p>
        <div className="mt-5">
          <ActionForm action={loginAction} submitLabel="Sign in">
            <Field label="Email">
              <input className={inputClass} name="email" type="email" required />
            </Field>
            <Field label="Password">
              <input
                className={inputClass}
                name="password"
                type="password"
                required
              />
            </Field>
          </ActionForm>
        </div>
        <p className="mt-4 text-sm">
          New business?{" "}
          <Link href="/setup" className="underline">
            Start setup
          </Link>
        </p>
      </Panel>
    </div>
  );
}
