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
  '/assets/images/flushable-object/bonnie.png',
  '/assets/images/flushable-object/bottle.png',
  '/assets/images/flushable-object/rugby-kiwi.png',
  '/assets/images/flushable-object/meat-pie.png',
  '/assets/images/flushable-object/hockey-puck.png',
  '/assets/images/flushable-object/tim-hortons-coffee.png',
  '/assets/images/flushable-object/ramen-bowl.png',
  '/assets/images/flushable-object/surstromming.png',
  '/assets/images/flushable-object/burrito.png',
  '/assets/images/flushable-object/ciggie.png',
  '/assets/images/flushable-object/fish.png',
  '/assets/images/flushable-object/hamster.png',
  '/assets/images/flushable-object/hulk.png',
  '/assets/images/flushable-object/pedo.png',
  '/assets/images/flushable-object/trump.png',
] as const;

// Asset paths
export const ASSETS = {
  LOADING_BG: '/assets/images/loading-screen/Loading-bg.webp',
  WTFSTUDIOS_IMG: '/assets/images/loading-screen/WTFSTUDIOS.png',

  FLUSH_ITEMS_AND_HIT_MULTIPLIERS_IMG:
    '/assets/images/loading-screen/Flush-items-and-hit-multipliers.png',
  BIGGER_MULTIPLIERS_IMG:
    '/assets/images/loading-screen/Increase-risk-bigger-multipliers.png',
  CRAZIER_BONUSES_IMG:
    '/assets/images/loading-screen/Increase-risk-crazier-bonuses.png',

  TOILET_SEAT: '/assets/images/toilet-seat.webp',
  WATER: '/assets/images/water.png',
  LOGO: '/assets/images/logo/royal-flush-logo.webp',
  MARBLES: '/assets/images/background/marbles.png',
  INTRO_VIDEO: '/assets/video/intro.mp4',

  // Background assets
  BACKGROUND_IMG: '/assets/images/background/background-img.webp',
  AUTOPLAY_MODAL_BG: '/assets/images/background/autoplay-modal-bg.png',

  // Poo assets
  POO_WATER: '/assets/images/poo/water-green.png',
  TURD_TIME: '/assets/images/poo/turd-time.webp',
  POO: '/assets/images/poo/poo.png',

  // Pee assets
  WEEE_BONUS: '/assets/images/pee/weee-bonus.webp',
  PEE_WATER: '/assets/images/pee/water-yellow.png',
  PEE_STREAM_1: '/assets/images/pee/pee-stream-1.png',
  PEE_STREAM_2: '/assets/images/pee/pee-stream-2.png',
  PEE_STREAM_3: '/assets/images/pee/pee-stream-3.png',

  // Phone assets
  BOOTY_CALL: '/assets/images/phone/booty-call.webp',
  PHONE_IN_HAND_1: '/assets/images/phone/phone-in-hand-1.webp',
  PHONE_IN_HAND_2: '/assets/images/phone/phone-in-hand-2.webp',
  PHONE_IN_HAND_3: '/assets/images/phone/phone-in-hand-3.webp',
  PHONE: '/assets/images/phone/phone.webp',
  PURPLE_WATER: '/assets/images/phone/purple-water.webp',

  // Plunger assets
  PLUNGER_RUSH: '/assets/images/plunger/plunger-rush.webp',
  ORANGE_WATER: '/assets/images/plunger/orange-water.webp',
  PLUNGER: '/assets/images/plunger/plunger.png',
  PLUNGER_SUCCESS: '/assets/images/plunger/plunger-success.png',
} as const;

export const SOUNDS = {
  BACKGROUND_SOUNDS: '/sounds/casino-royale.mp3',
  POO_BACKGROUND_SOUNDS: '/sounds/poo-background.mp3',
  PEE_BACKGROUND_SOUNDS: '/sounds/pee-background.mp3',
  WIN_SOUND: '/sounds/win-sound.mp3',
  HIT_SOUND: '/sounds/hit-sound.mp3',
  FLUSH_SOUND: '/sounds/toilet-flush.mp3',
  PHONE_BONUS_MUSIC: '/sounds/phone-bonus-music.mp3',
  PHONE_RINGTONE: '/sounds/phone-ringtone.mp3',
  TOILET_SUCKER_PLUNGER: '/sounds/toilet-sucker-plunger.mp3',
  PLUNGER_BACKGROUND_SOUNDS: '/sounds/plunger-background.mp3',
} as const;

