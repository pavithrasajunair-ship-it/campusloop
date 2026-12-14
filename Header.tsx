import Link from "next/link";
import { Logo } from "./Logo";
import { Avatar } from "./ui";
import { BellIcon, ChatIcon, HeartIcon, HomeIcon, PlusIcon, SearchIcon, UserIcon } from "./Icons";
import { AccountMenu } from "./AccountMenu";
import type { Viewer } from "@/lib/auth";

function Dot({ n }: { n: number }) {
  if (!n) return null;
  return <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-loop px-1 text-[10px] font-bold text-white">{n > 9 ? "9+" : n}</span>;
}

export function Header({ viewer, unread }: { viewer: Viewer; unread: { notifications: number; chats: number } }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="wrap flex h-16 items-center gap-4">
          <Logo />
          <form action="/search" className="relative ml-4 hidden max-w-md flex-1 md:block" role="search">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-mute" />
            <input name="q" placeholder="Search textbooks, calculators, cycles…" aria-label="Search listings"
              className="h-11 w-full rounded-full border border-line bg-card pl-11 pr-4 text-[15px] placeholder:text-ink-mute focus:border-ink focus:outline-none" />
          </form>
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            <Link href="/saved" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-card" aria-label="Saved items"><HeartIcon /></Link>
            <Link href="/messages" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-card" aria-label="Messages"><ChatIcon /><Dot n={unread.chats} /></Link>
            <Link href="/notifications" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-card" aria-label="Notifications"><BellIcon /><Dot n={unread.notifications} /></Link>
            <Link href="/listings/new" className="btn-accent btn-sm ml-2"><PlusIcon className="h-4 w-4" />Sell</Link>
            <AccountMenu name={viewer.profile.full_name} avatar={viewer.profile.avatar_url} userId={viewer.user.id} isAdmin={viewer.isAdmin} />
          </nav>
          <Link href="/notifications" className="relative ml-auto grid h-10 w-10 place-items-center md:hidden" aria-label="Notifications"><BellIcon /><Dot n={unread.notifications} /></Link>
        </div>
      </header>

      {/* Mobile tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Primary">
        <div className="grid grid-cols-5 items-end px-2 pt-1.5">
          <Tab href="/" label="Home"><HomeIcon /></Tab>
          <Tab href="/search" label="Search"><SearchIcon /></Tab>
          <Link href="/listings/new" className="-mt-5 flex flex-col items-center gap-1 pb-1.5 text-[11px] font-medium">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-loop text-white shadow-lift"><PlusIcon /></span>Sell
          </Link>
          <Tab href="/messages" label="Chats" badge={unread.chats}><ChatIcon /></Tab>
          <Tab href="/dashboard" label="You"><span className="grid h-5 w-5 place-items-center">{viewer.profile.avatar_url ? <Avatar name={viewer.profile.full_name} path={viewer.profile.avatar_url} size={22} /> : <UserIcon />}</span></Tab>
        </div>
      </nav>
    </>
  );
}

function Tab({ href, label, children, badge = 0 }: { href: string; label: string; children: React.ReactNode; badge?: number }) {
  return (
    <Link href={href} className="relative flex flex-col items-center gap-1 pb-1.5 pt-1 text-[11px] font-medium text-ink-soft">
      <span className="relative">{children}<Dot n={badge} /></span>{label}
    </Link>
  );
}
