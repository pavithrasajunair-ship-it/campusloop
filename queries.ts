import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category, ListingCard } from "@/lib/types";

export const CARD_COLUMNS = "*";

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("sort_order");
  return (data ?? []) as Category[];
}

export async function getSavedIds(userId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("wishlists").select("listing_id").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.listing_id as string));
}

export async function getUnreadCounts(userId: string) {
  const supabase = await createClient();
  const [{ count: notif }, { data: convs }] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
    supabase.from("conversations").select("buyer_id, seller_id, last_message_at, buyer_last_read_at, seller_last_read_at")
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`).order("last_message_at", { ascending: false }).limit(100),
  ]);
  const chats = (convs ?? []).filter((c) => {
    const read = c.buyer_id === userId ? c.buyer_last_read_at : c.seller_last_read_at;
    return new Date(c.last_message_at) > new Date(read);
  }).length;
  return { notifications: notif ?? 0, chats };
}

export type FeedFilter = { collegeId?: string; collegeIds?: string[]; categorySlugs?: string[]; maxPrice?: number; excludeSeller?: string };

export async function getFeed(f: FeedFilter, opts: { limit?: number; order?: "new" | "popular" } = {}): Promise<ListingCard[]> {
  const supabase = await createClient();
  let q = supabase.from("listing_cards").select("*").eq("moderation_status", "approved").neq("status", "sold");
  if (f.collegeId) q = q.eq("college_id", f.collegeId);
  if (f.collegeIds) q = q.in("college_id", f.collegeIds.length ? f.collegeIds : ["00000000-0000-0000-0000-000000000000"]);
  if (f.categorySlugs) q = q.in("category_slug", f.categorySlugs);
  if (f.maxPrice !== undefined) q = q.lte("price", f.maxPrice);
  if (f.excludeSeller) q = q.neq("seller_id", f.excludeSeller);
  q = opts.order === "popular"
    ? q.order("save_count", { ascending: false }).order("view_count", { ascending: false }).order("created_at", { ascending: false })
    : q.order("created_at", { ascending: false });
  const { data } = await q.limit(opts.limit ?? 8);
  return (data ?? []) as ListingCard[];
}
