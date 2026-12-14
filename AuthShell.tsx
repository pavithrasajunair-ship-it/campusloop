import { Logo } from "./Logo";

export function AuthShell({ title, sub, children, aside }: { title: string; sub: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 animate-rise">
          <h1 className="font-display text-[44px] leading-none">{title}</h1>
          <p className="mb-8 mt-3 text-ink-soft">{sub}</p>
          {children}
        </div>
      </div>
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper md:flex md:flex-col md:justify-end">
        <svg className="absolute -right-24 -top-24 h-[420px] w-[420px] text-loop" viewBox="0 0 100 100" aria-hidden>
          <path d="M30 62a17 17 0 1 1 17-17v10a17 17 0 1 0 17-17" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
        </svg>
        {aside ?? (
          <blockquote className="relative max-w-md">
            <p className="font-display text-[40px] leading-[1.02]">Last semester’s books are next semester’s bargains. <em className="text-loop">Keep them on campus.</em></p>
            <p className="mt-5 text-sm text-paper/60">Payments happen directly between students. CampusLoop never holds your money and never shares your number.</p>
          </blockquote>
        )}
      </aside>
    </div>
  );
}
