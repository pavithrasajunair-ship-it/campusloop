"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setBlocked } from "@/actions/social";

export function BlockButton({ userId, blocked, className }: { userId: string; blocked: boolean; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} className={className ?? "text-sm text-ink-mute hover:text-ink"}
      onClick={() => {
        if (!blocked && !confirm("Block this user? They won’t be able to message you.")) return;
        start(async () => { await setBlocked(userId, !blocked); router.refresh(); });
      }}>
      {pending ? "…" : blocked ? "Unblock" : "Block user"}
    </button>
  );
}
