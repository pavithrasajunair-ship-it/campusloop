import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSavedIds } from "@/lib/queries";
import { Avatar, EmptyState, Stars, VerifiedBadge } from "@/components/ui";
import { ListingGrid } from "@/components/ListingCard";
import { ReviewForm } from "@/components/ReviewForm";
import { ReportDialog } from "@/components/ReportDialog";
import { BlockButton } from "@/components/BlockButton";
import { formatDate } from "@/lib/utils";
import type { College, ListingCard, Profile, Review } from "@/lib/types";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireMember();
  const me = viewer.user.id;
  const supabase = await createClient();

  const { data: prof } = await supabase.from("profiles").select("*, college:colleges(*)").eq("id", id).maybeSingle();
  if (!prof) notFound();
  const profile = prof as Profile & { college: College | null };
  const isMe = id === me;

  const [{ data: cards }, { data: reviewRows }, { data: blockRow }, { data: myReviews }, { data: exchanges }, savedIds] = await Promise.all([
    supabase.from("listing_cards").select("*").eq("seller_id", id).eq("moderation_status", "approved").order("status").order("created_at", { ascending: false }).limit(40),
    supabase.from("reviews").select("*, reviewer:profiles!reviews_reviewer_id_fkey(full_name, avatar_url), listing:listings(title)").eq("reviewee_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("blocks").select("blocked_id").eq("blocker_id", me).eq("blocked_id", id).maybeSingle(),
    supabase.from("reviews").select("listing_id").eq("reviewer_id", me).eq("reviewee_id", id),
    // Completed exchanges between viewer and this user, in either direction.
    supabase.from("listings").select("id, title, seller_id, buyer_id").eq("status", "sold")
      .or(`and(seller_id.eq.${me},buyer_id.eq.${id}),and(seller_id.eq.${id},buyer_id.eq.${me})`),
    getSavedIds(me),
  ]);
  const listings = (cards ?? []) as ListingCard[];
  const reviews = (reviewRows ?? []) as (Review & { reviewer: { full_name: string | null; avatar_url: string | null }; listing: { title: string } | null })[];
  const reviewed = new Set((myReviews ?? []).map((r) => r.listing_id));
  const pendingReviews = isMe ? [] : (exchanges ?? []).filter((x) => !reviewed.has(x.id));
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const active = listings.filter((l) => l.status !== "sold").length;
  const soldCount = listings.length - active;

  return (
    <div className="wrap py-8">
      <section className="grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-center">
        <Avatar name={profile.full_name} path={profile.avatar_url} size={96} />
        <div>
          <h1 className="font-display text-[44px] leading-none">{profile.full_name ?? "Student"}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
            {profile.college?.name}{profile.course && ` · ${profile.course}`}{profile.year_of_study && ` · Year ${profile.year_of_study}`}
            <VerifiedBadge status={profile.verification_status} />
            {profile.verification_status !== "verified" && <span className="text-xs text-ink-mute">Not verified</span>}
          </p>
          {profile.bio && <p className="mt-3 max-w-xl text-ink-soft">{profile.bio}</p>}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span>{reviews.length ? <><Stars value={avg} className="mr-1 align-[-2px]" /><b>{avg.toFixed(1)}</b> · {reviews.length} review{reviews.length > 1 ? "s" : ""}</> : "No reviews yet"}</span>
            <span><b>{active}</b> active</span><span><b>{soldCount}</b> sold</span>
            <span className="text-ink-mute">Joined {formatDate(profile.created_at)}</span>
          </p>
          {profile.is_suspended && <p className="mt-2 text-sm font-medium text-loop-deep">This account is suspended.</p>}
        </div>
        {!isMe && (
          <div className="flex gap-4 md:flex-col md:items-end">
            <ReportDialog userId={id} label="Report user" />
            <BlockButton userId={id} blocked={!!blockRow} />
          </div>
        )}
      </section>

      {pendingReviews.length > 0 && (
        <section className="mt-8 grid gap-3 md:grid-cols-2">
          {pendingReviews.map((x) => <ReviewForm key={x.id} listingId={x.id} listingTitle={x.title} revieweeId={id} name={profile.full_name ?? "them"} />)}
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-5 font-display text-[32px] leading-none">Listings</h2>
        {listings.length ? <ListingGrid items={listings} savedIds={savedIds} showCollege={false} /> : <EmptyState title="No listings" body={isMe ? "Everything you sell shows up here." : "This student hasn’t listed anything yet."} />}
      </section>

      <section className="mt-12">
        <h2 className="mb-5 font-display text-[32px] leading-none">Reviews</h2>
        {reviews.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {reviews.map((r) => (
              <figure key={r.id} className="panel p-5">
                <Stars value={r.rating} />
                {r.comment && <blockquote className="mt-2 text-ink-soft">“{r.comment}”</blockquote>}
                <figcaption className="mt-3 flex items-center gap-2 text-sm"><Avatar name={r.reviewer.full_name} path={r.reviewer.avatar_url} size={24} />
                  {r.reviewer.full_name} <span className="text-ink-mute">· {r.listing?.title} · {formatDate(r.created_at)}</span></figcaption>
              </figure>
            ))}
          </div>
        ) : <p className="text-sm text-ink-soft">Reviews only come from students who completed an exchange with {isMe ? "you" : "this person"}. No reviews yet.</p>}
      </section>
    </div>
  );
}
