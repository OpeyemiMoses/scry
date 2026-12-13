import { AppShell } from '@/components/app/AppShell';
import { SkeletonDashboard } from '@/components/ScrySkeleton';

export default function AppLoading() {
  return (
    <AppShell>
      <SkeletonDashboard />
    </AppShell>
  );
}
