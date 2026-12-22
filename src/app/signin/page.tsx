import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { ConfigNeeded } from "@/components/config-needed";
import { PageHeader, Panel } from "@/components/ui";
import { signIn } from "@/lib/actions";
import { getAuthUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await getAuthUser()) redirect("/portfolio");

  return (
    <>
      <PageHeader
        title="Sign in"
        description="Use your email and password to open your profile and personal crypto portfolio."
      />
      {!isSupabaseConfigured() ? (
        <ConfigNeeded feature="Sign in" />
      ) : (
        <Panel className="max-w-md">
          <AuthForm action={signIn} mode="signin" />
          <p className="mt-4 text-sm text-[var(--muted)]">
            Need an account?{" "}
            <Link href="/signup" className="text-[var(--accent)] underline">
              Sign up
            </Link>
          </p>
        </Panel>
      )}
    </>
  );
}
