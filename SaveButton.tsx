"use client";
import { useState, useTransition } from "react";
import { toggleWishlist } from "@/actions/social";
import { HeartIcon } from "./Icons";
import { cn } from "@/lib/utils";

export function SaveButton({ listingId, initial, variant = "overlay" }: { listingId: string; initial: boolean; variant?: "overlay" | "full" }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const next = !saved;
    setSaved(next); setErr(null);
    start(async () => {
      const r = await toggleWishlist(listingId, next);
      if (!r.ok) { setSaved(!next); setErr(r.error); }
    });
  };

  if (variant === "full") {
    return (
      <button onClick={onClick} disabled={pending} className={cn("btn-ghost w-full", saved && "border-loop text-loop")} aria-pressed={saved} title={err ?? undefined}>
        <HeartIcon filled={saved} className="h-[18px] w-[18px]" />{saved ? "Saved" : "Save"}
      </button>
    );
  }
  return (
    <button onClick={onClick} disabled={pending} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save item"}
      className={cn("grid h-9 w-9 place-items-center rounded-full bg-card/90 backdrop-blur transition hover:scale-105",
        saved ? "text-loop" : "text-ink")}>
      <HeartIcon filled={saved} className="h-[18px] w-[18px]" />
    </button>
  );
}
