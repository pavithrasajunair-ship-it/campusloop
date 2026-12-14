import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getConversations } from "@/lib/conversations";
import { Avatar, EmptyState, Notice, Stars, VerifiedBadge } from "@/components/ui";
import { ChatIcon, EyeIcon, HeartIcon } from "@/components/Icons";
import { STATUS_LABEL, cn, formatDate, formatPrice, publicImageUrl, timeAgo } from "@/lib/utils";
import type { Listing, Review } from "@/lib/types";

export const metadata = { title: "Dashboard" };
type Tab = "active" | "sold" | "reviews";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const viewer = await requireMember();
  const me = viewer.user.id;
  const { tab: t } = await searchParams;
  const tab: Tab = t === "sold" || t === "reviews" ? t : "active";
  const supabase = await createClient();

  const [{ data: listingRows }, { data: reviewRows }, { count: savedCount }, convs] = await Promise.all([
    supabase.from("listings").select("*, images:listing_images(storage_path, position)").eq("seller_id", me).order("created_at", { ascending: false }),
    supabase.from("reviews").select("*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url), listing:listings(title)").eq("reviewee_id", me).order("created_at", { ascending: false }),
    supabase.from("wishlists").select("listing_id", { count: "exact", head: true }).eq("user_id", me),
    getConversations(me),
  ]);
  const listings = (listingRows ?? []) as (Listing & { images: { storage_path: string; position: number }[] })[];
  const reviews = (reviewRows ?? []) as (Review & { reviewer: { id: string; full_name: string | null; avatar_url: string | null }; listing: { title: string } })[];
  const live = listings.filter((l) => l.status !== "sold");
  const sold = listings.filter((l) => l.status === "sold");
  const totals = listings.reduce((a, l) => ({ views: a.views + l.view_count, saves: a.saves + l.save_count, enquiries: a.enquiries + l.enquiry_count }), { views: 0, saves: 0, enquiries: 0 });
  const earned = sold.reduce((a, l) => a + l.price, 0);
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const unreadChats = convs.filter((c) => c.unread).length;
  const shown = tab === "sold" ? sold : live;
  const p = viewer.profile;

  return (
    <div className="wrap py-8">
      {/* Profile strip */}
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={p.full_name} path={p.avatar_url} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[36px] leading-none sm:text-[44px]">{p.full_name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            {viewer.college.short_name}{p.course && ` · ${p.course}`}{p.year_of_study && ` · Year ${p.year_of_study}`}
            <VerifiedBadge status={p.verification_status} />
          </p>
        </div>
        <div className="flex gap-2"><Link href={`/profile/${me}`} className="btn-ghost btn-sm">View public profile</Link><Link href="/settings" className="btn-ghost btn-sm">Settings</Link></div>
      </div>
      {p.verification_status !== "verified" && (
        <div className="mt-5"><Notice>
          {p.verification_status === "pending" ? "Confirm your email address to finish student verification." :
            viewer.college.email_domains.length ? `Your profile isn’t verified. Verification needs an account registered with a @${viewer.college.email_domains[0]} email.` :
            `Student-email verification isn’t available for ${viewer.college.short_name} yet.`}
        </Notice></div>
      )}

      {/* Seller analytics */}
      <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { k: "Listing views", v: totals.views, i: <EyeIcon className="h-4 w-4" /> },
          { k: "Times saved", v: totals.saves, i: <HeartIcon className="h-4 w-4" /> },
          { k: "Enquiries", v: totals.enquiries, i: <ChatIcon className="h-4 w-4" /> },
          { k: "Sold (self-reported)", v: `${sold.length} · ${formatPrice(earned)}`, i: <span className="text-xs">₹</span> },
        ].map((s, i) => (
          <div key={s.k} className={cn("rounded-card p-5", i === 0 ? "bg-ink text-paper" : "border border-line bg-card")}>
            <p className={cn("flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider", i === 0 ? "text-paper/60" : "text-ink-mute")}>{s.i}{s.k}</p>
            <p className="mt-2 text-[28px] font-semibold tracking-tight">{s.v}</p>
          </div>
        ))}
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <Link href="/messages" className="panel flex items-center justify-between p-4 hover:border-ink/40"><span>Messages</span><span className="text-sm text-ink-mute">{unreadChats ? <b className="text-loop">{unreadChats} unread</b> : `${convs.length} chats`}</span></Link>
        <Link href="/saved" className="panel flex items-center justify-between p-4 hover:border-ink/40"><span>Saved items</span><span className="text-sm text-ink-mute">{savedCount ?? 0}</span></Link>
        <Link href="/notifications" className="panel flex items-center justify-between p-4 hover:border-ink/40"><span>Notifications</span><span className="text-sm text-ink-mute">→</span></Link>
      </section>

      {/* Tabs */}
      <div className="mt-10 flex gap-2 border-b border-line" role="tablist">
        {([["active", `Active · ${live.length}`], ["sold", `Sold · ${sold.length}`], ["reviews", `Reviews · ${reviews.length}`]] as const).map(([k, l]) => (
          <Link key={k} href={k === "active" ? "/dashboard" : `/dashboard?tab=${k}`} role="tab" aria-selected={tab === k}
            className={cn("-mb-px border-b-2 px-3 pb-3 text-sm font-medium", tab === k ? "border-ink text-ink" : "border-transparent text-ink-mute hover:text-ink")}>{l}</Link>
        ))}
      </div>

      <div className="mt-6">
        {tab === "reviews" ? (
          reviews.length ? (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm"><Stars value={avg} /> <b>{avg.toFixed(1)}</b> average from {reviews.length} exchange{reviews.length > 1 ? "s" : ""}</p>
              {reviews.map((r) => (
                <div key={r.id} className="panel flex gap-3 p-4">
                  <Avatar name={r.reviewer.full_name} path={r.reviewer.avatar_url} size={36} />
                  <div><p className="flex items-center gap-2 text-sm font-medium">{r.reviewer.full_name} <Stars value={r.rating} /></p>
                    <p className="text-xs text-ink-mute">For “{r.listing.title}” · {formatDate(r.created_at)}</p>
                    {r.comment && <p className="mt-1.5 text-sm text-ink-soft">{r.comment}</p>}</div>
                </div>
              ))}
            </div>
          ) : <EmptyState art="loop" title="No reviews yet" body="When you mark an item as sold to a buyer from your chats, you can both review the exchange." />
        ) : shown.length ? (
          <div className="overflow-hidden rounded-card border border-line bg-card">
            {shown.map((l) => {
              const cover = l.images.sort((a, b) => a.position - b.position)[0]?.storage_path;
              return (
                <Link key={l.id} href={`/listings/${l.id}`} className="flex items-center gap-4 border-b border-line p-3 last:border-0 hover:bg-paper sm:p-4">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={publicImageUrl(cover)!} alt="" className={cn("h-16 w-16 shrink-0 rounded-xl object-cover", l.status === "sold" && "grayscale")} />
                  ) : <span className="h-16 w-16 shrink-0 rounded-xl bg-line" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.title}</p>
                    <p className="text-sm text-ink-mute">{formatPrice(l.price)} · {STATUS_LABEL[l.status]} · {l.status === "sold" && l.sold_at ? `sold ${timeAgo(l.sold_at)}` : `listed ${timeAgo(l.created_at)}`}</p>
                    {l.moderation_status !== "approved" && <p className="text-xs font-medium text-loop-deep">{l.moderation_status === "flagged" ? "Under review" : "Removed by moderators"}</p>}
                  </div>
                  <div className="hidden gap-5 text-center text-xs text-ink-mute sm:flex">
                    <div><b className="block text-base text-ink">{l.view_count}</b>views</div>
                    <div><b className="block text-base text-ink">{l.save_count}</b>saves</div>
                    <div><b className="block text-base text-ink">{l.enquiry_count}</b>chats</div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : tab === "sold" ? <EmptyState title="Nothing sold yet" body="Items you mark as sold stay visible to others with a Sold label." />
          : <EmptyState title="You’re not selling anything" body="That calculator in your drawer could be someone’s exam-day lifesaver." action={{ href: "/listings/new", label: "List an item" }} />}
      </div>
    </div>
  );
}
