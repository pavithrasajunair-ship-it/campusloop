"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { firstError, listingSchema } from "@/lib/validation";
import type { ActionResult, ListingStatus } from "@/lib/types";

async function authed() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

function friendly(message: string) {
  if (message.includes("listings_no_dupes")) return "You already have a live listing with this title.";
  if (message.includes("row-level security")) return "You don't have permission to do that. Make sure onboarding is complete and your account is in good standing.";
  return message.replace(/^.*?ERROR:\s*/, "");
}

export async function saveListing(input: unknown, listingId?: string): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const parsed = listingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;
  if (d.imagePaths.some((p) => !p.startsWith(`${user.id}/`))) return { ok: false, error: "Invalid photo upload." };

  const row = {
    title: d.title, description: d.description, category_id: d.categoryId, author: d.author, subject: d.subject,
    original_price: d.originalPrice, price: d.price, condition: d.condition, availability: d.availability,
    contact_pref: d.contactPref,
  };

  let id = listingId;
  if (id) {
    const { error } = await supabase.from("listings").update(row).eq("id", id).eq("seller_id", user.id);
    if (error) return { ok: false, error: friendly(error.message) };
    // Replace image set: remove rows no longer present, then upsert positions.
    const { data: existing } = await supabase.from("listing_images").select("id, storage_path").eq("listing_id", id);
    const removed = (existing ?? []).filter((e) => !d.imagePaths.includes(e.storage_path));
    if (existing?.length) await supabase.from("listing_images").delete().eq("listing_id", id);
    if (removed.length) await supabase.storage.from("listing-images").remove(removed.map((r) => r.storage_path));
  } else {
    const { data, error } = await supabase.from("listings")
      .insert({ ...row, seller_id: user.id, college_id: "00000000-0000-0000-0000-000000000000" /* set by trigger */ })
      .select("id").single();
    if (error || !data) return { ok: false, error: friendly(error?.message ?? "Could not create listing") };
    id = data.id as string;
  }

  const { error: imgErr } = await supabase.from("listing_images")
    .insert(d.imagePaths.map((storage_path, position) => ({ listing_id: id, storage_path, position })));
  if (imgErr) return { ok: false, error: friendly(imgErr.message) };

  revalidatePath("/");
  revalidatePath(`/listings/${id}`);
  revalidatePath("/dashboard");
  return { ok: true, data: { id: id! } };
}

export async function setListingStatus(listingId: string, status: ListingStatus, buyerId?: string | null): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (!["active", "reserved", "sold"].includes(status)) return { ok: false, error: "Invalid status" };
  const { error, count } = await supabase.from("listings")
    .update({ status, buyer_id: status === "sold" ? buyerId ?? null : null }, { count: "exact" })
    .eq("id", listingId).eq("seller_id", user.id);
  if (error) return { ok: false, error: friendly(error.message) };
  if (!count) return { ok: false, error: "Listing not found" };
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteListing(listingId: string): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { data: imgs } = await supabase.from("listing_images").select("storage_path").eq("listing_id", listingId);
  const { error, count } = await supabase.from("listings").delete({ count: "exact" }).eq("id", listingId).eq("seller_id", user.id);
  if (error) return { ok: false, error: friendly(error.message) };
  if (!count) return { ok: false, error: "Listing not found" };
  if (imgs?.length) await supabase.storage.from("listing-images").remove(imgs.map((i) => i.storage_path));
  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}

export async function recordView(listingId: string) {
  const supabase = await createClient();
  await supabase.rpc("record_listing_view", { p_listing: listingId });
}
