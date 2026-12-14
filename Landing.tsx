import Link from "next/link";
import { Logo } from "./Logo";
import { ArrowIcon, ChatIcon, ShieldIcon, PinIcon } from "./Icons";

const tiles = [
  { t: "Textbooks", s: "Last sem’s reference books", c: "bg-loop text-white", span: "col-span-2 row-span-2" },
  { t: "Calculators", s: "fx-991s, graphing", c: "bg-ink text-paper", span: "" },
  { t: "Lab coats", s: "Worn twice, honest", c: "bg-card border border-line", span: "" },
  { t: "Cycles", s: "Hostel-to-class rides", c: "bg-moss text-paper", span: "col-span-2" },
  { t: "Hostel kit", s: "Kettles, lamps, buckets", c: "bg-amber-tint", span: "" },
  { t: "Drafters", s: "Mini drafters, sets", c: "bg-card border border-line", span: "" },
  { t: "Laptops", s: "Chargers, stands, mice", c: "bg-loop-tint", span: "col-span-2" },
];

export function Landing() {
  return (
    <div>
      <header className="wrap flex h-16 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn btn-sm text-ink hover:bg-card">Log in</Link>
          <Link href="/signup" className="btn-primary btn-sm">Join<span className="hidden sm:inline">&nbsp;your campus</span></Link>
        </div>
      </header>

      <section className="wrap grid gap-10 pb-16 pt-10 md:grid-cols-[1.1fr_.9fr] md:items-center md:pt-16">
        <div className="animate-rise">
          <p className="eyebrow mb-5">Student-only marketplace · India</p>
          <h1 className="font-display text-[52px] leading-[.95] tracking-tight sm:text-[76px]">
            Your next essential might already be <em className="text-loop">on your campus.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg text-ink-soft">
            Buy and sell second-hand textbooks, calculators, lab gear, cycles and hostel stuff — only with students from your college and the ones nearby.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-accent">Get started — it’s free <ArrowIcon className="h-4 w-4" /></Link>
            <Link href="/safety" className="btn-ghost">How we keep it safe</Link>
          </div>
        </div>
        <div className="grid auto-rows-[110px] grid-cols-3 gap-3 sm:auto-rows-[130px]" aria-hidden>
          {tiles.map((x, i) => (
            <div key={x.t} className={`${x.c} ${x.span} flex flex-col justify-end rounded-card p-4 animate-rise`} style={{ animationDelay: `${i * 60}ms` }}>
              <span className="break-words font-display text-[19px] leading-none sm:text-2xl lg:text-[28px]">{x.t}</span>
              <span className="mt-1 text-xs opacity-80">{x.s}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-card">
        <div className="wrap grid gap-10 py-14 md:grid-cols-3">
          {[
            { i: <ShieldIcon className="h-6 w-6" />, h: "Students only", p: "Sign up with your college. Use your college email and you get a verified badge, but only when we can confirm it." },
            { i: <ChatIcon className="h-6 w-6" />, h: "Chat without sharing your number", p: "Message sellers inside CampusLoop. Your phone and email stay private unless you choose to share them." },
            { i: <PinIcon className="h-6 w-6" />, h: "Meet on campus", p: "Hand over in daylight at the library, canteen or main gate. Check the item, then pay the seller directly." },
          ].map((f) => (
            <div key={f.h}>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-loop-tint text-loop">{f.i}</span>
              <h3 className="mt-4 font-display text-2xl">{f.h}</h3>
              <p className="mt-2 text-ink-soft">{f.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap py-20 text-center">
        <h2 className="mx-auto max-w-2xl font-display text-[40px] leading-none sm:text-[56px]">Graduating? Moving hostels? <span className="text-loop">Let it loop.</span></h2>
        <p className="mx-auto mt-4 max-w-md text-ink-soft">List an item in about a minute. Someone a few buildings away probably needs it.</p>
        <Link href="/signup" className="btn-primary mt-8">Create your account</Link>
      </section>
    </div>
  );
}