// Game settings
export const GAME_SETTINGS = {
  MIN_BET: 0.5,
  MAX_BET: 100.0,
  INITIAL_BALANCE: 2000.0,
  BET_INCREMENT: 0.5,
  BOWL_RADIUS_MULTIPLIER: 0.52,
  BOWL_RADIUS_MULTIPLIER_MOBILE: 0.6,
  // Toilet seat height as percentage of canvas height (0.98 = 98%)
  TOILET_HEIGHT_SCALE: 1,
  MULTIPLIER_UPDATE_INTERVAL: 150,
  AUTO_GAME_DELAY: 1500,
  INITIAL_PARTICLE_COUNT: 15,
  FINAL_PARTICLE_COUNT: 30,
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
  OUTCOME_ANIMATION_FREEZE_DURATION: 500,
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
    { multiplier: 125, probability: 0.00002602658047 },
    { multiplier: 75.11, probability: 0.0000336614997 },
    { multiplier: 49.89, probability: 0.00004172580201 },
    { multiplier: 37.29, probability: 0.00005568337273 },
    { multiplier: 25.21, probability: 0.0001361616256 },
    { multiplier: 20, probability: 0.0002981516798 },
    { multiplier: 15, probability: 0.000844742094 },
    { multiplier: 10, probability: 0.003312952384 },
    { multiplier: 6.5, probability: 0.01108918389 },
    { multiplier: 4, probability: 0.03086542642 },
    { multiplier: 3, probability: 0.04764203785 },
    { multiplier: 2, probability: 0.07051374954 },
    { multiplier: 1.25, probability: 0.08052889985 },
    { multiplier: 1, probability: 0.07601754345 },
    { multiplier: 0.75, probability: 0.06292647309 },
    { multiplier: 0.5, probability: 0.03872304781 },
    { multiplier: 0.25, probability: 0.5769065175 },
  ],
};

export const MULTIPLIER_RANGES = {
  low: { min: 0.25, max: 50 },
  medium: { min: 0.25, max: 100 },
  high: { min: 0.25, max: 250 },
} as const;

export const BONUS_MODE = {
  // PEE bonus settings
  WEEE_BONUS_DURATION: 3500,
  WEEE_BONUS_SCALE: 1.3,
  WEEE_ROTATION_ANGLE: 8,
  WEEE_ROTATION_SPEED: 100,
  PEE_STREAM_DURATION: 4000,
  PEE_STREAM_FRAME_DURATION: 200,
  PEE_STREAM_SIZE: 400,
  PEE_STREAM_SIZE_SMALL_DESKTOP: 300,
  PEE_STREAM_SIZE_MOBILE: 180,

  // POO bonus settings
  POO_SIZE: 280,
  POO_SIZE_MOBILE: 150,
  TURD_TIME_DURATION: 3500,
  TURD_TIME_SCALE: 1.3,
  TURD_ROTATION_ANGLE: 8,
  TURD_ROTATION_SPEED: 100,
  POO_SPEED_MULTIPLIER: 0.5,

  // PHONE bonus settings
  PHONE_SIZE: 280,
  PHONE_SIZE_MOBILE: 150,
  BOOTY_CALL_DURATION: 3500, // Logo display duration
  BOOTY_CALL_SCALE: 1.3,
  BOOTY_CALL_VIBRATE_ANGLE: 12, // Shake angle in degrees (stronger than poo/pee)
  BOOTY_CALL_VIBRATE_SPEED: 50, // Milliseconds per vibration (faster for ringing effect)
  BOOTY_CALL_VIBRATE_PAUSE: 800, // Pause between vibration cycles
  PHONE_IN_HAND_FRAME_DURATION: 250, // Milliseconds per hand animation frame
  PHONE_IN_HAND_START_DELAY: 500, // Delay after logo appears before hand animation starts
  PHONE_SPEED_MULTIPLIER: 0.5, // Same as POO - slower for longer animation
  PHONE_TOTAL_ANIMATION_DURATION: 5500, // 5-6 seconds total

  // PLUNGER bonus settings
  PLUNGER_SIZE: 400,
  PLUNGER_SIZE_SMALL_DESKTOP: 300,
  PLUNGER_SIZE_MOBILE: 200,
  PLUNGER_RUSH_DURATION: 3500, // Logo display duration (same as TURD_TIME/WEEE_BONUS)
  PLUNGER_RUSH_SCALE: 1.3,
  PLUNGER_RUSH_ROTATION_ANGLE: 8,
  PLUNGER_RUSH_ROTATION_SPEED: 100,
  PLUNGER_ANIMATION_DURATION: 5500, // 5-6 seconds total
  PLUNGER_SUCKER_DURATION: 1500, // 1-2 seconds showing PLUNGER_SUCCESS
  PLUNGER_PULLOUT_DURATION: 1000, // Pull out animation duration
  PLUNGER_SPEED_MULTIPLIER: 0.5, // Slower for longer animation
  PLUNGER_SWING_AMPLITUDE: 0.4, // Swing amplitude like pee
  PLUNGER_SWING_SPEED: 0.02, // Swing speed
  PLUNGER_SPIN_SLOWDOWN_RATE: 0.98, // Water spin slowdown rate (0.98 = 2% slower each frame)
  PLUNGER_SPIN_RESUME_SPEED: 0.05, // Rate at which water resumes spinning after plunge
  PLUNGER_SUCCESS_Y_OFFSET_SMALL_DESKTOP: 110, // Y-axis offset to center plunger success texture on small desktop screens

  // General settings
  WINNER_DISPLAY_DURATION: 5000,
  WINNER_TEXT_SCALE: 1.2,
} as const;
