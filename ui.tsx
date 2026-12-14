import Link from "next/link";
import { cn, initials, publicImageUrl } from "@/lib/utils";
import type { Verification } from "@/lib/types";
import { ShieldIcon, StarIcon } from "./Icons";

export function Avatar({ name, path, size = 40, className }: { name: string | null; path: string | null; size?: number; className?: string }) {
  const url = publicImageUrl(path, "avatars");
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover bg-line", className)} style={{ width: size, height: size }} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-ink text-paper font-medium", className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>{initials(name)}</span>
  );
}

/** Only renders when verification has genuinely happened. */
export function VerifiedBadge({ status, compact }: { status: Verification; compact?: boolean }) {
  if (status !== "verified") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-moss-tint px-2 py-0.5 text-xs font-medium text-moss"
      title="Signed up with a confirmed college email address">
      <ShieldIcon className="h-3.5 w-3.5" />{!compact && "Verified student"}
    </span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex text-loop", className)} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} filled={i <= Math.round(value)} className="h-3.5 w-3.5" />)}
    </span>
  );
}

export function EmptyState({ title, body, action, art = "loop" }: {
  title: string; body: string; action?: { href: string; label: string }; art?: "loop" | "search" | "chat" | "heart";
}) {
  const glyph = { loop: "◌", search: "⌕", chat: "❝", heart: "♡" }[art];
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line bg-card/60 px-6 py-14 text-center animate-rise">
      <span className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-loop-tint font-display text-3xl text-loop" aria-hidden>{glyph}</span>
      <h3 className="font-display text-2xl">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-ink-soft">{body}</p>
      {action && <Link href={action.href} className="btn-primary btn-sm mt-6">{action.label}</Link>}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, href, linkLabel = "See all" }: { eyebrow?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-display text-[28px] leading-none sm:text-[34px]">{title}</h2>
      </div>
      {href && <Link href={href} className="shrink-0 text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline">{linkLabel} →</Link>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "ok"; children: React.ReactNode }) {
  const tones = {
    info: "bg-card border-line text-ink-soft", warn: "bg-amber-tint border-amber/30 text-amber",
    error: "bg-loop-tint border-loop/30 text-loop-deep", ok: "bg-moss-tint border-moss/30 text-moss",
  };
  return <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}
