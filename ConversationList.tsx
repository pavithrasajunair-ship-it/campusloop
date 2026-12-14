"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "./ui";
import { cn, publicImageUrl, timeAgo } from "@/lib/utils";

export type ConvItem = {
  id: string; unread: boolean; last_message_at: string; last_message_preview: string | null; iAmBuyer: boolean; cover: string | null;
  other: { full_name: string | null; avatar_url: string | null } | null; listing: { title: string; status: string } | null;
};

export function MessagesShell({ items, children }: { items: ConvItem[]; children: React.ReactNode }) {
  const path = usePathname();
  const inThread = path !== "/messages";
  return (
    <div className="wrap grid gap-0 py-4 md:grid-cols-[340px_1fr] md:gap-6 md:py-8">
      <aside className={cn(inThread && "hidden md:block")}>
        <h1 className="mb-4 font-display text-[40px] leading-none">Messages</h1>
        {items.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-sm text-ink-soft">No conversations yet. Tap <b>Message seller</b> on any listing to start one. Your contact details stay private.</p>
        ) : (
          <ul className="space-y-1">
            {items.map((c) => {
              const active = path === `/messages/${c.id}`;
              return (
                <li key={c.id}>
                  <Link href={`/messages/${c.id}`} className={cn("flex items-center gap-3 rounded-card p-3 transition", active ? "bg-ink text-paper" : "hover:bg-card")}>
                    <div className="relative">
                      <Avatar name={c.other?.full_name ?? null} path={c.other?.avatar_url ?? null} size={44} />
                      {c.cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={publicImageUrl(c.cover)!} alt="" className="absolute -bottom-1 -right-1 h-6 w-6 rounded-md border-2 border-paper object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.other?.full_name ?? "Student"}</p>
                        <span className={cn("shrink-0 text-[11px]", active ? "text-paper/60" : "text-ink-mute")}>{timeAgo(c.last_message_at)}</span>
                      </div>
                      <p className={cn("truncate text-xs", active ? "text-paper/70" : "text-ink-mute")}>{c.iAmBuyer ? "Buying" : "Selling"} · {c.listing?.title}</p>
                      <p className={cn("truncate text-sm", active ? "text-paper/80" : c.unread ? "text-ink" : "text-ink-soft")}>{c.last_message_preview ?? "Say hi 👋"}</p>
                    </div>
                    {c.unread && !active && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-loop" aria-label="Unread" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
      <section className={cn(!inThread && "hidden md:block")}>{children}</section>
    </div>
  );
}
