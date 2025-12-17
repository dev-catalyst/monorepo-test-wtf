import { Suspense } from 'react';

import ClientPage from './ClientPage';

export const dynamic = 'force-dynamic'; // avoid caching pages that may contain credentials in URL

export default function Index() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientPage />
    </Suspense>
  );
}
