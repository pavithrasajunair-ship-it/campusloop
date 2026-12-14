"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitReview } from "@/actions/social";
import { StarIcon } from "./Icons";
import { Notice } from "./ui";
import { cn } from "@/lib/utils";

export function ReviewForm({ listingId, listingTitle, revieweeId, name }: { listingId: string; listingTitle: string; revieweeId: string; name: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form className="panel space-y-3 p-5" onSubmit={async (e) => {
      e.preventDefault();
      if (!rating) return setErr("Pick a star rating");
      setBusy(true); setErr(null);
      const r = await submitReview({ listingId, revieweeId, rating, comment: new FormData(e.currentTarget).get("comment") ?? "" });
      setBusy(false);
      if (!r.ok) setErr(r.error); else router.refresh();
    }}>
      <p className="font-medium">How was your exchange with {name}?</p>
      <p className="text-xs text-ink-mute">For “{listingTitle}”. Reviews are public and can’t be edited.</p>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} aria-label={`${i} star${i > 1 ? "s" : ""}`} aria-checked={rating === i} role="radio"
            className={cn("transition", (hover || rating) >= i ? "text-loop" : "text-line")}><StarIcon filled className="h-8 w-8" /></button>
        ))}
      </div>
      <textarea name="comment" rows={2} maxLength={600} placeholder="Item as described? On time? (optional)" className="field" />
      <button disabled={busy} className="btn-primary btn-sm">{busy ? "Posting…" : "Post review"}</button>
    </form>
  );
}
