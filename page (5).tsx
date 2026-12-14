import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getViewer } from "@/lib/auth";

export const metadata = { title: "Safety guide" };

const scams = [
  ["Advance payment requests", "“Pay ₹500 to hold it” or “send a token amount first.” Real campus sellers hand over in person. Never pay before you’ve seen the item."],
  ["QR code ‘to receive money’", "You never need to scan a QR code or enter your UPI PIN to receive money. Entering a PIN always sends money out."],
  ["OTP or account sharing", "No buyer or seller ever needs your OTP, passwords or college portal login."],
  ["Too-good-to-be-true prices", "A new MacBook for ₹15,000 is a red flag. Compare with the original price and ask for more photos."],
  ["Moving off-platform fast", "Pressure to switch to WhatsApp before any details are shared. Keep chatting on CampusLoop until you’re ready to meet. That way you can report problems."],
  ["Courier or ‘I’m off campus’ deals", "CampusLoop is for in-person campus exchanges. We can’t help with shipped items."],
];
const meetups = ["Central library entrance", "Main canteen or food court", "Academic block lobbies", "Main gate, near security", "Department office corridors during working hours"];

export default async function SafetyPage() {
  const viewer = await getViewer();
  return (
    <div className="wrap max-w-3xl py-8">
      {!viewer && <div className="mb-10"><Logo /></div>}
      <p className="eyebrow">Trust & safety</p>
      <h1 className="mt-2 font-display text-[48px] leading-[.95] sm:text-[64px]">Trade like you know each other. <em className="text-loop">Because you might.</em></h1>
      <p className="mt-5 text-lg text-ink-soft">CampusLoop connects students directly. We don’t process payments, hold money, or inspect items, so here’s what we do, and how to stay safe.</p>

      <section className="mt-12 grid gap-3 sm:grid-cols-2">
        {[
          ["What we do", "Student-only accounts tied to a college · verified badges only when a college email is confirmed · private in-app chat · reporting, blocking and human moderation · reviews only after a completed exchange."],
          ["What we don’t do", "We don’t process or protect payments, guarantee items, or verify item authenticity. Any badge or label you see means exactly what it says, nothing more."],
        ].map(([h, b], i) => (
          <div key={h} className={i ? "panel p-6" : "rounded-card bg-ink p-6 text-paper"}><h2 className="font-display text-2xl">{h}</h2><p className={i ? "mt-2 text-ink-soft" : "mt-2 text-paper/75"}>{b}</p></div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="font-display text-[34px]">Meet safely on campus</h2>
        <ol className="mt-4 space-y-3">
          {["Meet in a busy, well-lit public spot on campus, during the day.", "Bring a friend for expensive items like laptops or cycles.",
            "Inspect and test the item before paying. Switch electronics on, check pages, ride the cycle.", "Pay at the handover, by UPI or cash, after you’re satisfied. Never before.",
            "After the exchange, mark it sold and leave an honest review."].map((t, i) => (
            <li key={i} className="flex gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-loop-tint font-semibold text-loop">{i + 1}</span><p className="pt-1">{t}</p></li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-ink-soft">Good spots: {meetups.join(" · ")}.</p>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-[34px]">Common scams to spot</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {scams.map(([h, b]) => <div key={h} className="panel p-5"><h3 className="font-medium">{h}</h3><p className="mt-1 text-sm text-ink-soft">{b}</p></div>)}
        </div>
      </section>

      <section id="rules" className="mt-14">
        <h2 className="font-display text-[34px]">Community rules</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">
          <li>Only list items you own and have with you on campus.</li>
          <li>Not allowed: medicines and prescription drugs, alcohol, tobacco and vapes, weapons, exam papers or answer keys, counterfeit goods, stolen items, and anything illegal.</li>
          <li>Real photos of the actual item. No stock images. Describe defects honestly.</li>
          <li>No harassment, discrimination or spam in chats.</li>
          <li>Repeated reports lead to listing removal and account suspension.</li>
        </ul>
        <p className="mt-6 rounded-card bg-amber-tint p-4 text-sm text-amber">If you feel unsafe during a meetup, leave and contact campus security. In an emergency in India, call <b>112</b>.</p>
      </section>

      {!viewer && <Link href="/signup" className="btn-accent mt-12">Join your campus</Link>}
    </div>
  );
}
