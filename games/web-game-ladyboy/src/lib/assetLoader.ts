import { Assets, Texture } from 'pixi.js';

import { ASSETS, SOUNDS } from './constants';

export interface GameAssets {
  logo: Texture;
  introVideo: HTMLVideoElement;
  sounds: {
    backgroundMusic: HTMLAudioElement;
  };
  // Game scene
  screenLeftSide: Texture;
  desktopLowerBg: Texture;
  mobileLowerBg: Texture;
  // Doors
  doorFrames: Texture[];
  // Guy animations
  guyStandingFrames: Texture[];
  guyWalkingFrames: Texture[];
  guyWalkingPassFrames: Texture[];
  guyWalkingFailFrames: Texture[];
  // Lady animations
  ladyFrames: Texture[];
  ladyboyFrames: Texture[];
  // Monkey animations
  monkeyFrames: Texture[];
  monkeyWinFrames: Texture[];
  // Multipliers
  multiplierRed: Texture;
  multiplierGreen: Texture;
  multiplierSilver: Texture;
  multiplierYellow: Texture;
  multiplierYellowBanana: Texture;
  multiplierYellowBg: Texture;
  // Game elements
  tuktuk: Texture;
  beerBottle: Texture;
  // Go Jerk bonus
  goJerkLogo: Texture;
  goJerkFrames: Texture[];
  // Ping Pong bonus
  pingPongImg: Texture;
}

export type AssetLoadProgress = {
  progress: number; // 0-100
};

const BUNDLE_ID = 'ladyboy-assets';

// Track if bundle has been registered to avoid duplicates on retry
let bundleRegistered = false;

/**
 * Preloads video element and waits until it can play through
 */
function preloadVideo(src: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const handleCanPlay = () => {
      video.removeEventListener('canplaythrough', handleCanPlay);
      video.removeEventListener('error', handleError);
      resolve(video);
    };

    const handleError = () => {
      video.removeEventListener('canplaythrough', handleCanPlay);
      video.removeEventListener('error', handleError);
      reject(new Error(`Failed to load video: ${src}`));
    };

    video.addEventListener('canplaythrough', handleCanPlay);
    video.addEventListener('error', handleError);

    video.src = src;
    video.load();
  });
}

/**
 * Preloads audio element and waits until it can play through
 */
function preloadAudio(src: string): Promise<HTMLAudioElement> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.preload = 'auto';

    const handleCanPlay = () => {
      audio.removeEventListener('canplaythrough', handleCanPlay);
      audio.removeEventListener('error', handleError);
      resolve(audio);
    };

    const handleError = () => {
      audio.removeEventListener('canplaythrough', handleCanPlay);
      audio.removeEventListener('error', handleError);
      reject(new Error(`Failed to load audio: ${src}`));
    };

    audio.addEventListener('canplaythrough', handleCanPlay);
    audio.addEventListener('error', handleError);

    audio.src = src;
    audio.load();
  });
}

/**
 * Preloads fonts using FontFace API
 */
async function preloadFonts(): Promise<void> {
  const fontWeights = [
    { weight: '400', file: 'ClashDisplay-Regular.otf' },
    { weight: '500', file: 'ClashDisplay-Medium.otf' },
    { weight: '600', file: 'ClashDisplay-Semibold.otf' },
    { weight: '700', file: 'ClashDisplay-Bold.otf' },
  ];

  const fontPromises = fontWeights.map(async ({ weight, file }) => {
    const font = new FontFace('ClashDisplay', `url(/fonts/${file})`, {
      weight,
    });
    const loadedFont = await font.load();
    document.fonts.add(loadedFont);
  });

  await Promise.all(fontPromises);
}

/**
 * Loads all game assets in parallel with progress tracking
 */
