import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CollegeForm, ListingModeration, ReportResolution, SuspendToggle } from "@/components/AdminControls";
import { VerifiedBadge } from "@/components/ui";
import { cn, formatDate, formatPrice, timeAgo } from "@/lib/utils";
import type { College, Verification } from "@/lib/types";

export const metadata = { title: "Admin" };
const TABS = ["overview", "reports", "listings", "users", "colleges"] as const;
type Tab = (typeof TABS)[number];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; status?: string }> }) {
  await requireAdmin(); // UI gate; every action is re-checked in the database
  const sp = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as Tab) : "overview";
  const supabase = await createClient();
  const q = (sp.q ?? "").replace(/[%_,()]/g, " ").trim().slice(0, 60);

  return (
    <div className="wrap py-8">
      <p className="eyebrow">Moderation console</p>
      <h1 className="mt-2 font-display text-[44px] leading-none">Admin</h1>
      <nav className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {TABS.map((t) => <Link key={t} href={`/admin?tab=${t}`} className={cn("chip capitalize", tab === t && "chip-on")}>{t}</Link>)}
      </nav>
      <div className="mt-8">
        {tab === "overview" && <Overview supabase={supabase} />}
        {tab === "reports" && <Reports supabase={supabase} status={sp.status === "closed" ? "closed" : "open"} />}
        {tab === "listings" && <Listings supabase={supabase} q={q} status={sp.status} />}
        {tab === "users" && <Users supabase={supabase} q={q} />}
        {tab === "colleges" && <Colleges supabase={supabase} />}
      </div>
    </div>
  );
}

type SB = Awaited<ReturnType<typeof createClient>>;
const th = "px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-ink-mute";
const td = "px-4 py-3 align-top";

