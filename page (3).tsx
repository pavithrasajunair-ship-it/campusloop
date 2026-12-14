import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getSavedIds } from "@/lib/queries";
import { ListingGrid } from "@/components/ListingCard";
import { EmptyState } from "@/components/ui";
import { AutoSubmitSelect, RememberSearch, SearchBox } from "@/components/SearchBits";
import { SlidersIcon } from "@/components/Icons";
import { CONDITION_LABEL, cn, sanitizeQuery } from "@/lib/utils";
import type { Condition, ListingCard } from "@/lib/types";

export const metadata = { title: "Search" };
const PAGE = 24;
type SP = { q?: string; category?: string; college?: string; condition?: string; min?: string; max?: string; sort?: string; page?: string; sold?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  // Normalise: repeated params (e.g. several condition checkboxes) become one comma-separated value.
  const sp: SP = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v]));
  const viewer = await requireMember();
  const supabase = await createClient();
  const q = sanitizeQuery(sp.q ?? "");
  const sort = ["new", "price_asc", "price_desc"].includes(sp.sort ?? "") ? sp.sort! : "new";
  const page = Math.max(1, Math.min(200, Number(sp.page) || 1));
  const conditions = (sp.condition ?? "").split(",").filter((c): c is Condition => c in CONDITION_LABEL);
  const min = sp.min && /^\d+$/.test(sp.min) ? Number(sp.min) : undefined;
  const max = sp.max && /^\d+$/.test(sp.max) ? Number(sp.max) : undefined;
  const showSold = sp.sold !== "0";

  const [categories, { data: colleges }, savedIds] = await Promise.all([
    getCategories(),
    supabase.from("colleges").select("id, short_name, city").eq("is_active", true).order("short_name"),
    getSavedIds(viewer.user.id),
  ]);
  // College scope — defaults to the viewer's own college.
  const collegeParam = sp.college ?? viewer.college.id;
  const nearbyIds = (colleges ?? []).filter((c) => c.city.toLowerCase() === viewer.college.city.toLowerCase()).map((c) => c.id);
  const category = categories.find((c) => c.slug === sp.category);

  let query = (q ? supabase.rpc("search_listings", { q }, { count: "exact" }) : supabase.from("listing_cards").select("*", { count: "exact" }))
    .eq("moderation_status", "approved");
  if (collegeParam === "nearby") query = query.in("college_id", nearbyIds);
  else if (collegeParam !== "all" && /^[0-9a-f-]{36}$/i.test(collegeParam)) query = query.eq("college_id", collegeParam);
  if (category) query = query.eq("category_id", category.id);
  if (conditions.length) query = query.in("condition", conditions);
  if (min !== undefined) query = query.gte("price", min);
  if (max !== undefined) query = query.lte("price", max);
  if (!showSold) query = query.neq("status", "sold");
  query = query.order("status", { ascending: true }); // available first, sold stays visible at the end
  query = sort === "price_asc" ? query.order("price", { ascending: true }) : sort === "price_desc" ? query.order("price", { ascending: false }) : query;
  query = query.order("created_at", { ascending: false });
  const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
  const items = (data ?? []) as ListingCard[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  const params = (patch: Partial<Record<keyof SP, string | undefined>>) => {
    const u = new URLSearchParams();
    const merged = { ...sp, ...patch };
    Object.entries(merged).forEach(([k, v]) => { if (v) u.set(k, v); });
    return `/search?${u.toString()}`;
  };
  const hidden = Object.fromEntries(Object.entries({ category: sp.category, college: sp.college, condition: sp.condition, min: sp.min, max: sp.max, sort: sp.sort, sold: sp.sold }).filter(([, v]) => v)) as Record<string, string>;
  const scopeLabel = collegeParam === "all" ? "all colleges" : collegeParam === "nearby" ? `colleges in ${viewer.college.city}` : (colleges ?? []).find((c) => c.id === collegeParam)?.short_name ?? "your college";
  const activeFilters = [category, conditions.length, min, max, !showSold].filter(Boolean).length;

  return (
    <div className="wrap py-6 sm:py-10">
      <RememberSearch q={q} />
      <h1 className="mb-5 font-display text-[40px] leading-none sm:text-[52px]">{q ? <>Results for <em className="text-loop">“{q}”</em></> : category ? category.name : "Browse everything"}</h1>
      <SearchBox defaultValue={q} hidden={hidden} />

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        <Link href={params({ category: undefined, page: undefined })} className={cn("chip", !category && "chip-on")}>All</Link>
        {categories.map((c) => <Link key={c.id} href={params({ category: c.slug, page: undefined })} className={cn("chip", category?.id === c.id && "chip-on")}>{c.name}</Link>)}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <details className="group lg:block" open>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium lg:hidden">
            <SlidersIcon className="h-4 w-4" />Filters {activeFilters > 0 && <span className="rounded-full bg-loop px-2 text-xs text-white">{activeFilters}</span>}
          </summary>
          <form action="/search" className="mt-4 space-y-6 lg:mt-0">
            {q && <input type="hidden" name="q" value={q} />}
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            <div>
              <label className="label" htmlFor="college">College</label>
              <select id="college" name="college" defaultValue={collegeParam} className="field !h-11 text-sm">
                <option value={viewer.college.id}>My college · {viewer.college.short_name}</option>
                <option value="nearby">Nearby · {viewer.college.city}</option>
                <option value="all">All colleges</option>
                <optgroup label="Specific college">
                  {(colleges ?? []).filter((c) => c.id !== viewer.college.id).map((c) => <option key={c.id} value={c.id}>{c.short_name} · {c.city}</option>)}
                </optgroup>
              </select>
            </div>
            <fieldset>
              <legend className="label">Condition</legend>
              <ConditionChecks selected={conditions} />
            </fieldset>
            <fieldset>
              <legend className="label">Price (₹)</legend>
              <div className="flex items-center gap-2">
                <input name="min" type="number" min={0} inputMode="numeric" placeholder="Min" defaultValue={sp.min} className="field !h-11 text-sm" aria-label="Minimum price" />
                <span className="text-ink-mute">–</span>
                <input name="max" type="number" min={0} inputMode="numeric" placeholder="Max" defaultValue={sp.max} className="field !h-11 text-sm" aria-label="Maximum price" />
              </div>
            </fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sold" value="0" defaultChecked={!showSold} className="accent-loop" />Hide sold items</label>
            <input type="hidden" name="sort" value={sort} />
            <div className="flex gap-2">
              <button className="btn-primary btn-sm flex-1">Apply</button>
              <Link href={q ? `/search?q=${encodeURIComponent(q)}` : "/search"} className="btn-ghost btn-sm">Reset</Link>
            </div>
          </form>
        </details>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft" aria-live="polite">{total.toLocaleString("en-IN")} item{total === 1 ? "" : "s"} in {scopeLabel}</p>
            <form action="/search" className="flex items-center gap-2">
              {Object.entries({ ...hidden, q }).filter(([k, v]) => k !== "sort" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <label htmlFor="sort" className="text-sm text-ink-mute">Sort</label>
              <AutoSubmitSelect id="sort" name="sort" defaultValue={sort} className="field !h-10 !w-auto !rounded-full text-sm">
                <option value="new">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
              </AutoSubmitSelect>
              <noscript><button className="btn-ghost btn-sm">Go</button></noscript>
            </form>
          </div>

          {error ? (
            <EmptyState title="Search hit a snag" body="Something went wrong loading results. Try again in a moment." art="search" />
          ) : items.length ? (
            <ListingGrid items={items} savedIds={savedIds} showCollege={collegeParam !== viewer.college.id} />
          ) : (
            <EmptyState art="search" title="Nothing matches — yet"
              body={collegeParam === "all" ? "Try fewer words or loosen the filters. New items are listed every day." : `Nothing at ${scopeLabel} matches. Try searching all colleges, or follow this category in Settings to get notified.`}
              action={collegeParam === "all" ? { href: "/listings/new", label: "Sell something instead" } : { href: params({ college: "all", page: undefined }), label: "Search all colleges" }} />
          )}

          {pages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && <Link href={params({ page: String(page - 1) })} className="btn-ghost btn-sm">← Previous</Link>}
              <span className="px-3 text-sm text-ink-soft">Page {page} of {pages}</span>
              {page < pages && <Link href={params({ page: String(page + 1) })} className="btn-ghost btn-sm">Next →</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function ConditionChecks({ selected }: { selected: Condition[] }) {
  return (
    <div className="space-y-1.5">
      {(Object.keys(CONDITION_LABEL) as Condition[]).map((c) => (
        <label key={c} className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="condition" value={c} defaultChecked={selected.includes(c)} className="accent-loop" />{CONDITION_LABEL[c]}
        </label>
      ))}
    </div>
  );
}
