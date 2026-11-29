'use client';

import dynamic from 'next/dynamic';
import { AppLoadingScreen } from '@/components/tm-ui/AppLoadingScreen';
import { ErrorBoundary } from '@/components/tm-ui/ErrorBoundary';

type AppTab =
  | 'home'
  | 'learn'
  | 'games'
  | 'stories'
  | 'audiobooks'
  | 'parents'
  | 'admin';

const App = dynamic(() => import('@/components/shell/App').then((m) => m.App), {
  ssr: false,
  loading: () => <AppLoadingScreen variant="splash" phase="bundle" />,
});

export function SpaClientShell({ initialTab = 'home' }: { initialTab?: AppTab }) {
  return (
    <ErrorBoundary>
      <App initialTab={initialTab} />
    </ErrorBoundary>
  );
}
