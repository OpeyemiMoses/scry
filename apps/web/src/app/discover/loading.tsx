import { SiteNav } from '@/components/SiteNav';
import { SkeletonCard, SkeletonDossierList } from '@/components/ScrySkeleton';

export default function DiscoverLoading() {
  return (
    <div className="min-h-screen bg-white">
      <SiteNav />
      <main className="scry-container py-12 space-y-6">
        <SkeletonDossierList count={3} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </main>
    </div>
  );
}
