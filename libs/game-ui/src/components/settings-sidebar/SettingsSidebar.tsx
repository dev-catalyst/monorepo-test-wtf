'use client';

import {
  ButtonHTMLAttributes,
  CSSProperties,
  ReactNode,
  useEffect,
  useState,
} from 'react';

import { HowToPlay } from '../how-to-play/HowToPlay.js';
import { SVGIcon } from '../svg-icon/SVGIcon.js';

interface SettingsSidebarProps {
  backgroundMusic: HTMLAudioElement;
  howToPlayTitle: string;
  howToPlayChildren: ReactNode;
}

/* ============================
   Styles
============================ */

const topLeftContainerStyle: CSSProperties = {
  position: 'absolute',
  top: 20,
  left: 15,
  right: 0,
  zIndex: 30,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  width: 'fit-content',
};

const iconButtonBase: CSSProperties = {
  width: 32,
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(0, 0, 0, 0.5)',
  borderRadius: '50%',
  border: '2px solid white',
  color: 'white',
  fill: 'white',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
};

const sidebarBase: CSSProperties = {
  position: 'fixed',
  top: 8,
  left: 0,
  width: 68,
  maxHeight: 284,
  height: '100%',
  padding: '20px 16px',
  borderTop: '1px solid white',
  borderBottom: '1px solid white',
  borderRight: '1px solid white',
  borderRadius: '0 8px 8px 0',
  background: 'rgba(0, 0, 0, 0.8)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  zIndex: 50,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  transition: 'transform 0.3s ease-out',
};

const closeButtonBase: CSSProperties = {
  width: 32,
  minWidth: 32,
  minHeight: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  border: '2px solid white',
  background: 'transparent',
  fill: 'white',
  color: 'white',
  marginBottom: 6,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
};

const menuButtonBase: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  color: 'white',
  fill: 'white',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
};

const menuLabelStyle: CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.08em',
  color: 'inherit',
  transition: 'color 0.2s ease',
};

/* ============================
   Hover helper
============================ */

function HoverButton({
  style,
  hoverStyle,
  children,
  onClick,
  ...rest
}: {
  style: CSSProperties;
  hoverStyle: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      style={style}
      onClick={onClick}
      onMouseEnter={(e) => {
        Object.assign(e.currentTarget.style, hoverStyle);
        const svg = e.currentTarget.querySelector('svg');
        if (svg) svg.style.color = (hoverStyle.color as string) ?? '';
      }}
      onMouseLeave={(e) => {
        Object.assign(e.currentTarget.style, style);
        const svg = e.currentTarget.querySelector('svg');
        if (svg) svg.style.color = (style.color as string) ?? '';
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

const hoverGreen: CSSProperties = {
  ...iconButtonBase,
  borderColor: '#00ff00',
  color: '#00ff00',
  fill: '#00ff00',
};

const hoverGreenMenu: CSSProperties = {
  ...menuButtonBase,
  color: '#00ff00',
  fill: '#00ff00',
};

const hoverGreenClose: CSSProperties = {
  ...closeButtonBase,
  borderColor: '#00ff00',
  color: '#00ff00',
  fill: '#00ff00',
};

/* ============================
   Component
============================ */

export function SettingsSidebar({
  backgroundMusic,
  howToPlayTitle,
  howToPlayChildren,
}: SettingsSidebarProps) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isHowToPlayOpen, setHowToPlayOpen] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(true);

  const toggleSidebar = () => setSidebarOpen((v) => !v);
  const openHowToPlay = () => setHowToPlayOpen(true);
  const closeHowToPlay = () => setHowToPlayOpen(false);

  const toggleMusic = () => {
    if (backgroundMusic.paused) {
      backgroundMusic
        .play()
        .then(() => setIsMusicPlaying(true))
        .catch(() => setIsMusicPlaying(false));
    } else {
      backgroundMusic.pause();
      setIsMusicPlaying(false);
    }
  };

  useEffect(() => {
    setIsMusicPlaying(!backgroundMusic.paused);
  }, [backgroundMusic]);

  const sidebarStyle: CSSProperties = {
    ...sidebarBase,
    transform: isSidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
  };

  return (
    <>
      {/* TOP LEFT BUTTONS */}
      <div style={topLeftContainerStyle}>
        <HoverButton
          style={iconButtonBase}
          hoverStyle={hoverGreen}
          onClick={toggleSidebar}
          aria-label="Toggle settings menu"
        >
          <SVGIcon name="menu" />
        </HoverButton>

        <HoverButton
          style={iconButtonBase}
          hoverStyle={hoverGreen}
          onClick={openHowToPlay}
          aria-label="How to play"
        >
          <SVGIcon name="info" />
        </HoverButton>
      </div>

      {/* SIDEBAR */}
      <div style={sidebarStyle}>
        <HoverButton
          style={closeButtonBase}
          hoverStyle={hoverGreenClose}
          onClick={() => setSidebarOpen(false)}
          aria-label="Close settings"
        >
          <SVGIcon name="closeIcon" />
        </HoverButton>

        <HoverButton
          style={menuButtonBase}
          hoverStyle={hoverGreenMenu}
          onClick={toggleMusic}
        >
          <SVGIcon name={isMusicPlaying ? 'soundIcon' : 'enableSoundIcon'} />
          <span style={menuLabelStyle}>Soundfx</span>
        </HoverButton>

        <HoverButton style={menuButtonBase} hoverStyle={hoverGreenMenu}>
          <SVGIcon name="musicIcon" />
          <span style={menuLabelStyle}>Music</span>
        </HoverButton>

        <HoverButton style={menuButtonBase} hoverStyle={hoverGreenMenu}>
          <SVGIcon name="settingsIcon" />
          <span style={menuLabelStyle}>Settings</span>
        </HoverButton>
      </div>

      <HowToPlay
        isOpen={isHowToPlayOpen}
        onClose={closeHowToPlay}
        title={howToPlayTitle}
      >
        {howToPlayChildren}
      </HowToPlay>
    </>
  );
}
