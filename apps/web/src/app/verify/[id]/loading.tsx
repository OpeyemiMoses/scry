import { SiteNav } from '@/components/SiteNav';
import { SkeletonCard } from '@/components/ScrySkeleton';

export default function VerifyLoading() {
  return (
    <div className="min-h-screen bg-white">
      <SiteNav />
      <main className="scry-container py-12 space-y-6">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={3} />
      </main>
    </div>
  );
}
