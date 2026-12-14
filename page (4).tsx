import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getFeed, getSavedIds } from "@/lib/queries";
import { Landing } from "@/components/Landing";
import { ListingGrid, ListingRail } from "@/components/ListingCard";
import { EmptyState, SectionHeading } from "@/components/ui";
import { ArrowIcon, SearchIcon } from "@/components/Icons";
import { cn } from "@/lib/utils";
import type { ListingCard } from "@/lib/types";

type Scope = "campus" | "nearby" | "all";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Home({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return <Landing />;
  if (!viewer.profile.onboarded || !viewer.college) redirect("/onboarding");

  const { scope: rawScope } = await searchParams;
  const scope: Scope = rawScope === "nearby" || rawScope === "all" ? rawScope : "campus";
  const supabase = await createClient();
  const me = viewer.user.id;
  const college = viewer.college;

  // Colleges in the same city (excluding mine) = "nearby".
  const { data: nearbyRows } = await supabase.from("colleges").select("id, short_name")
    .eq("is_active", true).ilike("city", college.city).neq("id", college.id);
  const nearbyIds = (nearbyRows ?? []).map((c) => c.id as string);

  const scoped = scope === "campus" ? { collegeId: college.id } : scope === "nearby" ? { collegeIds: [college.id, ...nearbyIds] } : {};

  // "Recommended": categories the user follows or has saved from before.
  const [{ data: settings }, { data: savedCats }] = await Promise.all([
    supabase.from("user_settings").select("followed_category_ids").eq("user_id", me).single(),
    supabase.from("wishlists").select("listing:listings(category_id)").eq("user_id", me).limit(30),
  ]);
  const catIds = new Set<number>(settings?.followed_category_ids ?? []);
  (savedCats ?? []).forEach((r) => { const l = r.listing as unknown as { category_id: number } | null; if (l) catIds.add(l.category_id); });
  const categories = await getCategories();
  const recSlugs = categories.filter((c) => catIds.has(c.id)).map((c) => c.slug);

  const [recent, trending, recommended, affordable, books, tech, hostel, nearby, savedIds] = await Promise.all([
    getFeed({ ...scoped }, { limit: 12 }),
    getFeed({ ...scoped, excludeSeller: me }, { limit: 10, order: "popular" }),
    recSlugs.length ? getFeed({ ...scoped, categorySlugs: recSlugs, excludeSeller: me }, { limit: 10 }) : Promise.resolve([] as ListingCard[]),
    getFeed({ ...scoped, maxPrice: 500 }, { limit: 10 }),
    getFeed({ ...scoped, categorySlugs: ["textbooks"] }, { limit: 8 }),
    getFeed({ ...scoped, categorySlugs: ["laptops", "electronics", "calculators"] }, { limit: 10 }),
    getFeed({ ...scoped, categorySlugs: ["hostel", "furniture"] }, { limit: 10 }),
    nearbyIds.length && scope === "campus" ? getFeed({ collegeIds: nearbyIds }, { limit: 10 }) : Promise.resolve([] as ListingCard[]),
    getSavedIds(me),
  ]);
  const trendingReal = trending.filter((t) => t.save_count + t.view_count > 0);
  const firstName = viewer.profile.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="wrap pt-6 sm:pt-10">
      {/* Greeting + search */}
      <section className="animate-rise">
        <p className="eyebrow">{college.short_name} · {college.city}</p>
        <h1 className="mt-2 font-display text-[40px] leading-[1] sm:text-[56px]">{greeting()}, {firstName}.</h1>
        <form action="/search" className="relative mt-5 md:hidden" role="search">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-mute" />
          <input name="q" placeholder="What do you need this semester?" aria-label="Search listings"
            className="h-12 w-full rounded-full border border-line bg-card pl-12 pr-4 placeholder:text-ink-mute focus:border-ink focus:outline-none" />
        </form>
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto" role="tablist" aria-label="Community">
          {([["campus", `My campus · ${college.short_name}`], ["nearby", `Nearby in ${college.city}`], ["all", "All colleges"]] as const).map(([k, label]) => (
            <Link key={k} href={k === "campus" ? "/" : `/?scope=${k}`} role="tab" aria-selected={scope === k} className={cn("chip", scope === k && "chip-on")}>{label}</Link>
          ))}
        </div>
      </section>

      {/* Editorial promo — asymmetric */}
      <section className="mt-8 grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <Link href="/listings/new" className="group relative overflow-hidden rounded-card bg-ink p-7 text-paper sm:p-9">
          <p className="eyebrow !text-paper/60">Semester ending?</p>
          <h2 className="mt-3 max-w-md font-display text-[38px] leading-[.95] sm:text-[48px]">Turn last semester’s books into <em className="text-loop">next semester’s chai money.</em></h2>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium">List an item in a minute <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          <svg className="absolute -bottom-10 -right-10 h-48 w-48 text-loop/25" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
        </Link>
        <div className="grid grid-cols-2 gap-3">
          {categories.slice(0, 4).map((c, i) => (
            <Link key={c.id} href={`/search?category=${c.slug}`} className={cn("flex items-end rounded-card p-4 transition hover:-translate-y-0.5",
              ["bg-loop-tint", "bg-card border border-line", "bg-moss-tint", "bg-amber-tint"][i])}>
              <span className="font-display text-[22px] leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {categories.slice(4).map((c) => <Link key={c.id} href={`/search?category=${c.slug}`} className="chip">{c.name}</Link>)}
      </div>

      {/* Recently listed */}
      <section className="mt-14">
        <SectionHeading eyebrow="Fresh on the loop" title="Recently listed" href={scope === "campus" ? `/search?sort=new&college=${college.id}` : "/search?sort=new"} />
        {recent.length ? <ListingGrid items={recent} savedIds={savedIds} masonry showCollege={scope !== "campus"} /> : (
          <EmptyState title="Your campus is quiet — for now" body={`Nothing listed at ${college.short_name} yet. Be the first: the earliest listings get the most eyes.`}
            action={{ href: "/listings/new", label: "List the first item" }} />
        )}
      </section>

      {trendingReal.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow="Most saved & viewed" title="Trending" /><ListingRail items={trendingReal} savedIds={savedIds} /></section>
      )}
      {recommended.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow="Based on what you save & follow" title="Recommended for you" /><ListingRail items={recommended} savedIds={savedIds} /></section>
      )}
      {affordable.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow="Under ₹500" title="Affordable finds" href="/search?max=500&sort=price_asc" /><ListingRail items={affordable} savedIds={savedIds} /></section>
      )}
      {books.length > 0 && (
        <section className="mt-14 rounded-card bg-loop-tint/60 p-5 sm:p-8">
          <SectionHeading eyebrow="Search by title, author or subject" title="The textbook exchange" href="/search?category=textbooks" />
          <ListingGrid items={books.slice(0, 4)} savedIds={savedIds} />
        </section>
      )}
      {tech.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow="Laptops, calculators, audio" title="Electronics & accessories" href="/search?category=electronics" /><ListingRail items={tech} savedIds={savedIds} /></section>
      )}
      {hostel.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow="Room, kitchen, furniture" title="Hostel essentials" href="/search?category=hostel" /><ListingRail items={hostel} savedIds={savedIds} /></section>
      )}
      {nearby.length > 0 && (
        <section className="mt-14"><SectionHeading eyebrow={`Other colleges in ${college.city}`} title="Nearby campuses" href="/?scope=nearby" /><ListingRail items={nearby} savedIds={savedIds} /></section>
      )}
    </div>
  );
}
