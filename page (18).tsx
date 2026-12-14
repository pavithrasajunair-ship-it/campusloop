import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ListingGrid } from "@/components/ListingCard";
import { EmptyState } from "@/components/ui";
import type { ListingCard } from "@/lib/types";

export const metadata = { title: "Saved" };

export default async function SavedPage() {
  const viewer = await requireMember();
  const supabase = await createClient();
  const { data: rows } = await supabase.from("wishlists").select("listing_id, created_at").eq("user_id", viewer.user.id).order("created_at", { ascending: false });
  const ids = (rows ?? []).map((r) => r.listing_id as string);
  const { data } = ids.length ? await supabase.from("listing_cards").select("*").in("id", ids) : { data: [] };
  const byId = new Map(((data ?? []) as ListingCard[]).map((l) => [l.id, l]));
  const items = ids.map((id) => byId.get(id)).filter(Boolean) as ListingCard[]; // keep "most recently saved" order; hides removed listings

  return (
    <div className="wrap py-8">
      <p className="eyebrow">Your wishlist</p>
      <h1 className="mb-2 mt-2 font-display text-[44px] leading-none">Saved items</h1>
      <p className="mb-8 text-ink-soft">We’ll notify you if a saved item drops in price, gets reserved or sells. Change this in Settings.</p>
      {items.length ? <ListingGrid items={items} savedIds={new Set(ids)} showCollege /> :
        <EmptyState art="heart" title="Nothing saved yet" body="Tap the heart on any listing to keep track of it here." action={{ href: "/search", label: "Browse listings" }} />}
    </div>
  );
}
