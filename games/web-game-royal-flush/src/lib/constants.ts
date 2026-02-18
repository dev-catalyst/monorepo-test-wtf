// Risk level colors
export const COLORS = {
  low: '#E128FF',
  medium: '#48C8FF',
  high: '#FFED28',
} as const;

// Risk levels
export const RISK_LEVELS = ['low', 'medium', 'high'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

// Flushing item image paths
export const FLUSHING_ITEM_SOURCES = [
  '/assets/images/flushing-item/bonnie.png',
  '/assets/images/flushing-item/bottle.png',
  '/assets/images/flushing-item/rugby-kiwi.png',
  '/assets/images/flushing-item/meat-pie.png',
  '/assets/images/flushing-item/hockey-puck.png',
  '/assets/images/flushing-item/tim-hortons-coffee.png',
  '/assets/images/flushing-item/ramen-bowl.png',
  '/assets/images/flushing-item/surstromming.png',
  '/assets/images/flushing-item/burrito.png',
  '/assets/images/flushing-item/ciggie.png',
  '/assets/images/flushing-item/fish.png',
  '/assets/images/flushing-item/hamster.png',
  '/assets/images/flushing-item/hulk.png',
  '/assets/images/flushing-item/pedo.png',
  '/assets/images/flushing-item/trump.png',
] as const;

// Asset paths
export const ASSETS = {
  BACKGROUND_IMG: '/assets/images/background-img.webp',
  TOILET_SEAT: '/assets/images/toilet-seat.webp',
  WATER: '/assets/images/water.png',
  PEE_WATER: '/assets/images/water-yellow.png',
  POO_WATER: '/assets/images/water-green.png',
  LOGO: '/assets/images/royal-flush-logo.webp',
  TURD_TIME: '/assets/images/turd-time.webp',
  WEEE_BONUS: '/assets/images/weee-bonus.webp',
  MARBLES: '/assets/images/marbles.png',
  POO: '/assets/images/poo.png',
  INTRO_VIDEO: '/assets/video/intro.mp4',
} as const;

export const SOUNDS = {
  BACKGROUND_MUSIC: '/sounds/move-and-shake.mp3',
  FLUSH: '/sounds/toilet-flush.mp3',
} as const;

// Game settings
export const GAME_SETTINGS = {
  MIN_BET: 0.5,
  BET_INCREMENT: 0.5,
  BOWL_RADIUS_MULTIPLIER: 0.52,
  BOWL_RADIUS_MULTIPLIER_MOBILE: 0.6,
  // Toilet seat height as percentage of canvas height (0.98 = 98%)
  TOILET_HEIGHT_SCALE: 1,
  VORTEX_ROTATION_SPEED: 0.022,
  MULTIPLIER_UPDATE_INTERVAL: 150,
  AUTO_GAME_DELAY: 1500,
  PARTICLE_COUNT: 15,
} as const;

// Animation settings
export const ANIMATION = {
  FADE_OUT_SPEED: 0.02,
  LOGO_FADE_SPEED: 0.08,
  ITEM_FADE_THRESHOLD: 120,
  PULSE_SPEED: 400,
  PULSE_SCALE: 0.08,
  VORTEX_ROTATION_SPEED: 0.022,
  MULTIPLIER_UPDATE_INTERVAL: 150,
} as const;

// Floater (flushing item) settings
export const FLOATER = {
  INITIAL_RADIUS_MULTIPLIER: 1.05,
  INITIAL_RADIUS_MULTIPLIER_MOBILE: 1.35,
  BASE_SPEED: 0.015,
  BASE_INWARD_SPEED: 0.4,
  SPEED_ADJUSTMENT_FACTOR: 0.004,
  INWARD_SPEED_ADJUSTMENT_FACTOR: 0.02,
  SPEED_ADJUSTMENT_CONSTANT: 150,
  SPEED_BASE_ADJUSTMENT: 0.015,
  INWARD_SPEED_BASE_ADJUSTMENT: 0.5,
  WOBBLE_INCREMENT: 0.1,
  WOBBLE_AMPLITUDE: 8,
  FINISH_RADIUS: 30,
  SIZE: 100,
  SIZE_MOBILE: 56,
  FONT_SIZE: '52px ClashDisplay, sans-serif',
  FADE_MIN_ALPHA: 0.2,
  FADE_MIN_ALPHA_MOBILE: 0.9,
  SPEED_VARIATION: 0.025,
  INWARD_SPEED_VARIATION: 0.5,
  WOBBLE_SPEED_VARIATION: 0.15,
  WOBBLE_AMPLITUDE_VARIATION: 12,
  ROTATION_SPEED_MIN: -0.08,
  ROTATION_SPEED_MAX: 0.08,
} as const;

// UI settings
export const UI = {
  LOGO_WIDTH: 160,
  LOGO_HEIGHT: 80,
  BET_BUTTON_SIZE: 96,
  CONTROL_BUTTON_SIZE: 48,
} as const;
