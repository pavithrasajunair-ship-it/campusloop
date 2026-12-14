import Link from "next/link";
import { LoopMark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line pb-28 pt-10 md:pb-10">
      <div className="wrap flex flex-col gap-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2"><LoopMark className="h-6 w-6" /><span>CampusLoop — built by students, for campus.</span></div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/safety" className="hover:text-ink">Safety guide</Link>
          <Link href="/safety#rules" className="hover:text-ink">Community rules</Link>
          <span className="text-ink-mute">Payments happen directly between students — CampusLoop doesn’t hold money.</span>
        </div>
      </div>
    </footer>
  );
}
