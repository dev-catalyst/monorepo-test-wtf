'use client';

import { CSSProperties } from 'react';

import { useMobileDetect } from '../hooks/useMobileDetect.js';

interface GameHeaderProps {
  gameName: string;
  logoSrc: string;
}

const headerStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  zIndex: 10,
  pointerEvents: 'none',
};

const logoContainerBase: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  margin: 'auto',
};

const logoStyle: CSSProperties = {
  width: '100%',
  height: 'auto',
  objectFit: 'contain',
  pointerEvents: 'auto',
};

export function GameHeader({ gameName, logoSrc }: GameHeaderProps) {
  const { isMobile } = useMobileDetect();

  const logoContainerStyle: CSSProperties = {
    ...logoContainerBase,
    width: isMobile ? 190 : 300,
    paddingTop: isMobile ? '0.5rem' : '2rem',
  };

  return (
    <header style={headerStyle}>
      <div style={logoContainerStyle}>
        <img
          src={logoSrc}
          alt={`${gameName} Logo`}
          width={260}
          height={130}
          style={logoStyle}
        />
      </div>
    </header>
  );
}
