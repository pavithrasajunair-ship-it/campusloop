import Link from "next/link";

export function LoopMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#1C1B19" />
      <path d="M10 19.5a5.5 5.5 0 1 1 5.5-5.5v4a5.5 5.5 0 1 0 5.5-5.5" fill="none" stroke="#F2542D" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="CampusLoop home">
      <LoopMark />
      <span className="text-[19px] font-semibold tracking-tight">campus<span className="text-loop">loop</span></span>
    </Link>
  );
}
