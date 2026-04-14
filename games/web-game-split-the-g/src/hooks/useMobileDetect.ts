import { useEffect, useState } from 'react';

const MOBILE_BREAKPOINT = 600;
const TABLET_BREAKPOINT = 1199;

export function useMobileDetect() {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= MOBILE_BREAKPOINT;
  });
  const [isTablet, setIsTablet] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > MOBILE_BREAKPOINT &&
      window.innerWidth <= TABLET_BREAKPOINT
    );
  });
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth > TABLET_BREAKPOINT;
  });

  useEffect(() => {
    const checkDeviceType = () => {
      const width = window.innerWidth;
      setIsMobile(width <= MOBILE_BREAKPOINT);
      setIsTablet(width > MOBILE_BREAKPOINT && width <= TABLET_BREAKPOINT);
      setIsDesktop(width > TABLET_BREAKPOINT);
    };

    // Check on mount
    checkDeviceType();

    // Listen for resize and orientation change events
    window.addEventListener('resize', checkDeviceType);
    window.addEventListener('orientationchange', checkDeviceType);

    // Clean up event listeners on unmount
    return () => {
      window.removeEventListener('resize', checkDeviceType);
      window.removeEventListener('orientationchange', checkDeviceType);
    };
  }, []);

  return { isMobile, isTablet, isDesktop };
}
