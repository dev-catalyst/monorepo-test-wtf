/**
 * Theme configuration for game UI customization
 */
export interface GameTheme {
  /** Theme name identifier */
  name: string;

  /** Color palette */
  colors: {
    /** Primary brand color */
    primary: string;
    /** Secondary brand color */
    secondary: string;
    /** Accent color for highlights */
    accent: string;
    /** Main background color */
    background: string;
    /** Surface/card background color */
    surface: string;
    /** Primary text color */
    text: string;
    /** Muted/secondary text color */
    textMuted: string;
    /** Win state color */
    win: string;
    /** Loss state color */
    loss: string;
    /** Multiplier display color */
    multiplier: string;
  };

  /** Font families */
  fonts: {
    /** Heading font family */
    heading: string;
    /** Body text font family */
    body: string;
    /** Monospace font family */
    mono: string;
  };

  /** Asset URLs */
  assets: {
    /** Logo image URL */
    logo: string;
    /** Background image URL (optional) */
    background?: string;
    /** Loading spinner/animation URL (optional) */
    loadingSpinner?: string;
  };

  /** Sound effect URLs (optional) */
  sounds?: {
    /** Bet placement sound */
    betPlace?: string;
    /** Win sound */
    win?: string;
    /** Lose sound */
    lose?: string;
    /** Bonus trigger sound */
    bonus?: string;
  };

  /** Game-specific custom properties */
  custom?: Record<string, unknown>;
}
