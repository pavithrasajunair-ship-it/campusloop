"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstError, messageSchema, reportSchema, reviewSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

async function authed() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}
const clean = (m: string) => m.replace(/^.*?ERROR:\s*/, "");

/* ---------- Wishlist ---------- */
export async function toggleWishlist(listingId: string, save: boolean): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Sign in to save items" };
  const { error } = save
    ? await supabase.from("wishlists").upsert({ user_id: user.id, listing_id: listingId }, { ignoreDuplicates: true })
    : await supabase.from("wishlists").delete().eq("user_id", user.id).eq("listing_id", listingId);
  if (error) return { ok: false, error: "Couldn't update your saved items" };
  revalidatePath("/saved");
  return { ok: true };
}

/* ---------- Chat ---------- */
export async function contactSeller(listingId: string): Promise<ActionResult> {
  const { supabase } = await authed();
  const { data, error } = await supabase.rpc("start_conversation", { p_listing: listingId });
  if (error) return { ok: false, error: clean(error.message) };
  redirect(`/messages/${data}`);
}

export async function sendMessage(conversationId: string, body: string): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const parsed = messageSchema.safeParse({ conversationId, body });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const { error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: user.id, body: parsed.data.body });
  if (error) return { ok: false, error: error.message.includes("row-level") ? "You can't message in this conversation." : "Message not sent. Try again." };
  return { ok: true };
}

export async function markConversationRead(conversationId: string) {
  const { supabase } = await authed();
  await supabase.rpc("mark_conversation_read", { p_conversation: conversationId });
}

/* ---------- Blocking ---------- */
export async function setBlocked(userId: string, blocked: boolean): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user || user.id === userId) return { ok: false, error: "Not allowed" };
  const { error } = blocked
    ? await supabase.from("blocks").upsert({ blocker_id: user.id, blocked_id: userId }, { ignoreDuplicates: true })
    : await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", userId);
  if (error) return { ok: false, error: "Couldn't update block list" };
  revalidatePath("/messages", "layout");
  revalidatePath("/settings");
  return { ok: true };
}

/* ---------- Reports ---------- */
export async function submitReport(input: unknown): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id, listing_id: d.listingId ?? null, reported_user_id: d.userId ?? null,
    reason: d.reason, details: d.details,
  });
  if (error?.code === "23505") return { ok: false, error: "You've already reported this — our moderators are on it." };
  if (error) return { ok: false, error: "Couldn't send the report. Try again." };
  return { ok: true };
}

/* ---------- Reviews ---------- */
export async function submitReview(input: unknown): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const d = parsed.data;
  const { error } = await supabase.from("reviews").insert({
    listing_id: d.listingId, reviewer_id: user.id, reviewee_id: d.revieweeId, rating: d.rating, comment: d.comment,
  });
  if (error?.code === "23505") return { ok: false, error: "You've already reviewed this exchange." };
  if (error) return { ok: false, error: "Reviews are only possible after a completed exchange between you two." };
  revalidatePath(`/profile/${d.revieweeId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

/* ---------- Notifications & settings ---------- */
export async function markAllNotificationsRead(): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  revalidatePath("/notifications");
  return { ok: true };
}

export async function markNotificationRead(id: number) {
  const { supabase, user } = await authed();
  if (!user) return;
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id);
}

export async function saveNotificationSettings(form: FormData): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const followed = form.getAll("followed").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 20);
  const { error } = await supabase.from("user_settings").update({
    notify_messages: form.get("notify_messages") === "on",
    notify_saved_updates: form.get("notify_saved_updates") === "on",
    notify_price_drops: form.get("notify_price_drops") === "on",
    notify_new_listings: form.get("notify_new_listings") === "on",
    followed_category_ids: followed,
  }).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't save preferences" };
  revalidatePath("/settings");
  return { ok: true };
}

export async function updateProfile(form: FormData): Promise<ActionResult> {
  const { supabase, user } = await authed();
  if (!user) return { ok: false, error: "Please sign in again." };
  const fullName = String(form.get("fullName") ?? "").trim();
  const course = String(form.get("course") ?? "").trim() || null;
  const yearRaw = String(form.get("year") ?? "");
  const bio = String(form.get("bio") ?? "").trim() || null;
  const avatar = String(form.get("avatarPath") ?? "").trim() || null;
  if (fullName.length < 2 || fullName.length > 60) return { ok: false, error: "Name must be 2–60 characters" };
  if (course && course.length > 60) return { ok: false, error: "Course is too long" };
  if (bio && bio.length > 280) return { ok: false, error: "Bio must be under 280 characters" };
  if (avatar && !avatar.startsWith(`${user.id}/`) && !avatar.startsWith("http")) return { ok: false, error: "Invalid photo" };
  const year = yearRaw ? Number(yearRaw) : null;
  if (year !== null && !(year >= 1 && year <= 7)) return { ok: false, error: "Invalid year" };
  const { error } = await supabase.from("profiles")
    .update({ full_name: fullName, course, year_of_study: year, bio, avatar_url: avatar }).eq("id", user.id);
  if (error) return { ok: false, error: "Couldn't save profile" };
  revalidatePath("/", "layout");
  return { ok: true };
}
