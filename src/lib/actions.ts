"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCrypto } from "@/lib/crypto-catalog";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type ActionState = {
  error?: string;
  message?: string;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function requireConfig(): ActionState | null {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase is not configured. Add the project URL and publishable key, then apply the schema.",
    };
  }
  return null;
}

export async function signUp(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const configError = requireConfig();
  if (configError) return configError;

  const email = readString(formData, "email");
  const password = readString(formData, "password");
  const displayName = readString(formData, "display_name");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (password.length < 8) {
    return { error: "Use a password with at least 8 characters." };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) return { error: error.message };
  if (!data.session) {
    return {
      message:
        "Account created. If email confirmation is enabled, check your inbox before signing in.",
    };
  }

  redirect("/profile");
}

export async function signIn(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const configError = requireConfig();
  if (configError) return configError;

  const email = readString(formData, "email");
  const password = readString(formData, "password");
  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/portfolio");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function updateProfile(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const configError = requireConfig();
  if (configError) return configError;

  const displayName = readString(formData, "display_name");
  const bio = readString(formData, "bio");
  if (displayName.length > 80) {
    return { error: "Display name must be 80 characters or fewer." };
  }
  if (bio.length > 500) {
    return { error: "Bio must be 500 characters or fewer." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Sign in to edit your profile." };

  const { error } = await supabase.from("profiles").upsert({
    id: userId,
    display_name: displayName,
    bio,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };

  revalidatePath("/profile");
  return { message: "Profile saved." };
}

export async function addHolding(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const configError = requireConfig();
  if (configError) return configError;

  const assetId = readString(formData, "asset_id");
  const quantityRaw = readString(formData, "quantity");
  const asset = getCrypto(assetId);
  const quantity = Number(quantityRaw);

  if (!asset) return { error: "Choose a cryptocurrency from the list." };
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { error: "Enter a quantity greater than zero." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Sign in to edit your portfolio." };

  const { error } = await supabase.from("portfolio_holdings").upsert(
    {
      user_id: userId,
      asset_id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      quantity,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,asset_id" },
  );
  if (error) return { error: error.message };

  revalidatePath("/portfolio");
  return { message: `${asset.symbol} saved to your portfolio.` };
}

export async function removeHolding(formData: FormData) {
  if (!isSupabaseConfigured()) return;
  const holdingId = readString(formData, "holding_id");
  if (!holdingId) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/signin");

  await supabase
    .from("portfolio_holdings")
    .delete()
    .eq("id", holdingId)
    .eq("user_id", userId);

  revalidatePath("/portfolio");
}
