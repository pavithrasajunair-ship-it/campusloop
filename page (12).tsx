import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { OnboardingForm } from "@/components/OnboardingForm";
import type { College } from "@/lib/types";

export const metadata = { title: "Set up your profile" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  const { next } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("colleges").select("*").eq("is_active", true).order("name");
  return (
    <div className="wrap max-w-xl py-6">
      <Logo />
      <div className="mt-10 animate-rise">
        <p className="eyebrow">Almost there</p>
        <h1 className="mt-2 font-display text-[44px] leading-none">Set up your campus profile.</h1>
        <p className="mb-8 mt-3 text-ink-soft">You’ll see listings from your college first. Your email and phone are never shown to anyone.</p>
        <OnboardingForm colleges={(data ?? []) as College[]} profile={viewer.profile} email={viewer.email} next={next} />
      </div>
    </div>
  );
}
