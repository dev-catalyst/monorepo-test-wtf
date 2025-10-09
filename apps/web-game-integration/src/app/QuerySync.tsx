'use client';

import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { useSearchParams } from 'next/navigation';

import {
  paramsToQueryState,
  setFromParams,
} from '@/lib/store/query/querySlice';

export default function QuerySync() {
  const sp = useSearchParams();
  const dispatch = useDispatch();

  useEffect(() => {
    // Convert to a plain URLSearchParams for stable parsing
    const next = new URLSearchParams(sp.toString());
    dispatch(setFromParams(paramsToQueryState(next)));
  }, [sp, dispatch]);

  return null;
}
