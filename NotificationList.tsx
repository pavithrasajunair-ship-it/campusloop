"use client";
import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead, markNotificationRead } from "@/actions/social";
import type { Notification } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

const ICON: Record<string, string> = { message: "❝", price_drop: "↓", saved_status: "♡", new_listing: "✦", review: "★", moderation: "!", system: "•" };

export function NotificationList({ items }: { items: Notification[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const unread = items.filter((n) => !n.read_at).length;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-soft">{unread ? `${unread} unread` : "You’re all caught up"}</p>
        {unread > 0 && <button disabled={pending} onClick={() => start(async () => { await markAllNotificationsRead(); router.refresh(); })} className="btn-ghost btn-sm">Mark all read</button>}
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
        {items.map((n) => (
          <li key={n.id}>
            <Link href={n.link ?? "#"} onClick={() => !n.read_at && markNotificationRead(n.id)} className={cn("flex gap-4 p-4 transition hover:bg-paper", !n.read_at && "bg-loop-tint/40")}>
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg", n.read_at ? "bg-paper text-ink-mute" : "bg-loop text-white")} aria-hidden>{ICON[n.type] ?? "•"}</span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", !n.read_at && "font-semibold")}>{n.title}</p>
                {n.body && <p className="truncate text-sm text-ink-soft">{n.body}</p>}
                <p className="mt-0.5 text-xs text-ink-mute">{timeAgo(n.created_at)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
