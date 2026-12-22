import { ConfigNeeded } from "@/components/config-needed";
import { ProfileForm } from "@/components/profile-form";
import { Banner, PageHeader, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) {
    return (
      <>
        <PageHeader
          title="Profile"
          description="Your personal profile is stored with your account."
        />
        <ConfigNeeded feature="Profiles" />
      </>
    );
  }

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, bio")
    .eq("id", user.id)
    .maybeSingle();

  if (!data && !error) {
    await supabase.from("profiles").upsert({
      id: user.id,
      display_name: "",
      bio: "",
    });
  }

  return (
    <>
      <PageHeader
        title="Profile"
        description="This profile belongs to the signed-in account only."
      />
      {error ? <Banner tone="error">{error.message}</Banner> : null}
      <Panel className="max-w-xl">
        <p className="mb-4 text-sm text-[var(--muted)]">{user.email}</p>
        <ProfileForm
          displayName={data?.display_name ?? ""}
          bio={data?.bio ?? ""}
        />
      </Panel>
    </>
  );
}
