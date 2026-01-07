'use client';

import { useEffect, useMemo } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import Home from '@/components/home/home';
import {
  type AuthState,
  initialMiniGameState,
  paramsToQueryState,
} from '@/lib/store';
import { ErrorTypes, getErrorUrl } from '@/lib/utils/error-redirect';
import { fromQueryString } from '@lib/utils';

import Providers from './Providers';
import QuerySync from './QuerySync';

type ClientPageProps = {
  initialAuthState: AuthState;
};

export default function ClientPage({ initialAuthState }: ClientPageProps) {

  const searchParams = useSearchParams();
  const router = useRouter();

  const { payloadParam, decryptedPayload, sp } = useMemo(() => {
    // Convert URLSearchParams to plain object
    const params: Record<string, string | string[]> = {};
    searchParams.forEach((value, key) => {
      const existing = params[key];
      if (existing) {
        params[key] = Array.isArray(existing)
          ? [...existing, value]
          : [existing, value];
      } else {
        params[key] = value;
      }
    });

    let payloadParam: string | null = null;
    const decryptedPayload: string | null = null;

    // Check if payload parameter exists
    const payload = params.payload;
    if (payload) {
      // Decryption will be handled from the RGS API as discussed
      payloadParam = Array.isArray(payload) ? payload[0] : payload;
    }

    return { payloadParam, decryptedPayload, sp: params };
  }, [searchParams]);

  // Redirect to error page if the payload is present but decryption is not successful
  useEffect(() => {
    if (payloadParam != null) {
      router.push(getErrorUrl({ type: ErrorTypes.ACCESS_DENIED }));
    }
  }, [payloadParam, router]);

  const initialQueryState = useMemo(
    () =>
      paramsToQueryState(
        decryptedPayload == null ? sp : fromQueryString(decryptedPayload),
      ),
    [decryptedPayload, sp],
  );

  return (
    <Providers
      initialQueryState={initialQueryState}
      initialAuthState={initialAuthState}
      initialMiniGameState={initialMiniGameState}
    >
      <QuerySync />
      <Home />
    </Providers>
  );
}
