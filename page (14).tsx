import { requireMember } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { ListingForm } from "@/components/ListingForm";
import { Notice } from "@/components/ui";

export const metadata = { title: "Sell an item" };

export default async function NewListingPage() {
  const viewer = await requireMember();
  const categories = await getCategories();
  return (
    <div className="wrap max-w-2xl py-8">
      <p className="eyebrow">Listing at {viewer.college.short_name}</p>
      <h1 className="mt-2 font-display text-[44px] leading-none">What are you letting go of?</h1>
      <p className="mb-8 mt-3 text-ink-soft">Honest photos and a fair price sell fastest. Prohibited: medicines, alcohol, weapons, exam papers and anything illegal.</p>
      {viewer.profile.is_suspended
        ? <Notice tone="error">Your account is suspended, so you can’t create listings. Contact support if you think this is a mistake.</Notice>
        : <ListingForm userId={viewer.user.id} categories={categories} />}
    </div>
  );
}
