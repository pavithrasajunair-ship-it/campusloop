"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { firstError, onboardingSchema, signInSchema, signUpSchema } from "@/lib/validation";

export type FormState = { error?: string; message?: string } | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "/";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${env.siteUrl}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: error.message };
  if (!data.session) {
    return { message: `We sent a confirmation link to ${parsed.data.email}. Open it to activate your account. Using your college email lets us verify you as a student.` };
  }
  redirect("/onboarding");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message === "Invalid login credentials" ? "Email or password is incorrect" : error.message };
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  if (!email.includes("@")) return { error: "Enter your email" };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl}/auth/callback?next=/settings` });
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function completeOnboarding(_: FormState, form: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const d = parsed.data;
  if (d.avatarPath && !d.avatarPath.startsWith(`${user.id}/`)) return { error: "Invalid photo upload" };
  const { error } = await supabase.from("profiles").update({
    full_name: d.fullName, college_id: d.collegeId, course: d.course, year_of_study: d.year,
    bio: d.bio, avatar_url: d.avatarPath, onboarded: true,
  }).eq("id", user.id);
  if (error) return { error: "Couldn't save your profile. Please try again." };
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}
