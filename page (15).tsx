import { notFound, redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/queries";
import { ListingForm } from "@/components/ListingForm";
import type { Listing } from "@/lib/types";

export const metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireMember();
  const supabase = await createClient();
  const [{ data: listing }, { data: imgs }, categories] = await Promise.all([
    supabase.from("listings").select("*").eq("id", id).maybeSingle(),
    supabase.from("listing_images").select("storage_path").eq("listing_id", id).order("position"),
    getCategories(),
  ]);
  if (!listing) notFound();
  if (listing.seller_id !== viewer.user.id) redirect(`/listings/${id}`);
  return (
    <div className="wrap max-w-2xl py-8">
      <p className="eyebrow">Editing</p>
      <h1 className="mb-8 mt-2 font-display text-[44px] leading-none">{listing.title}</h1>
      <ListingForm userId={viewer.user.id} categories={categories} listing={listing as Listing} images={(imgs ?? []).map((i) => i.storage_path)} />
    </div>
  );
}
