"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { markConversationRead, sendMessage, setBlocked } from "@/actions/social";
import { setListingStatus } from "@/actions/listings";
import type { Message } from "@/lib/types";
import { cn, formatClock, formatPrice, publicImageUrl } from "@/lib/utils";
import { Avatar, Notice, VerifiedBadge } from "./ui";
import { BackIcon, MoreIcon, ShieldIcon } from "./Icons";
import { ReportDialog } from "./ReportDialog";

type Props = {
  conversationId: string; me: string;
  other: { id: string; full_name: string | null; avatar_url: string | null; verification_status: "verified" | "unverified" | "pending" };
  listing: { id: string; title: string; price: number; status: string; cover: string | null };
  initial: Message[]; iBlocked: boolean; blockedMe: boolean; iAmSeller: boolean; soldToOther: boolean; canReview: boolean;
};

const dayLabel = (iso: string) => {
  const d = new Date(iso); const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export function ChatThread(p: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(p.initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  const sending = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const blocked = p.iBlocked || p.blockedMe;

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  // Realtime: new messages in this conversation (RLS ensures only participants receive them).
  useEffect(() => {
    markConversationRead(p.conversationId);
    const supabase = createClient();
    const ch = supabase.channel(`conv:${p.conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${p.conversationId}` }, (payload: { new: Record<string, unknown> }) => {
        const m = payload.new as unknown as Message;
        setMessages((cur) => cur.some((x) => x.id === m.id) ? cur : [...cur.filter((x) => !(x.id < 0 && x.body === m.body && x.sender_id === m.sender_id)), m]);
        if (m.sender_id !== p.me) markConversationRead(p.conversationId);
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [p.conversationId, p.me]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending.current) return;
    sending.current = true; setError(null);
    const temp: Message = { id: -Date.now(), conversation_id: p.conversationId, sender_id: p.me, body, created_at: new Date().toISOString() };
    setMessages((m) => [...m, temp]); setDraft("");
    const r = await sendMessage(p.conversationId, body);
    sending.current = false;
    if (!r.ok) { setMessages((m) => m.filter((x) => x.id !== temp.id)); setDraft(body); setError(r.error); }
  }

  const grouped = useMemo(() => {
    const out: { day: string; items: Message[] }[] = [];
    messages.forEach((m) => {
      const d = dayLabel(m.created_at);
      if (out.at(-1)?.day !== d) out.push({ day: d, items: [] });
      out.at(-1)!.items.push(m);
    });
    return out;
  }, [messages]);

  const quick = p.iAmSeller ? ["Yes, it’s available!", "Can we meet near the library?", "Sorry, it’s been sold."]
    : ["Is this still available?", "Could you do a slightly lower price?", "Where can we meet on campus?"];

  return (
    <div className="flex h-[calc(100dvh-9.5rem)] flex-col overflow-hidden rounded-card border border-line bg-card md:h-[calc(100dvh-8rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line p-3">
        <Link href="/messages" className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper md:hidden" aria-label="Back"><BackIcon /></Link>
        <Link href={`/profile/${p.other.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={p.other.full_name} path={p.other.avatar_url} size={40} />
          <div className="min-w-0"><p className="flex items-center gap-2 truncate font-medium">{p.other.full_name ?? "Student"} <VerifiedBadge status={p.other.verification_status} compact /></p>
            <p className="text-xs text-ink-mute">{p.iAmSeller ? "Interested in your item" : "Seller"}</p></div>
        </Link>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper" aria-label="More options" aria-expanded={menu}><MoreIcon /></button>
          {menu && (
            <div className="absolute right-0 top-11 z-20 w-52 rounded-card border border-line bg-card p-1.5 shadow-lift">
              <button disabled={pending} onClick={() => start(async () => { await setBlocked(p.other.id, !p.iBlocked); setMenu(false); router.refresh(); })}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-paper">{p.iBlocked ? "Unblock user" : "Block user"}</button>
              <div className="px-3 py-2"><ReportDialog userId={p.other.id} label="Report user" className="text-sm text-loop-deep" /></div>
            </div>
          )}
        </div>
      </div>

      {/* Product reference */}
      <Link href={`/listings/${p.listing.id}`} className="flex items-center gap-3 border-b border-line bg-paper/60 px-3 py-2.5 hover:bg-paper">
        {p.listing.cover
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={publicImageUrl(p.listing.cover)!} alt="" className="h-11 w-11 rounded-lg object-cover" />
          : <span className="h-11 w-11 rounded-lg bg-line" />}
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p.listing.title}</p>
          <p className="text-xs text-ink-mute">{formatPrice(p.listing.price)} · {p.listing.status === "sold" ? "Sold" : p.listing.status === "reserved" ? "Reserved" : "Available"}</p></div>
        {p.iAmSeller && p.listing.status !== "sold" && (
          <button onClick={(e) => { e.preventDefault(); if (confirm(`Mark as sold to ${p.other.full_name ?? "this student"}?`)) start(async () => { const r = await setListingStatus(p.listing.id, "sold", p.other.id); if (!r.ok) setError(r.error); router.refresh(); }); }}
            className="btn-ghost btn-sm !h-8 shrink-0 text-xs">Sold to them</button>
        )}
        {p.canReview && <span className="shrink-0"><span className="btn-accent btn-sm !h-8 text-xs" onClick={(e) => { e.preventDefault(); router.push(`/profile/${p.other.id}?review=${p.listing.id}`); }}>Leave review</span></span>}
      </Link>

      {/* Messages */}
      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-4 sm:px-5">
        <div className="mx-auto mb-4 flex max-w-sm items-start gap-2 rounded-xl bg-moss-tint/70 p-3 text-xs text-moss">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Meet on campus in daylight, inspect before paying, never pay in advance or share OTPs. CampusLoop doesn’t handle payments.</span>
        </div>
        {p.soldToOther && <div className="mx-auto mb-3 max-w-sm"><Notice>This item has been marked sold to someone else.</Notice></div>}
        {grouped.map((g) => (
          <div key={g.day}>
            <p className="my-3 text-center text-[11px] font-medium uppercase tracking-wider text-ink-mute">{g.day}</p>
            {g.items.map((m, i) => {
              const mine = m.sender_id === p.me;
              const tail = g.items[i + 1]?.sender_id !== m.sender_id;
              return (
                <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start", tail ? "mb-2" : "mb-0.5")}>
                  <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug", mine ? "bg-ink text-paper" : "bg-paper text-ink",
                    tail && (mine ? "rounded-br-md" : "rounded-bl-md"), m.id < 0 && "opacity-60")}>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className={cn("mt-0.5 text-right text-[10px]", mine ? "text-paper/50" : "text-ink-mute")}>{m.id < 0 ? "Sending…" : formatClock(m.created_at)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      {blocked ? (
        <div className="border-t border-line p-4 text-center text-sm text-ink-soft">
          {p.iBlocked ? "You blocked this user. Unblock them from the menu to chat again." : "You can’t reply to this conversation."}
        </div>
      ) : (
        <div className="border-t border-line p-3">
          {messages.length < 3 && (
            <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
              {quick.map((q) => <button key={q} onClick={() => setDraft(q)} className="chip shrink-0 !h-7 text-xs">{q}</button>)}
            </div>
          )}
          {error && <p className="mb-2 text-sm text-loop-deep">{error}</p>}
          <form onSubmit={send} className="flex items-end gap-2">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={2000} placeholder="Write a message…" aria-label="Message"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              className="field max-h-32 min-h-[44px] flex-1 resize-none !rounded-2xl !py-2.5" />
            <button disabled={!draft.trim()} className="btn-accent !h-11 !px-5">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