export async function loadGameAssets(
  onProgress?: (progress: AssetLoadProgress) => void,
): Promise<GameAssets> {
  // Build asset manifest for bundle loading
  const assetManifest: Record<string, string> = {
    logo: ASSETS.LOGO,
    screenLeftSide: ASSETS.SCREEN_LEFT_SIDE,
    desktopLowerBg: ASSETS.DESKTOP_LOWER_BG,
    mobileLowerBg: ASSETS.MOBILE_LOWER_BG,
    // Door animation frames
    door1: ASSETS.DOOR_VARIANT_1,
    door2: ASSETS.DOOR_VARIANT_2,
    door3: ASSETS.DOOR_VARIANT_3,
    door4: ASSETS.DOOR_VARIANT_4,
    // Guy standing animation
    guyStanding1: ASSETS.GUY_STANDING_1,
    guyStanding2: ASSETS.GUY_STANDING_2,
    guyStanding3: ASSETS.GUY_STANDING_3,
    guyStanding4: ASSETS.GUY_STANDING_4,
    // Guy walking animation (movement to door)
    guyWalking1: ASSETS.GUY_WALKING_1,
    guyWalking2: ASSETS.GUY_WALKING_2,
    guyWalking3: ASSETS.GUY_WALKING_3,
    guyWalking4: ASSETS.GUY_WALKING_4,
    guyWalking5: ASSETS.GUY_WALKING_5,
    // Guy walking pass animation (reaction after door opens)
    guyWalkingPass1: ASSETS.GUY_WALKING_PASS_1,
    guyWalkingPass2: ASSETS.GUY_WALKING_PASS_2,
    guyWalkingPass3: ASSETS.GUY_WALKING_PASS_3,
    // Guy walking fail animation
    guyWalkingFail1: ASSETS.GUY_WALKING_FAIL_1,
    guyWalkingFail2: ASSETS.GUY_WALKING_FAIL_2,
    guyWalkingFail3: ASSETS.GUY_WALKING_FAIL_3,
    guyWalkingFail4: ASSETS.GUY_WALKING_FAIL_4,
    // Lady animation
    lady1: ASSETS.LADY_VARIANT_1,
    lady2: ASSETS.LADY_VARIANT_2,
    lady3: ASSETS.LADY_VARIANT_3,
    lady4: ASSETS.LADY_VARIANT_4,
    // Ladyboy animation
    ladyboy1: ASSETS.LADYBOY_VARIANT_1,
    ladyboy2: ASSETS.LADYBOY_VARIANT_2,
    ladyboy3: ASSETS.LADYBOY_VARIANT_3,
    ladyboy4: ASSETS.LADYBOY_VARIANT_4,
    // Monkey animation
    monkey1: ASSETS.MONKEY_VARIANT_1,
    monkey2: ASSETS.MONKEY_VARIANT_2,
    monkey3: ASSETS.MONKEY_VARIANT_3,
    monkey4: ASSETS.MONKEY_VARIANT_4,
    monkey5: ASSETS.MONKEY_VARIANT_5,
    // Monkey win animation
    monkeyWin1: ASSETS.MONKEY_WIN_1,
    monkeyWin2: ASSETS.MONKEY_WIN_2,
    monkeyWin3: ASSETS.MONKEY_WIN_3,
    monkeyWin4: ASSETS.MONKEY_WIN_4,
    monkeyWin5: ASSETS.MONKEY_WIN_5,
    // Multipliers
    multiplierRed: ASSETS.MULTIPLIER_RED,
    multiplierGreen: ASSETS.MULTIPLIER_GREEN,
    multiplierSilver: ASSETS.MULTIPLIER_SILVER,
    multiplierYellow: ASSETS.MULTIPLIER_YELLOW,
    multiplierYellowBanana: ASSETS.MULTIPLIER_YELLOW_BANANA,
    multiplierYellowBg: ASSETS.MULTIPLIER_YELLOW_BG,
    tuktuk: ASSETS.TUKTUK,
    beerBottle: ASSETS.BEER_BOTTLE,
    // Go Jerk bonus
    goJerkLogo: ASSETS.GO_JERK_LOGO,
    goJerkVariant1: ASSETS.GO_JERK_VARIANT_1,
    goJerkVariant2: ASSETS.GO_JERK_VARIANT_2,
    goJerkVariant3: ASSETS.GO_JERK_VARIANT_3,
    goJerkVariant4: ASSETS.GO_JERK_VARIANT_4,
    // Ping Pong bonus
    pingPongImg: ASSETS.PING_PONG_IMG,
  };

  // Register bundle only once (prevents duplicate registration on retry)
  if (!bundleRegistered) {
    Assets.addBundle(BUNDLE_ID, assetManifest);
    bundleRegistered = true;
  }

  // Track progress for all asset types
  // Images: 60%, Video: 20%, Audio: 15%, Fonts: 5%
  let imageProgress = 0;
  let videoLoaded = false;
  let audioLoaded = false;
  let fontsLoaded = false;

  const reportProgress = () => {
    const total =
      imageProgress * 0.6 +
      (videoLoaded ? 100 : 0) * 0.2 +
      (audioLoaded ? 100 : 0) * 0.15 +
      (fontsLoaded ? 100 : 0) * 0.05;
    onProgress?.({ progress: Math.round(total) });
  };

  // Load all assets in parallel
  const [loadedAssets, introVideo, sounds] = await Promise.all([
    // Images (PIXI)
    Assets.loadBundle(BUNDLE_ID, (progress) => {
      imageProgress = progress * 100;
      reportProgress();
    }),

    // Video
    preloadVideo(ASSETS.INTRO_VIDEO).then((video) => {
      videoLoaded = true;
      reportProgress();
      return video;
    }),

    // Audio
    preloadAudio(SOUNDS.BACKGROUND_SOUNDS).then((backgroundMusic) => {
      audioLoaded = true;
      reportProgress();
      return { backgroundMusic };
    }),

    // Fonts
    preloadFonts().then(() => {
      fontsLoaded = true;
      reportProgress();
    }),
  ]);

  return {
    logo: loadedAssets.logo,
    screenLeftSide: loadedAssets.screenLeftSide,
    desktopLowerBg: loadedAssets.desktopLowerBg,
    mobileLowerBg: loadedAssets.mobileLowerBg,
    introVideo,
    sounds,
    // Door frames
    doorFrames: [
      loadedAssets.door1,
      loadedAssets.door2,
      loadedAssets.door3,
      loadedAssets.door4,
    ],
    // Guy animations
    guyStandingFrames: [
      loadedAssets.guyStanding1,
      loadedAssets.guyStanding2,
      loadedAssets.guyStanding3,
      loadedAssets.guyStanding4,
    ],
    guyWalkingFrames: [
      loadedAssets.guyWalking1,
      loadedAssets.guyWalking2,
      loadedAssets.guyWalking3,
      loadedAssets.guyWalking4,
      loadedAssets.guyWalking5,
    ],
    guyWalkingPassFrames: [
      loadedAssets.guyWalkingPass1,
      loadedAssets.guyWalkingPass2,
      loadedAssets.guyWalkingPass3,
    ],
    guyWalkingFailFrames: [
      loadedAssets.guyWalkingFail1,
      loadedAssets.guyWalkingFail2,
      loadedAssets.guyWalkingFail3,
      loadedAssets.guyWalkingFail4,
    ],
    // Lady animations
    ladyFrames: [
      loadedAssets.lady1,
      loadedAssets.lady2,
      loadedAssets.lady3,
      loadedAssets.lady4,
    ],
    ladyboyFrames: [
      loadedAssets.ladyboy1,
      loadedAssets.ladyboy2,
      loadedAssets.ladyboy3,
      loadedAssets.ladyboy4,
    ],
    // Monkey animations
    monkeyFrames: [
      loadedAssets.monkey1,
      loadedAssets.monkey2,
      loadedAssets.monkey3,
      loadedAssets.monkey4,
      loadedAssets.monkey5,
    ],
    monkeyWinFrames: [
      loadedAssets.monkeyWin1,
      loadedAssets.monkeyWin2,
      loadedAssets.monkeyWin3,
      loadedAssets.monkeyWin4,
      loadedAssets.monkeyWin5,
    ],
    // Multipliers
    multiplierRed: loadedAssets.multiplierRed,
    multiplierGreen: loadedAssets.multiplierGreen,
    multiplierSilver: loadedAssets.multiplierSilver,
    multiplierYellow: loadedAssets.multiplierYellow,
    multiplierYellowBanana: loadedAssets.multiplierYellowBanana,
    multiplierYellowBg: loadedAssets.multiplierYellowBg,
    tuktuk: loadedAssets.tuktuk,
    beerBottle: loadedAssets.beerBottle,
    // Go Jerk bonus
    goJerkLogo: loadedAssets.goJerkLogo,
    goJerkFrames: [
      loadedAssets.goJerkVariant1,
      loadedAssets.goJerkVariant2,
      loadedAssets.goJerkVariant3,
      loadedAssets.goJerkVariant4,
    ],
    // Ping Pong bonus
    pingPongImg: loadedAssets.pingPongImg,
  };
}
