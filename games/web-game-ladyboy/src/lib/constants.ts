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
  LOWER_BG: '/assets/images/animations/game/lower-bg.webp',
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
