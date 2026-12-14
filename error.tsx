"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap grid min-h-[60vh] place-items-center text-center">
      <div>
        <h1 className="font-display text-4xl">Something went wrong.</h1>
        <p className="mt-2 text-ink-soft">It’s on our side, not yours. Try again in a moment.</p>
        <button onClick={reset} className="btn-primary mt-6">Try again</button>
      </div>
    </div>
  );
}
