"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { contactSeller } from "@/actions/social";
import { deleteListing, recordView, setListingStatus } from "@/actions/listings";
import type { ListingStatus } from "@/lib/types";
import { ChatIcon } from "./Icons";
import { Notice } from "./ui";

export function ViewTracker({ listingId }: { listingId: string }) {
  const done = useRef(false);
  useEffect(() => { if (!done.current) { done.current = true; recordView(listingId); } }, [listingId]);
  return null;
}

export function ContactButton({ listingId, existingConversation, disabled }: { listingId: string; existingConversation?: string | null; disabled?: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  if (existingConversation) return <Link href={`/messages/${existingConversation}`} className="btn-primary w-full"><ChatIcon className="h-[18px] w-[18px]" />Open your chat</Link>;
  if (disabled) return <button disabled className="btn-primary w-full">{disabled}</button>;
  return (
    <div className="w-full">
      <button className="btn-primary w-full" disabled={pending} onClick={() => start(async () => {
        const r = await contactSeller(listingId); // redirects on success
        if (r && !r.ok) setErr(r.error);
      })}>
        <ChatIcon className="h-[18px] w-[18px]" />{pending ? "Opening chat…" : "Message seller"}
      </button>
      {err && <p className="mt-2 text-sm text-loop-deep">{err}</p>}
    </div>
  );
}

export function OwnerControls({ listingId, status, buyers }: { listingId: string; status: ListingStatus; buyers: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);
  const [buyer, setBuyer] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => start(async () => {
    setErr(null);
    const r = await fn();
    if (!r.ok) setErr(r.error ?? "Something went wrong"); else { after?.(); router.refresh(); }
  });

  return (
    <div className="space-y-3 rounded-card border border-line bg-card p-4">
      <p className="eyebrow">Your listing</p>
      {err && <Notice tone="error">{err}</Notice>}
      {selling ? (
        <div className="space-y-3">
          <label className="label" htmlFor="buyer">Who bought it?</label>
          <select id="buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)} className="field">
            <option value="">Someone outside CampusLoop / prefer not to say</option>
            {buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <p className="hint">Picking the buyer lets you both leave a review. Only people who messaged you about this item are listed.</p>
          <div className="flex gap-2">
            <button onClick={() => setSelling(false)} className="btn-ghost btn-sm flex-1">Back</button>
            <button disabled={pending} onClick={() => run(() => setListingStatus(listingId, "sold", buyer || null), () => setSelling(false))} className="btn-accent btn-sm flex-1">Confirm sold</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Link href={`/listings/${listingId}/edit`} className="btn-ghost btn-sm">Edit</Link>
          {status !== "sold" && <button onClick={() => setSelling(true)} className="btn-primary btn-sm">Mark as sold</button>}
          {status === "active" && <button disabled={pending} onClick={() => run(() => setListingStatus(listingId, "reserved"))} className="btn-ghost btn-sm">Mark reserved</button>}
          {status !== "active" && <button disabled={pending} onClick={() => run(() => setListingStatus(listingId, "active"))} className="btn-ghost btn-sm">Make available</button>}
          <button disabled={pending} onClick={() => {
            if (confirm("Delete this listing permanently? Chats about it will be removed too.")) run(() => deleteListing(listingId), () => router.push("/dashboard"));
          }} className="btn btn-sm text-loop-deep hover:bg-loop-tint">Delete</button>
        </div>
      )}
    </div>
  );
}
