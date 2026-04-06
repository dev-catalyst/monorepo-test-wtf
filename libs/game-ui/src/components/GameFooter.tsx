'use client';

import { CSSProperties, ReactNode } from 'react';

import { useMobileDetect } from '../hooks/useMobileDetect.js';

interface GameFooterProps {
  children: ReactNode;
}

const footerBase: CSSProperties = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  zIndex: 99,
};

export function GameFooter({ children }: GameFooterProps) {
  const { isMobile } = useMobileDetect();

  const footerStyle: CSSProperties = {
    ...footerBase,
    ...(isMobile ? { display: 'flex', order: 2 } : {}),
  };

  return <footer style={footerStyle}>{children}</footer>;
}
