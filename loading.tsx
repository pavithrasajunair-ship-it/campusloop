import { GridSkeleton } from "@/components/ListingCard";

export default function Loading() {
  return (
    <div className="wrap py-10">
      <div className="skeleton h-4 w-32 rounded" />
      <div className="skeleton mt-3 h-12 w-2/3 max-w-md rounded-lg" />
      <div className="mt-10"><GridSkeleton /></div>
    </div>
  );
}
