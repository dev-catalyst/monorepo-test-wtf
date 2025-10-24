'use server';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { API_URL } from '../constants/api';
import { normalizeOrigin } from './dom-utils';
import { getErrorMessage } from './errors-utils';

export const post = async (path: string, data: FormData | object) => {
  const body = data instanceof FormData ? Object.fromEntries(data) : data;

  try {
    const res = await fetch(normalizeUrl(API_URL, path), {
      method: 'POST',
      cache: 'no-store',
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
    return { error: err?.message ?? 'HTTP request error' };
  }
};

export const get = async <T>(
  path: string,
  tags?: string[],
  params?: URLSearchParams,
) => {
  const url = params
    ? normalizeUrl(API_URL, path) + '?' + params.toString()
    : `${API_URL}/${path}`;
  const res = await fetch(url, {
    next: { tags },
  });
  return res.json() as T;
};

function normalizeUrl(base: string, path: string): string {
  const baseClean = normalizeOrigin(base.trim());
  const normalizedPath = path.trim()
    ? '/' + path.trim().replace(/^\/+/, '')
    : '';
  return baseClean + normalizedPath;
}
