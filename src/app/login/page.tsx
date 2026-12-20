import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, Panel, inputClass } from "@/components/ui";
import { loginAction } from "@/lib/platform-actions";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden bg-[#0b1f3a] px-12 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#8ea0b8]">Business OS</p>
          <h1 className="mt-6 max-w-md text-4xl font-semibold leading-tight">
            One operating system for every kind of business.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#c5d2e3]">
            Inventory, sales, purchasing, people, and finance in a single professional workspace.
          </p>
        </div>
        <p className="text-sm text-[#8ea0b8]">Secure sign-in for owners and staff.</p>
      </section>
      <section className="flex items-center justify-center px-4 py-10">
        <Panel className="w-full max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Welcome back
          </p>
          <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Test accounts: owner@northwind.local / northwind-demo, or owner@cedarandco.test / cedar-demo
          </p>
          <div className="mt-5">
            <ActionForm action={loginAction} submitLabel="Sign in">
              <Field label="Email">
                <input className={inputClass} name="email" type="email" required />
              </Field>
              <Field label="Password">
                <input className={inputClass} name="password" type="password" required />
              </Field>
            </ActionForm>
          </div>
          <p className="mt-4 text-sm">
            New business?{" "}
            <Link href="/setup" className="text-[var(--accent)]">
              Start setup
            </Link>
          </p>
        </Panel>
      </section>
    </div>
  );
}
