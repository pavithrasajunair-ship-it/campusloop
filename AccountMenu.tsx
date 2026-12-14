"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/actions/auth";
import { Avatar } from "./ui";

export function AccountMenu({ name, avatar, userId, isAdmin }: { name: string | null; avatar: string | null; userId: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  const item = "block rounded-lg px-3 py-2 text-sm hover:bg-paper";
  return (
    <div className="relative ml-2" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="rounded-full ring-offset-2 ring-offset-paper hover:ring-2 hover:ring-line">
        <Avatar name={name} path={avatar} size={36} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 w-56 rounded-card border border-line bg-card p-1.5 shadow-lift animate-rise" onClick={() => setOpen(false)}>
          <p className="truncate px-3 pb-2 pt-1.5 text-sm font-medium">{name ?? "Your account"}</p>
          <Link role="menuitem" href="/dashboard" className={item}>Dashboard</Link>
          <Link role="menuitem" href={`/profile/${userId}`} className={item}>Public profile</Link>
          <Link role="menuitem" href="/settings" className={item}>Settings</Link>
          <Link role="menuitem" href="/safety" className={item}>Safety guide</Link>
          {isAdmin && <Link role="menuitem" href="/admin" className={item}>Admin</Link>}
          <form action={signOut} className="mt-1 border-t border-line pt-1"><button className={`${item} w-full text-left text-loop-deep`}>Log out</button></form>
        </div>
      )}
    </div>
  );
}
