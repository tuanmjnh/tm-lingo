'use client';

import dynamic from 'next/dynamic';
import { AppLoadingScreen } from '@/components/tm-ui/AppLoadingScreen';
import { ErrorBoundary } from '@/components/tm-ui/ErrorBoundary';

const AdminShell = dynamic(
  () => import('@/components/shell/AdminShell').then((m) => m.AdminShell),
  {
    ssr: false,
    loading: () => <AppLoadingScreen variant="splash" phase="bundle" />,
  }
);

export function AdminClientShell() {
  return (
    <ErrorBoundary>
      <AdminShell />
    </ErrorBoundary>
  );
}
