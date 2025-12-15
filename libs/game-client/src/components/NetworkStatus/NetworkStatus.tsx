import { useEffect, useState } from 'react';

import styles from './NetworkStatus.module.scss';

interface NetworkInfo {
  isOnline: boolean;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface NetworkInformation extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformation;
  mozConnection?: NetworkInformation;
  webkitConnection?: NetworkInformation;
}

export const NetworkStatus = () => {
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    isOnline: true,
  });

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return;
    }

    const nav = navigator as NavigatorWithConnection;

    const updateNetworkInfo = () => {
      const connection =
        nav.connection || nav.mozConnection || nav.webkitConnection;

      setNetworkInfo({
        isOnline: navigator.onLine,
        effectiveType: connection?.effectiveType,
        downlink: connection?.downlink,
        rtt: connection?.rtt,
        saveData: connection?.saveData,
      });
    };

    const handleOnline = () => updateNetworkInfo();
    const handleOffline = () => updateNetworkInfo();

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Update connection info if the Network Information API is available
    const connection =
      nav.connection || nav.mozConnection || nav.webkitConnection;

    if (connection) {
      connection.addEventListener('change', updateNetworkInfo);
    }

    // Initial update
    updateNetworkInfo();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (connection) {
        connection.removeEventListener('change', updateNetworkInfo);
      }
    };
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header}>Network Status</div>
      <div className={styles.content}>
        <div className={styles.item}>
          <span className={styles.label}>Status:</span>
          <span
            className={`${styles.value} ${
              networkInfo.isOnline ? styles.online : styles.offline
            }`}
          >
            {networkInfo.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {networkInfo.effectiveType && (
          <div className={styles.item}>
            <span className={styles.label}>Connection Type:</span>
            <span className={styles.value}>{networkInfo.effectiveType}</span>
          </div>
        )}

        {networkInfo.downlink !== undefined && (
          <div className={styles.item}>
            <span className={styles.label}>Downlink:</span>
            <span className={styles.value}>{networkInfo.downlink} Mbps</span>
          </div>
        )}

        {networkInfo.rtt !== undefined && (
          <div className={styles.item}>
            <span className={styles.label}>RTT:</span>
            <span className={styles.value}>{networkInfo.rtt} ms</span>
          </div>
        )}

        {networkInfo.saveData !== undefined && (
          <div className={styles.item}>
            <span className={styles.label}>Data Saver:</span>
            <span className={styles.value}>
              {networkInfo.saveData ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
