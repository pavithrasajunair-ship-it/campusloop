import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NotificationList } from "@/components/NotificationList";
import { EmptyState } from "@/components/ui";
import type { Notification } from "@/lib/types";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const viewer = await requireMember();
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("*").eq("user_id", viewer.user.id).order("created_at", { ascending: false }).limit(60);
  const items = (data ?? []) as Notification[];
  return (
    <div className="wrap max-w-2xl py-8">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="font-display text-[44px] leading-none">Notifications</h1>
        <Link href="/settings#notifications" className="text-sm text-ink-soft underline-offset-4 hover:underline">Preferences</Link>
      </div>
      {items.length ? <NotificationList items={items} /> :
        <EmptyState title="No notifications yet" body="Messages, price drops on saved items and new listings in categories you follow will show up here." action={{ href: "/settings#notifications", label: "Choose what to follow" }} />}
    </div>
  );
}
