import { ShimmerBlock, TicketsListShimmer } from "@/components/ui/ShimmerSkeletons";

export default function MyTicketsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <ShimmerBlock className="h-6 w-44 rounded-full" />
        <ShimmerBlock className="h-9 w-56 rounded-xl" />
        <ShimmerBlock className="h-4 w-80 max-w-full rounded-md" />
      </div>
      <TicketsListShimmer />
    </div>
  );
}
