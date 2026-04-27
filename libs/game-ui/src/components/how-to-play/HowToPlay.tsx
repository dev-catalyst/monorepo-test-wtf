'use client';

import { CSSProperties, ReactNode } from 'react';

import { SVGIcon } from '../svg-icon/SVGIcon.js';

interface HowToPlayProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  animation: 'gameUiFadeIn 0.25s ease',
};

const backdropStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(0, 0, 0, 0.7)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  animation: 'gameUiFadeIn 0.25s ease',
};

const modalStyle: CSSProperties = {
  position: 'relative',
  background: 'black',
  border: '1px solid white',
  borderRadius: 8,
  width: 477,
  height: 451,
  padding: '24px 20px',
  boxShadow: '3px 4px 4px 0 rgba(0,0,0,0.25)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  animation: 'gameUiScaleIn 0.25s ease',
  overflowY: 'auto' as const,
};

const closeButtonBase: CSSProperties = {
  position: 'absolute',
  top: 13,
  right: 15,
  width: 32,
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  background: 'transparent',
  border: '2px solid white',
  fill: 'white',
  color: 'white',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
};

const titleStyle: CSSProperties = {
  fontSize: 20,
  fontWeight: 600,
  color: 'white',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  textAlign: 'center',
  marginBottom: 24,
};

export const howToPlayStyles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  } as CSSProperties,
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  } as CSSProperties,
  subtitle: {
    fontSize: 16,
    fontWeight: 600,
    color: 'white',
    textAlign: 'center',
  } as CSSProperties,
  text: {
    fontSize: 11,
    color: '#D2D2D2',
    lineHeight: 1.625,
  } as CSSProperties,
};

const KEYFRAMES = `
@keyframes gameUiFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes gameUiScaleIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}`;

export function HowToPlay({
  isOpen,
  onClose,
  title,
  children,
}: HowToPlayProps) {
  if (!isOpen) return null;

  return (
    <>
      <style>{KEYFRAMES}</style>
      <div style={overlayStyle}>
        <div style={backdropStyle} onClick={onClose} />
        <div style={modalStyle}>
          <button
            onClick={onClose}
            style={closeButtonBase}
            aria-label="Close"
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#00FF00';
              e.currentTarget.style.color = '#00FF00';
              const svg = e.currentTarget.querySelector('svg');
              if (svg) svg.style.color = '#00FF00';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'white';
              e.currentTarget.style.color = 'white';
              const svg = e.currentTarget.querySelector('svg');
              if (svg) svg.style.color = 'white';
            }}
          >
            <SVGIcon name="closeIcon" />
          </button>
          <h2 style={titleStyle}>{title}</h2>
          {children}
        </div>
      </div>
    </>
  );
}
