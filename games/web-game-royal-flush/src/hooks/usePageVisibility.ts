import { useEffect, useRef } from 'react';

interface UsePageVisibilityOptions {
  onHidden: () => void; // triggered when user navigates away from the page
  onVisible: () => void; // triggered when user navigates back to the page
}

export function usePageVisibility({
  onHidden,
  onVisible,
}: UsePageVisibilityOptions) {
  const onHiddenRef = useRef(onHidden);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onHiddenRef.current = onHidden;
    onVisibleRef.current = onVisible;
  }, [onHidden, onVisible]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        onHiddenRef.current();
      } else {
        onVisibleRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
}
