'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { API_URL } from '../constants/api';
import { getErrorMessage } from './errors-utils';

/**
 * Ensures proper base URL and path concatenation.
 */
function normalizeUrl(base: string, path: string): string {
  const baseClean = base.replace(/\/+$/, ''); // remove trailing slashes
  const pathClean = path.replace(/^\/+/, ''); // remove leading slashes

  return `${baseClean}/${pathClean}`;
}

export const post = async (path: string, data: FormData | object) => {
  const body = data instanceof FormData ? Object.fromEntries(data) : data;

  try {
    const url = normalizeUrl(API_URL, path);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const parsedRes = await res.json();

    if (!res.ok) {
      return { error: getErrorMessage(parsedRes) };
    }

    return { error: '', data: parsedRes };
  } catch (err: any) {
    console.error('POST error:', err);
    return { error: err?.message ?? 'HTTP request error' };
  }
};

export const get = async <T>(
  path: string,
  tags?: string[],
  params?: URLSearchParams,
) => {
  const baseUrl = normalizeUrl(API_URL, path);
  const url = params ? `${baseUrl}?${params.toString()}` : baseUrl;

  const res = await fetch(url, {
    next: { tags },
  });

  if (!res.ok) {
    return { error: 'HTTP request error' };
  }

  const parsedRes = (await res.json()) as T;

  return { error: '', data: parsedRes };
};
