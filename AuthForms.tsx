"use client";
import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, signIn, signUp, type FormState } from "@/actions/auth";
import { SubmitButton } from "./SubmitButton";
import { Notice } from "./ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? "/"} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required className="field" /></div>
      <div>
        <div className="flex items-baseline justify-between"><label className="label" htmlFor="password">Password</label>
          <Link href="/forgot-password" className="text-xs text-ink-soft underline-offset-4 hover:underline">Forgot?</Link></div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      <p className="text-center text-sm text-ink-soft">New here? <Link href="/signup" className="font-medium text-ink underline underline-offset-4">Create an account</Link></p>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState<FormState, FormData>(signUp, undefined);
  if (state?.message) return <Notice tone="ok">{state.message}</Notice>;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" name="fullName" autoComplete="name" required className="field" /></div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" placeholder="you@college.ac.in" />
        <p className="hint">Tip: your college email gets you a <strong>Verified student</strong> badge, if your college supports it.</p>
      </div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="field" /><p className="hint">At least 8 characters.</p></div>
      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-center text-sm text-ink-soft">Already have one? <Link href="/login" className="font-medium text-ink underline underline-offset-4">Log in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, undefined);
  if (state?.message) return <Notice tone="ok">{state.message}</Notice>;
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="field" /></div>
      <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
      <p className="text-center text-sm"><Link href="/login" className="text-ink-soft underline underline-offset-4">Back to log in</Link></p>
    </form>
  );
}
