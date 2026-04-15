// Risk level colors
export const COLORS = {
  low: '#E128FF',
  medium: '#48C8FF',
  high: '#FFED28',
} as const;

// Risk levels
export const RISK_LEVELS = ['low', 'medium', 'high'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

// Asset paths
export const ASSETS = {
  // Loading screen
  LOADING_BG: '/assets/images/loading-screen/Loading-bg.webp',
  WTFSTUDIOS_IMG: '/assets/images/loading-screen/WTFSTUDIOS.png',
  GAME_INFO_1: '/assets/images/loading-screen/Game-info-1.png',
  GAME_INFO_2: '/assets/images/loading-screen/Game-info-2.png',
  GAME_INFO_3: '/assets/images/loading-screen/Game-info-3.png',

  // Logo
  LOGO: '/assets/images/logo/ladyboy-logo.webp',

  // Video
  INTRO_VIDEO: '/assets/video/intro.mp4',

  // Background
  BACKGROUND_IMG: '/assets/images/background/background-img.webp',
  AUTOPLAY_MODAL_BG: '/assets/images/background/autoplay-modal-bg.webp',
  WINNER_POPUP_MODAL_BG: '/assets/images/background/winner-popup-modal.webp',

  // Multipliers
  MULTIPLIER_YELLOW: '/assets/images/multiplier/multiplier-yellow.png',
  MULTIPLIER_YELLOW_BANANA:
    '/assets/images/multiplier/multiplier-yellow-banana.png',
  MULTIPLIER_YELLOW_BG: '/assets/images/multiplier/multiplier-yellow-bg.png',
  MULTIPLIER_SILVER: '/assets/images/multiplier/multiplier-silver.png',
  MULTIPLIER_RED: '/assets/images/multiplier/multiplier-red.png',
  MULTIPLIER_GREEN: '/assets/images/multiplier/multiplier-green.png',

  // Animations - Door
  DOOR_VARIANT_1: '/assets/images/animations/door/variant-1.webp',
  DOOR_VARIANT_2: '/assets/images/animations/door/variant-2.webp',
  DOOR_VARIANT_3: '/assets/images/animations/door/variant-3.webp',
  DOOR_VARIANT_4: '/assets/images/animations/door/variant-4.webp',

  // Animations - Guy Standing
  GUY_STANDING_1: '/assets/images/animations/guy/guy-standing/variant-1.webp',
  GUY_STANDING_2: '/assets/images/animations/guy/guy-standing/variant-2.webp',
  GUY_STANDING_3: '/assets/images/animations/guy/guy-standing/variant-3.webp',
  GUY_STANDING_4: '/assets/images/animations/guy/guy-standing/variant-4.webp',

  // Animations - Guy Walking (movement to door)
  GUY_WALKING_1: '/assets/images/animations/guy/guy-walking/variant-1.webp',
  GUY_WALKING_2: '/assets/images/animations/guy/guy-walking/variant-2.webp',
  GUY_WALKING_3: '/assets/images/animations/guy/guy-walking/variant-3.webp',
  GUY_WALKING_4: '/assets/images/animations/guy/guy-walking/variant-4.webp',
  GUY_WALKING_5: '/assets/images/animations/guy/guy-walking/variant-5.webp',

  // Animations - Guy Walking Fail
  GUY_WALKING_FAIL_1:
    '/assets/images/animations/guy/guy-walking-fail/variant-1.webp',
  GUY_WALKING_FAIL_2:
    '/assets/images/animations/guy/guy-walking-fail/variant-2.webp',
  GUY_WALKING_FAIL_3:
    '/assets/images/animations/guy/guy-walking-fail/variant-3.webp',
  GUY_WALKING_FAIL_4:
    '/assets/images/animations/guy/guy-walking-fail/variant-4.webp',

  // Animations - Guy Walking Pass (reaction after door opens)
  GUY_WALKING_PASS_1:
    '/assets/images/animations/guy/guy-walking-pass/variant-1.webp',
  GUY_WALKING_PASS_2:
    '/assets/images/animations/guy/guy-walking-pass/variant-2.webp',
  GUY_WALKING_PASS_3:
    '/assets/images/animations/guy/guy-walking-pass/variant-3.webp',

  // Animations - Lady of the Night
  LADY_VARIANT_1: '/assets/images/animations/lady-of-the-night/variant-1.webp',
  LADY_VARIANT_2: '/assets/images/animations/lady-of-the-night/variant-2.webp',
  LADY_VARIANT_3: '/assets/images/animations/lady-of-the-night/variant-3.webp',
  LADY_VARIANT_4: '/assets/images/animations/lady-of-the-night/variant-4.webp',

  // Animations - Ladyboy
  LADYBOY_VARIANT_1: '/assets/images/animations/ladyboy/variant-1.webp',
  LADYBOY_VARIANT_2: '/assets/images/animations/ladyboy/variant-2.webp',
  LADYBOY_VARIANT_3: '/assets/images/animations/ladyboy/variant-3.webp',
  LADYBOY_VARIANT_4: '/assets/images/animations/ladyboy/variant-4.webp',

  // Animations - Monkey
  MONKEY_VARIANT_1: '/assets/images/animations/monkey/variant-1.png',
  MONKEY_VARIANT_2: '/assets/images/animations/monkey/variant-2.png',
  MONKEY_VARIANT_3: '/assets/images/animations/monkey/variant-3.png',
  MONKEY_VARIANT_4: '/assets/images/animations/monkey/variant-4.png',
  MONKEY_VARIANT_5: '/assets/images/animations/monkey/variant-5.png',

  // Animations - Monkey Win
  MONKEY_WIN_1: '/assets/images/animations/monkey/win/variant-1.png',
  MONKEY_WIN_2: '/assets/images/animations/monkey/win/variant-2.png',
  MONKEY_WIN_3: '/assets/images/animations/monkey/win/variant-3.png',
  MONKEY_WIN_4: '/assets/images/animations/monkey/win/variant-4.png',
  MONKEY_WIN_5: '/assets/images/animations/monkey/win/variant-5.png',

  // Animations - Game Elements
  BEER_BOTTLE: '/assets/images/animations/game/beer-bottle.webp',
  DESKTOP_LOWER_BG: '/assets/images/animations/game/desktop-lower-bg.webp',
  MOBILE_LOWER_BG: '/assets/images/animations/game/mobile-lower-bg.webp',
  TUKTUK: '/assets/images/animations/game/tuktuk.webp',
  SCREEN_LEFT_SIDE: '/assets/images/animations/game/screen-left-side.webp',

  // Animations - Go Jerk Bonus
  GO_JERK_LOGO: '/assets/images/animations/game/go-jerk-logo.webp',
  GO_JERK_VARIANT_1: '/assets/images/animations/go-jerk/variant-1.webp',
  GO_JERK_VARIANT_2: '/assets/images/animations/go-jerk/variant-2.webp',
  GO_JERK_VARIANT_3: '/assets/images/animations/go-jerk/variant-3.webp',
  GO_JERK_VARIANT_4: '/assets/images/animations/go-jerk/variant-4.webp',

  // Animations - Ping Pong Bonus
  PING_PONG_IMG: '/assets/images/animations/ping-pong/ping-pong-img.webp',
} as const;

export const SOUNDS = {
  BACKGROUND_SOUNDS: '/sounds/background-music.mp3',
} as const;

// Game settings
export const GAME_SETTINGS = {
  MIN_BET: 0.5,
  MAX_BET: 100.0,
  BET_INCREMENT: 0.5,
} as const;

// Animation settings
export const ANIMATION = {
  // Door game animations
  DOOR_ANIMATION_FPS: 8,
  CHARACTER_ANIMATION_FPS: 10,
  MONKEY_ANIMATION_FPS: 6,
  COIN_FLIP_DURATION: 400,
  GUY_WALK_DURATION: 1200,
  BEER_BOTTLE_THROW_DURATION: 600,
  GO_JERK_LOGO_DURATION: 2000,
  GO_JERK_RIDE_SPEED: 1500, // ms per door traversal
  GO_JERK_PICKUP_DURATION: 400,
  GO_JERK_DROPOFF_DURATION: 400,
} as const;

// Dummy game data - TODO: Replace with backend data
export const DOOR_MULTIPLIERS_BY_RISK: Record<RiskLevel, number[]> = {
  low: [
    1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.2, 2.3, 2.4, 2.5,
    2.6, 2.7, 2.8, 2.9, 3.0,
  ],
  medium: [
    1.2, 1.5, 1.8, 1.9, 2.2, 2.5, 2.8, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.5, 9.0,
    10.0, 12.0, 15.0, 18.0, 20.0,
  ],
  high: [
    1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.5, 8.0, 10.0, 13.0, 16.0, 20.0, 25.0, 30.0,
    40.0, 50.0, 65.0, 80.0, 100.0, 150.0,
  ],
};

export function getDoorMultipliers(risk: RiskLevel): number[] {
  return DOOR_MULTIPLIERS_BY_RISK[risk];
}

/** @deprecated Use getDoorMultipliers(risk) instead */
export const DUMMY_MULTIPLIERS = DOOR_MULTIPLIERS_BY_RISK.medium;

// Bonus types that can be attached to a door result
export type DoorBonusType = 'go-jerk' | 'ping-pong';

export interface DoorBonus {
  type: DoorBonusType;
  targetDoor: number; // door index the bonus skips the player to
}

export interface DoorResult {
  doorIndex: number;
  isWin: boolean;
  bonus?: DoorBonus;
}

export const DUMMY_GAME_RESULTS: DoorResult[] = [
  { doorIndex: 0, isWin: true, bonus: { type: 'ping-pong', targetDoor: 0 } },
  { doorIndex: 1, isWin: true, bonus: { type: 'go-jerk', targetDoor: 6 } },
  { doorIndex: 2, isWin: true },
  { doorIndex: 3, isWin: true },
  { doorIndex: 4, isWin: true },
  { doorIndex: 5, isWin: true },
  { doorIndex: 6, isWin: true },
  { doorIndex: 7, isWin: true },
  { doorIndex: 8, isWin: false },
  { doorIndex: 9, isWin: true },
  { doorIndex: 10, isWin: true },
  { doorIndex: 11, isWin: true },
  { doorIndex: 12, isWin: true },
  { doorIndex: 13, isWin: true },
  { doorIndex: 14, isWin: true },
  { doorIndex: 15, isWin: true },
  { doorIndex: 16, isWin: true },
  { doorIndex: 17, isWin: true },
  { doorIndex: 18, isWin: true },
  { doorIndex: 19, isWin: true },
];

// Bonus mode constants
export const BONUS_MODE = {
  NONE: 'none',
  BONUS1: 'bonus1',
  BONUS2: 'bonus2',
  BONUS3: 'bonus3',
  BONUS4: 'bonus4',
} as const;

// Multiplier tables - TODO: Update with actual game math
export const MULTIPLIER_TABLES: Record<
  RiskLevel,
  { multiplier: number; probability: number }[]
> = {
  low: [
    { multiplier: 50, probability: 0.00002172338378 },
    { multiplier: 35, probability: 0.00002529958151 },
    { multiplier: 25, probability: 0.00003478013219 },
    { multiplier: 15.02, probability: 0.000141561311 },
    { multiplier: 9.98, probability: 0.0006821710014 },
    { multiplier: 7.46, probability: 0.00196535072 },
    { multiplier: 5.04, probability: 0.006820374648 },
    { multiplier: 3.5, probability: 0.01761469351 },
    { multiplier: 2.5, probability: 0.03522128541 },
    { multiplier: 2, probability: 0.05060066598 },
    { multiplier: 1.75, probability: 0.06056024625 },
    { multiplier: 1.5, probability: 0.07198498292 },
    { multiplier: 1.25, probability: 0.08414382214 },
    { multiplier: 1, probability: 0.09490849221 },
    { multiplier: 0.75, probability: 0.09882812712 },
    { multiplier: 0.5, probability: 0.08401388337 },
    { multiplier: 0.25, probability: 0.3924325403 },
  ],
  medium: [
    { multiplier: 100, probability: 0.0000233364514 },
    { multiplier: 70, probability: 0.00002770558226 },
    { multiplier: 50, probability: 0.00003317630415 },
    { multiplier: 30.04, probability: 0.00006681859725 },
    { multiplier: 19.96, probability: 0.0002391219288 },
    { multiplier: 14.92, probability: 0.0006856451722 },
    { multiplier: 10.08, probability: 0.002573206741 },
    { multiplier: 7, probability: 0.007315901023 },
    { multiplier: 5, probability: 0.016063825 },
    { multiplier: 4, probability: 0.02457759893 },
    { multiplier: 3, probability: 0.03793652104 },
    { multiplier: 2, probability: 0.05614886481 },
    { multiplier: 1.5, probability: 0.06344841997 },
    { multiplier: 1.25, probability: 0.06412375374 },
    { multiplier: 1, probability: 0.06053143958 },
    { multiplier: 0.75, probability: 0.05010724935 },
    { multiplier: 0.5, probability: 0.03083448534 },
    { multiplier: 0.25, probability: 0.5852629304 },
  ],
  high: [
    { multiplier: 250, probability: 0.00001672658757 },
    { multiplier: 175, probability: 0.00002128896397 },
    { multiplier: 125, probability: 0.00002808638892 },
    { multiplier: 49.89, probability: 0.00007826470488 },
    { multiplier: 37.29, probability: 0.0001456206635 },
    { multiplier: 25.21, probability: 0.0004100098089 },
    { multiplier: 20, probability: 0.001001564115 },
    { multiplier: 15, probability: 0.002829421429 },
    { multiplier: 10, probability: 0.007149648011 },
    { multiplier: 7, probability: 0.01568866142 },
    { multiplier: 5, probability: 0.02845959683 },
    { multiplier: 4, probability: 0.03580976706 },
    { multiplier: 3, probability: 0.04493825847 },
    { multiplier: 2, probability: 0.05133395541 },
    { multiplier: 1.5, probability: 0.04818584206 },
    { multiplier: 1, probability: 0.03697095951 },
    { multiplier: 0.5, probability: 0.01788854002 },
    { multiplier: 0.25, probability: 0.7060653829 },
  ],
};
