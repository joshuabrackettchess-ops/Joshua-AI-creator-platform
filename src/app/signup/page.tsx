import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { ConfigNeeded } from "@/components/config-needed";
import { PageHeader, Panel } from "@/components/ui";
import { signUp } from "@/lib/actions";
import { getAuthUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  if (await getAuthUser()) redirect("/profile");

  return (
    <>
      <PageHeader
        title="Create an account"
        description="Sign up to keep a personal profile and a crypto portfolio that only you can see."
      />
      {!isSupabaseConfigured() ? (
        <ConfigNeeded feature="Sign up" />
      ) : (
        <Panel className="max-w-md">
          <AuthForm action={signUp} mode="signup" />
          <p className="mt-4 text-sm text-[var(--muted)]">
            Already registered?{" "}
            <Link href="/signin" className="text-[var(--accent)] underline">
              Sign in
            </Link>
          </p>
        </Panel>
      )}
    </>
  );
}
