import { SiteNav } from '@/components/SiteNav';
import { SkeletonDossierList } from '@/components/ScrySkeleton';

export default function DossiersLoading() {
  return (
    <div className="min-h-screen bg-white">
      <SiteNav />
      <main className="scry-container py-12">
        <SkeletonDossierList count={4} />
      </main>
    </div>
  );
}