async function Overview({ supabase }: { supabase: SB }) {
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) return <p className="text-loop-deep">{error.message}</p>;
  const s = data as Record<string, number>;
  const cards: [string, number][] = [
    ["Students", s.users], ["Verified students", s.verified_users], ["Active listings", s.active_listings], ["Open reports", s.open_reports],
    ["Sales reported (all time)", s.sold_listings], ["Sales reported (30 days)", s.sold_last_30d], ["New listings (7 days)", s.new_listings_7d],
    ["Conversations", s.conversations], ["Messages (7 days)", s.messages_7d], ["Suspended", s.suspended_users],
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map(([k, v], i) => (
          <div key={k} className={cn("rounded-card p-4", i === 3 && v > 0 ? "bg-loop text-white" : "border border-line bg-card")}>
            <p className={cn("text-xs", i === 3 && v > 0 ? "text-white/80" : "text-ink-mute")}>{k}</p><p className="mt-1 text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-ink-mute">Sales are what sellers mark as sold. CampusLoop doesn’t process payments, so we can’t confirm them independently.</p>
    </>
  );
}

async function Reports({ supabase, status }: { supabase: SB; status: "open" | "closed" }) {
  let query = supabase.from("reports").select(`*, reporter:profiles!reports_reporter_id_fkey(full_name),
    listing:listings(id, title, seller_id, moderation_status), reported:profiles!reports_reported_user_id_fkey(id, full_name)`)
    .order("created_at", { ascending: false }).limit(100);
  query = status === "open" ? query.eq("status", "open") : query.neq("status", "open");
  const { data } = await query;
  type R = { id: string; reason: string; details: string | null; status: string; created_at: string; resolution_note: string | null;
    reporter: { full_name: string | null } | null; listing: { id: string; title: string; seller_id: string; moderation_status: string } | null; reported: { id: string; full_name: string | null } | null };
  const rows = (data ?? []) as unknown as R[];
  return (
    <div>
      <div className="mb-4 flex gap-2"><Link href="/admin?tab=reports" className={cn("chip", status === "open" && "chip-on")}>Open</Link><Link href="/admin?tab=reports&status=closed" className={cn("chip", status === "closed" && "chip-on")}>Resolved</Link></div>
      {rows.length === 0 ? <p className="text-ink-soft">No {status} reports. 🎉</p> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="panel p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-loop-tint px-2.5 py-0.5 text-xs font-semibold uppercase text-loop-deep">{r.reason}</span>
                {r.listing ? <Link href={`/listings/${r.listing.id}`} className="font-medium underline-offset-4 hover:underline">Listing: {r.listing.title}</Link>
                  : r.reported && <Link href={`/profile/${r.reported.id}`} className="font-medium underline-offset-4 hover:underline">User: {r.reported.full_name}</Link>}
                {r.listing && <span className="text-xs text-ink-mute">({r.listing.moderation_status})</span>}
                <span className="ml-auto text-xs text-ink-mute">by {r.reporter?.full_name ?? "—"} · {timeAgo(r.created_at)}</span>
              </div>
              {r.details && <p className="mt-2 text-sm text-ink-soft">“{r.details}”</p>}
              {status === "open"
                ? <div className="mt-3"><ReportResolution id={r.id} listingId={r.listing?.id ?? null} userId={r.reported?.id ?? r.listing?.seller_id ?? null} /></div>
                : <p className="mt-2 text-xs text-ink-mute">{r.status}{r.resolution_note && ` — ${r.resolution_note}`}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function Listings({ supabase, q, status }: { supabase: SB; q: string; status?: string }) {
  let query = supabase.from("listings").select("id, title, price, status, moderation_status, created_at, seller:profiles!listings_seller_id_fkey(full_name), college:colleges(short_name)")
    .order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("title", `%${q}%`);
  if (status === "flagged" || status === "removed" || status === "approved") query = query.eq("moderation_status", status);
  const { data } = await query;
  type L = { id: string; title: string; price: number; status: string; moderation_status: string; created_at: string; seller: { full_name: string | null } | null; college: { short_name: string } | null };
  return (
    <div>
      <form className="mb-4 flex flex-wrap gap-2"><input type="hidden" name="tab" value="listings" />
        <input name="q" defaultValue={q} placeholder="Search titles" className="field !h-10 max-w-xs text-sm" />
        <select name="status" defaultValue={status ?? ""} className="field !h-10 !w-auto text-sm"><option value="">All</option><option value="flagged">Flagged</option><option value="removed">Removed</option><option value="approved">Approved</option></select>
        <button className="btn-primary btn-sm">Filter</button></form>
      <div className="overflow-x-auto rounded-card border border-line bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line"><tr><th className={th}>Listing</th><th className={th}>Seller</th><th className={th}>Price</th><th className={th}>State</th><th className={th}>Actions</th></tr></thead>
          <tbody>{((data ?? []) as unknown as L[]).map((l) => (
            <tr key={l.id} className="border-b border-line last:border-0">
              <td className={td}><Link href={`/listings/${l.id}`} className="font-medium hover:underline">{l.title}</Link><p className="text-xs text-ink-mute">{l.college?.short_name} · {formatDate(l.created_at)}</p></td>
              <td className={td}>{l.seller?.full_name}</td><td className={td}>{formatPrice(l.price)}</td>
              <td className={td}><span className="text-xs">{l.status} · <b className={l.moderation_status !== "approved" ? "text-loop-deep" : ""}>{l.moderation_status}</b></span></td>
              <td className={td}><ListingModeration id={l.id} status={l.moderation_status} /></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

async function Users({ supabase, q }: { supabase: SB; q: string }) {
  let query = supabase.from("profiles").select("id, full_name, verification_status, is_suspended, created_at, onboarded, college:colleges(short_name)").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("full_name", `%${q}%`);
  const { data } = await query;
  type U = { id: string; full_name: string | null; verification_status: Verification; is_suspended: boolean; created_at: string; onboarded: boolean; college: { short_name: string } | null };
  return (
    <div>
      <form className="mb-4 flex gap-2"><input type="hidden" name="tab" value="users" /><input name="q" defaultValue={q} placeholder="Search by name" className="field !h-10 max-w-xs text-sm" /><button className="btn-primary btn-sm">Search</button></form>
      <div className="overflow-x-auto rounded-card border border-line bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line"><tr><th className={th}>Student</th><th className={th}>College</th><th className={th}>Joined</th><th className={th}>Status</th><th className={th}></th></tr></thead>
          <tbody>{((data ?? []) as unknown as U[]).map((u) => (
            <tr key={u.id} className="border-b border-line last:border-0">
              <td className={td}><Link href={`/profile/${u.id}`} className="font-medium hover:underline">{u.full_name ?? "(no name)"}</Link> <VerifiedBadge status={u.verification_status} compact /></td>
              <td className={td}>{u.college?.short_name ?? <span className="text-ink-mute">not onboarded</span>}</td>
              <td className={td}>{formatDate(u.created_at)}</td>
              <td className={td}>{u.is_suspended ? <b className="text-loop-deep">Suspended</b> : "Active"}</td>
              <td className={td}><SuspendToggle id={u.id} suspended={u.is_suspended} /></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

async function Colleges({ supabase }: { supabase: SB }) {
  const { data } = await supabase.from("colleges").select("*").order("name");
  const colleges = (data ?? []) as College[];
  return (
    <div className="space-y-6">
      <div className="panel p-5"><h2 className="mb-3 font-display text-2xl">Add a college community</h2><CollegeForm /></div>
      <p className="text-sm text-ink-soft">Only add email domains you have confirmed belong exclusively to students. A domain here verifies everyone who confirms an address on it.</p>
      {colleges.map((c) => (
        <details key={c.id} className="panel p-4">
          <summary className="cursor-pointer text-sm"><b>{c.name}</b> · {c.city} · {c.email_domains.length ? c.email_domains.join(", ") : "no verification"} {!c.is_active && <span className="text-loop-deep">· inactive</span>}</summary>
          <div className="mt-4"><CollegeForm college={c} /></div>
        </details>
      ))}
    </div>
  );
}
