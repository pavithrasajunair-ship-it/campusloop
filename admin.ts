"use server";
// Every action here calls a SECURITY DEFINER function that re-checks is_admin()
// in the database, so hiding the UI is not the only protection.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const done = (error: { message: string } | null): ActionResult => {
  revalidatePath("/admin", "layout");
  return error ? { ok: false, error: error.message.replace(/^.*?ERROR:\s*/, "") } : { ok: true };
};

export async function moderateListing(listingId: string, status: "approved" | "flagged" | "removed", note?: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_moderate_listing", { p_listing: listingId, p_status: status, p_note: note ?? null });
  return done(error);
}

export async function setSuspension(userId: string, suspended: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_suspension", { p_user: userId, p_suspended: suspended });
  return done(error);
}

export async function resolveReport(reportId: string, status: "actioned" | "dismissed", note?: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_report", { p_report: reportId, p_status: status, p_note: note ?? null });
  return done(error);
}

export async function saveCollege(form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const id = String(form.get("id") ?? "") || undefined;
  const row = {
    name: String(form.get("name") ?? "").trim(),
    short_name: String(form.get("short_name") ?? "").trim(),
    city: String(form.get("city") ?? "").trim(),
    state: String(form.get("state") ?? "").trim(),
    email_domains: String(form.get("email_domains") ?? "").split(",").map((d) => d.trim().toLowerCase().replace(/^@/, "")).filter(Boolean),
    is_active: form.get("is_active") === "on",
  };
  if (row.name.length < 3 || row.short_name.length < 2 || !row.city || !row.state) return { ok: false, error: "Fill in name, short name, city and state" };
  if (row.email_domains.some((d) => !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))) return { ok: false, error: "One of the email domains looks invalid" };
  const { error } = id
    ? await supabase.from("colleges").update(row).eq("id", id)
    : await supabase.from("colleges").insert(row);
  return done(error);
}
