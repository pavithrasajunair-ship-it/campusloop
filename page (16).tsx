import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFeed, getSavedIds } from "@/lib/queries";
import { Gallery } from "@/components/Gallery";
import { ContactButton, OwnerControls, ViewTracker } from "@/components/ListingActions";
import { SaveButton } from "@/components/SaveButton";
import { ReportDialog } from "@/components/ReportDialog";
import { ListingRail } from "@/components/ListingCard";
import { Avatar, Notice, SectionHeading, Stars, VerifiedBadge } from "@/components/ui";
import { EyeIcon, HeartIcon, PinIcon, ShieldIcon, ChatIcon } from "@/components/Icons";
import { CONDITION_HINT, CONDITION_LABEL, CONTACT_LABEL, STATUS_LABEL, formatDate, formatPrice, publicImageUrl, timeAgo } from "@/lib/utils";
import type { College, Listing, Profile } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("title").eq("id", id).maybeSingle();
  return { title: data?.title ?? "Listing" };
}

export default async function ListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> }) {
  const { id } = await params;
  const { posted } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireMember();
  const me = viewer.user.id;
  const supabase = await createClient();

  const { data: row } = await supabase.from("listings")
    .select("*, seller:profiles!listings_seller_id_fkey(*), college:colleges(*), category:categories(name, slug)")
    .eq("id", id).maybeSingle();
  if (!row) notFound();
  const listing = row as Listing & { seller: Profile; college: College; category: { name: string; slug: string } };
  const isOwner = listing.seller_id === me;

  const [{ data: imgs }, { data: rating }, { data: conv }, buyerConvs, savedIds, similar, { count: sellerActive }] = await Promise.all([
    supabase.from("listing_images").select("storage_path").eq("listing_id", id).order("position"),
    supabase.from("seller_ratings").select("*").eq("user_id", listing.seller_id).maybeSingle(),
    supabase.from("conversations").select("id").eq("listing_id", id).eq("buyer_id", me).maybeSingle(),
    isOwner ? supabase.from("conversations").select("buyer:profiles!conversations_buyer_id_fkey(id, full_name)").eq("listing_id", id) : Promise.resolve({ data: [] }),
    getSavedIds(me),
    getFeed({ collegeIds: [listing.college_id], categorySlugs: [listing.category.slug] }, { limit: 9 }),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", listing.seller_id).eq("status", "active"),
  ]);
  const urls = (imgs ?? []).map((i) => publicImageUrl(i.storage_path)!);
  const buyers = ((buyerConvs.data ?? []) as unknown as { buyer: { id: string; full_name: string | null } }[])
    .map((c) => ({ id: c.buyer.id, name: c.buyer.full_name ?? "Student" }));
  const seller = listing.seller;
  const sold = listing.status === "sold";
  const saving = listing.original_price && listing.original_price > listing.price ? listing.original_price - listing.price : 0;
  const others = similar.filter((s) => s.id !== id).slice(0, 8);

  return (
    <div className="wrap py-6 sm:py-10">
      {!isOwner && <ViewTracker listingId={id} />}
      <nav className="mb-5 flex items-center gap-2 text-sm text-ink-mute" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link><span>/</span>
        <Link href={`/search?category=${listing.category.slug}`} className="hover:text-ink">{listing.category.name}</Link>
      </nav>

      {posted && <div className="mb-6"><Notice tone="ok">{posted === "new" ? "Your listing is live. Students at your college can see it now." : "Changes saved."}</Notice></div>}
      {listing.moderation_status === "flagged" && <div className="mb-6"><Notice tone="warn">This listing is under moderator review after several reports and is hidden from others for now.</Notice></div>}
      {listing.moderation_status === "removed" && <div className="mb-6"><Notice tone="error">Removed by moderators{listing.moderation_note ? `: ${listing.moderation_note}` : "."}</Notice></div>}

      <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr] lg:gap-12">
        <Gallery urls={urls} title={listing.title} sold={sold} />

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip !h-7 !text-xs">{listing.category.name}</span>
            <span className={`chip !h-7 !text-xs ${sold ? "!bg-ink !text-paper" : listing.status === "reserved" ? "!bg-amber-tint !text-amber" : "!bg-moss-tint !text-moss"}`}>{STATUS_LABEL[listing.status]}</span>
          </div>
          <h1 className="mt-3 font-display text-[38px] leading-[1.02] sm:text-[46px]">{listing.title}</h1>
          {(listing.author || listing.subject) && (
            <p className="mt-2 text-ink-soft">{[listing.author && `by ${listing.author}`, listing.subject].filter(Boolean).join(" · ")}</p>
          )}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-[34px] font-semibold tracking-tight">{formatPrice(listing.price)}</span>
            {listing.original_price ? <span className="text-ink-mute line-through">{formatPrice(listing.original_price)}</span> : null}
            {saving > 0 && <span className="rounded-full bg-loop-tint px-2.5 py-0.5 text-sm font-medium text-loop-deep">Save {formatPrice(saving)}</span>}
          </div>
          <p className="mt-1 text-xs text-ink-mute">Paid directly to the seller when you meet. CampusLoop doesn’t process payments.</p>

          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line text-sm">
            {[
              ["Condition", CONDITION_LABEL[listing.condition], CONDITION_HINT[listing.condition]],
              ["College", listing.college.short_name, listing.college.city],
              ["Listed", timeAgo(listing.created_at), formatDate(listing.created_at)],
              ["Contact", CONTACT_LABEL[listing.contact_pref], null],
            ].map(([k, v, s]) => (
              <div key={k} className="bg-card p-3.5"><dt className="eyebrow">{k}</dt><dd className="mt-1 font-medium">{v}</dd>{s && <dd className="text-xs text-ink-mute">{s}</dd>}</div>
            ))}
          </dl>
          {listing.availability && <p className="mt-4 flex items-start gap-2 text-sm text-ink-soft"><PinIcon className="mt-0.5 h-4 w-4 shrink-0" />{listing.availability}</p>}

          <div className="mt-6 space-y-3">
            {isOwner ? (
              <>
                <OwnerControls listingId={id} status={listing.status} buyers={buyers} />
                <div className="flex justify-around rounded-card border border-line bg-card py-3 text-center text-sm">
                  <div><EyeIcon className="mx-auto h-4 w-4 text-ink-mute" /><b className="block text-lg">{listing.view_count}</b>views</div>
                  <div><HeartIcon className="mx-auto h-4 w-4 text-ink-mute" /><b className="block text-lg">{listing.save_count}</b>saves</div>
                  <div><ChatIcon className="mx-auto h-4 w-4 text-ink-mute" /><b className="block text-lg">{listing.enquiry_count}</b>enquiries</div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <ContactButton listingId={id} existingConversation={conv?.id} disabled={sold ? "This item has been sold" : undefined} />
                <div className="w-28"><SaveButton listingId={id} initial={savedIds.has(id)} variant="full" /></div>
              </div>
            )}
          </div>

          <Link href={`/profile/${seller.id}`} className="mt-6 flex items-center gap-3 rounded-card border border-line bg-card p-4 transition hover:border-ink/40">
            <Avatar name={seller.full_name} path={seller.avatar_url} size={48} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">{seller.full_name ?? "Student"} <VerifiedBadge status={seller.verification_status} /></p>
              <p className="text-sm text-ink-mute">
                {rating ? <span className="inline-flex items-center gap-1"><Stars value={Number(rating.avg_rating)} /> {rating.avg_rating} · {rating.review_count} review{rating.review_count === 1 ? "" : "s"}</span> : "No reviews yet"}
                {" · "}{sellerActive ?? 0} active · joined {formatDate(seller.created_at)}
              </p>
            </div>
          </Link>

          <div className="mt-6">
            <h2 className="eyebrow mb-2">Description</h2>
            <p className="whitespace-pre-line leading-relaxed text-ink-soft">{listing.description}</p>
          </div>

          <div className="mt-6 rounded-card bg-moss-tint/60 p-4 text-sm text-ink-soft">
            <p className="flex items-center gap-2 font-medium text-moss"><ShieldIcon className="h-4 w-4" />Meet safely</p>
            <p className="mt-1">Meet in a busy spot on campus during the day. Check the item before you pay. Never pay an advance or share OTPs. <Link href="/safety" className="underline underline-offset-2">Safety guide</Link></p>
          </div>

          {!isOwner && <div className="mt-5 flex gap-5"><ReportDialog listingId={id} /><ReportDialog userId={seller.id} label="Report seller" /></div>}
        </div>
      </div>

      {others.length > 0 && (
        <section className="mt-16"><SectionHeading eyebrow={`More ${listing.category.name.toLowerCase()}`} title="You might also like" href={`/search?category=${listing.category.slug}`} /><ListingRail items={others} savedIds={savedIds} /></section>
      )}
    </div>
  );
}
