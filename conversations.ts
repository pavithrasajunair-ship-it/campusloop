import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ConvRow = {
  id: string; listing_id: string; buyer_id: string; seller_id: string; last_message_at: string;
  last_message_preview: string | null; buyer_last_read_at: string; seller_last_read_at: string;
  listing: { id: string; title: string; price: number; status: string; images: { storage_path: string; position: number }[] } | null;
  buyer: { id: string; full_name: string | null; avatar_url: string | null; verification_status: string } | null;
  seller: { id: string; full_name: string | null; avatar_url: string | null; verification_status: string } | null;
};

export async function getConversations(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("conversations").select(`
      id, listing_id, buyer_id, seller_id, last_message_at, last_message_preview, buyer_last_read_at, seller_last_read_at,
      listing:listings(id, title, price, status, images:listing_images(storage_path, position)),
      buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url, verification_status),
      seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url, verification_status)`)
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order("last_message_at", { ascending: false }).limit(100);
  return ((data ?? []) as unknown as ConvRow[]).map((c) => {
    const iAmBuyer = c.buyer_id === userId;
    const other = iAmBuyer ? c.seller : c.buyer;
    const read = iAmBuyer ? c.buyer_last_read_at : c.seller_last_read_at;
    const cover = c.listing?.images?.sort((a, b) => a.position - b.position)[0]?.storage_path ?? null;
    return { ...c, other, iAmBuyer, unread: new Date(c.last_message_at) > new Date(read), cover };
  });
}
