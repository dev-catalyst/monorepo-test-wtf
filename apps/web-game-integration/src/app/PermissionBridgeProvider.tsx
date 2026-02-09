'use client';

import { ReactNode, useEffect, useRef } from 'react';

import {
  PermissionBridge,
  PermissionType,
} from '@/lib/utils/permission-bridge';

interface PermissionBridgeProviderProps {
  children: ReactNode;
  onDenied?: (permission: PermissionType, reason?: string) => void;
}

export default function PermissionBridgeProvider({
  children,
  onDenied,
}: PermissionBridgeProviderProps) {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // 🔑 Only responsibility of the parent
    PermissionBridge.init();

    // Optional: global listener for denied permissions
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === 'PERMISSION_RESPONSE' && data.granted === false) {
        onDenied?.(data.permission, data.reason);
      }
    };

    window.addEventListener('message', handler);

    return () => {
      window.removeEventListener('message', handler);
    };
  }, [onDenied]);

  // ✅ NEVER block children
  return <>{children}</>;
}
