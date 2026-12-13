import { SiteNav } from '@/components/SiteNav';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';

export default function MarketsLoading() {
  return (
    <div className="min-h-screen bg-white">
      <SiteNav />
      <main className="scry-container py-12">
        <SkeletonMarketGrid count={9} />
      </main>
    </div>
  );
}
