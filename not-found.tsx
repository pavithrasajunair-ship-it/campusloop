import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="font-display text-[96px] leading-none text-loop">404</p>
        <h1 className="mt-2 font-display text-3xl">This one’s already looped away.</h1>
        <p className="mt-2 text-ink-soft">The page or listing doesn’t exist, or it was removed.</p>
        <Link href="/" className="btn-primary mt-6">Back to campus</Link>
      </div>
    </div>
  );
}
