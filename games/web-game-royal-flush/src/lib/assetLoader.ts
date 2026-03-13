import { Assets, Texture } from 'pixi.js';

import { ASSETS, FLUSHING_ITEM_SOURCES, SOUNDS } from './constants';

export interface GameAssets {
  background: Texture;
  toiletSeat: Texture;
  water: Texture;
  peeWater: Texture;
  pooWater: Texture;
  phoneWater: Texture;
  plungerWater: Texture;
  logo: Texture;
  turdTime: Texture;
  weeeBonus: Texture;
  marbles: Texture;
  poo: Texture;
  phone: Texture;
  plunger: Texture;
  plungerSuccess: Texture;
  peeStreams: Texture[];
  flushingItems: Texture[];
  introVideo: HTMLVideoElement;
  sounds: {
    backgroundMusic: HTMLAudioElement;
    flush: HTMLAudioElement;
    hit: HTMLAudioElement;
    plungerSuckerSound: HTMLAudioElement;
  };
}

export type AssetLoadProgress = {
  progress: number; // 0-100
};

const BUNDLE_ID = 'royal-flush-assets';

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
    background: ASSETS.BACKGROUND_IMG,
    toiletSeat: ASSETS.TOILET_SEAT,
    water: ASSETS.WATER,
    peeWater: ASSETS.PEE_WATER,
    pooWater: ASSETS.POO_WATER,
    phoneWater: ASSETS.PURPLE_WATER,
    plungerWater: ASSETS.ORANGE_WATER,
    logo: ASSETS.LOGO,
    turdTime: ASSETS.TURD_TIME,
    weeeBonus: ASSETS.WEEE_BONUS,
    marbles: ASSETS.MARBLES,
    poo: ASSETS.POO,
    phone: ASSETS.PHONE,
    plunger: ASSETS.PLUNGER,
    plungerSuccess: ASSETS.PLUNGER_SUCCESS,
    peeStream1: ASSETS.PEE_STREAM_1,
    peeStream2: ASSETS.PEE_STREAM_2,
    peeStream3: ASSETS.PEE_STREAM_3,
  };

  // Add flushing items to manifest
  FLUSHING_ITEM_SOURCES.forEach((path, index) => {
    assetManifest[`flushingItem${index}`] = path;
  });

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
    Promise.all([
      preloadAudio(SOUNDS.BACKGROUND_SOUNDS),
      preloadAudio(SOUNDS.FLUSH_SOUND),
      preloadAudio(SOUNDS.HIT_SOUND),
      preloadAudio(SOUNDS.TOILET_SUCKER_PLUNGER),
    ]).then(([backgroundMusic, flush, hit, plungerSuckerSound]) => {
      audioLoaded = true;
      reportProgress();
      return { backgroundMusic, flush, hit, plungerSuckerSound };
    }),

    // Fonts
    preloadFonts().then(() => {
      fontsLoaded = true;
      reportProgress();
    }),
  ]);

  // Extract flushing items into array
  const flushingItems: Texture[] = FLUSHING_ITEM_SOURCES.map(
    (_, index) => loadedAssets[`flushingItem${index}`],
  );

  return {
    background: loadedAssets.background,
    toiletSeat: loadedAssets.toiletSeat,
    water: loadedAssets.water,
    peeWater: loadedAssets.peeWater,
    pooWater: loadedAssets.pooWater,
    phoneWater: loadedAssets.phoneWater,
    plungerWater: loadedAssets.plungerWater,
    logo: loadedAssets.logo,
    turdTime: loadedAssets.turdTime,
    weeeBonus: loadedAssets.weeeBonus,
    marbles: loadedAssets.marbles,
    poo: loadedAssets.poo,
    phone: loadedAssets.phone,
    plunger: loadedAssets.plunger,
    plungerSuccess: loadedAssets.plungerSuccess,
    peeStreams: [
      loadedAssets.peeStream1,
      loadedAssets.peeStream2,
      loadedAssets.peeStream3,
    ],
    flushingItems,
    introVideo,
    sounds,
  };
}
