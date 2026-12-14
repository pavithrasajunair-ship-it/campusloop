import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { College, Profile } from "@/lib/types";

export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: admin }] = await Promise.all([
    supabase.from("profiles").select("*, college:colleges(*)").eq("id", user.id).single(),
    supabase.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle(),
  ]);
  if (!profile) return null;
  const { college, ...rest } = profile as Profile & { college: College | null };
  return { user, profile: rest as Profile, college, isAdmin: !!admin, email: user.email ?? "" };
});

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

/** Signed-in AND onboarded. Redirects otherwise. */
export async function requireMember(): Promise<Viewer & { college: College }> {
  const v = await getViewer();
  if (!v) redirect("/login");
  if (!v.profile.onboarded || !v.college) redirect("/onboarding");
  return v as Viewer & { college: College };
}

export async function requireAdmin() {
  const v = await requireMember();
  if (!v.isAdmin) redirect("/");
  return v;
}
