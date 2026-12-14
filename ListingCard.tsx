import Link from "next/link";
import type { ListingCard as Card } from "@/lib/types";
import { CONDITION_LABEL, cn, formatPrice, publicImageUrl, timeAgo } from "@/lib/utils";
import { SaveButton } from "./SaveButton";
import { ShieldIcon } from "./Icons";

export function ListingCard({ item, saved, tall, showCollege = true }: { item: Card; saved?: boolean; tall?: boolean; showCollege?: boolean }) {
  const img = publicImageUrl(item.cover_path);
  const sold = item.status === "sold";
  const discount = item.original_price && item.original_price > item.price
    ? Math.round((1 - item.price / item.original_price) * 100) : 0;

  return (
    <Link href={`/listings/${item.id}`} className="group block break-inside-avoid animate-rise">
      <div className={cn("relative overflow-hidden rounded-card bg-line", tall ? "aspect-[3/4]" : "aspect-[4/5]")}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={item.title} loading="lazy"
            className={cn("h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]", sold && "grayscale opacity-70")} />
        ) : (
          <div className="grid h-full place-items-center font-display text-4xl text-ink-mute">{item.title[0]}</div>
        )}
        <div className="absolute right-2.5 top-2.5"><SaveButton listingId={item.id} initial={!!saved} /></div>
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-ink px-3 py-1 text-sm font-semibold text-paper">{formatPrice(item.price)}</span>
          {discount >= 20 && !sold && <span className="rounded-full bg-loop px-2 py-1 text-xs font-semibold text-white">−{discount}%</span>}
        </div>
        {sold && <span className="absolute left-2.5 top-2.5 rounded-full bg-paper px-3 py-1 text-xs font-bold uppercase tracking-wider">Sold</span>}
        {item.status === "reserved" && <span className="absolute left-2.5 top-2.5 rounded-full bg-amber-tint px-3 py-1 text-xs font-semibold text-amber">Reserved</span>}
      </div>
      <div className="px-0.5 pt-2.5">
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug group-hover:underline group-hover:underline-offset-4">{item.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-mute">
          <span>{CONDITION_LABEL[item.condition]}</span><span aria-hidden>·</span>
          {showCollege && <><span className="truncate">{item.college_short}</span><span aria-hidden>·</span></>}
          <span className="shrink-0">{timeAgo(item.created_at)}</span>
          {item.seller_verification === "verified" && <ShieldIcon className="h-3.5 w-3.5 shrink-0 text-moss" />}
        </p>
      </div>
    </Link>
  );
}

export function ListingGrid({ items, savedIds, masonry, showCollege }: { items: Card[]; savedIds: Set<string>; masonry?: boolean; showCollege?: boolean }) {
  if (masonry) {
    return (
      <div className="columns-2 gap-3 sm:columns-3 sm:gap-5 lg:columns-4 [&>*]:mb-6">
        {items.map((it, i) => <ListingCard key={it.id} item={it} saved={savedIds.has(it.id)} tall={i % 3 === 0} showCollege={showCollege} />)}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
      {items.map((it) => <ListingCard key={it.id} item={it} saved={savedIds.has(it.id)} showCollege={showCollege} />)}
    </div>
  );
}

export function ListingRail({ items, savedIds }: { items: Card[]; savedIds: Set<string> }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:-mx-6 sm:gap-5 sm:px-6">
      {items.map((it) => (
        <div key={it.id} className="w-[44%] shrink-0 snap-start sm:w-[230px]"><ListingCard item={it} saved={savedIds.has(it.id)} /></div>
      ))}
    </div>
  );
}

export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4" aria-busy>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}><div className="skeleton aspect-[4/5] rounded-card" /><div className="skeleton mt-3 h-4 w-3/4 rounded" /><div className="skeleton mt-2 h-3 w-1/2 rounded" /></div>
      ))}
    </div>
  );
}
