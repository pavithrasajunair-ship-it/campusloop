import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ChatThread } from "@/components/ChatThread";
import type { Message, Verification } from "@/lib/types";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireMember();
  const me = viewer.user.id;
  const supabase = await createClient();

  // RLS: returns nothing unless the viewer is a participant.
  const { data: conv } = await supabase.from("conversations").select(`
      id, buyer_id, seller_id,
      listing:listings(id, title, price, status, buyer_id, images:listing_images(storage_path, position)),
      buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url, verification_status),
      seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url, verification_status)`)
    .eq("id", id).maybeSingle();
  if (!conv) notFound();

  type P = { id: string; full_name: string | null; avatar_url: string | null; verification_status: Verification };
  const c = conv as unknown as { buyer_id: string; seller_id: string; buyer: P; seller: P;
    listing: { id: string; title: string; price: number; status: string; buyer_id: string | null; images: { storage_path: string; position: number }[] } };
  const iAmSeller = c.seller_id === me;
  const other = iAmSeller ? c.buyer : c.seller;

  const [{ data: msgs }, { data: blocks }, { data: myReview }, { data: eitherBlocked }] = await Promise.all([
    supabase.from("messages").select("*").eq("conversation_id", id).order("created_at", { ascending: false }).limit(200),
    supabase.from("blocks").select("blocker_id").eq("blocker_id", me).eq("blocked_id", other.id),
    supabase.from("reviews").select("id").eq("listing_id", c.listing.id).eq("reviewer_id", me).maybeSingle(),
    supabase.rpc("is_blocked_between", { a: me, b: other.id }),
  ]);
  const iBlocked = (blocks ?? []).length > 0;
  const blockedMe = !iBlocked && eitherBlocked === true;
  const sold = c.listing.status === "sold";
  const exchangeWithThem = sold && (iAmSeller ? c.listing.buyer_id === c.buyer_id : c.listing.buyer_id === me);

  return (
    <ChatThread
      conversationId={id} me={me} other={other}
      listing={{ id: c.listing.id, title: c.listing.title, price: c.listing.price, status: c.listing.status,
        cover: c.listing.images.sort((a, b) => a.position - b.position)[0]?.storage_path ?? null }}
      initial={((msgs ?? []) as Message[]).reverse()}
      iBlocked={iBlocked} blockedMe={blockedMe} iAmSeller={iAmSeller}
      soldToOther={sold && !iAmSeller && c.listing.buyer_id !== me}
      canReview={exchangeWithThem && !myReview}
    />
  );
}
