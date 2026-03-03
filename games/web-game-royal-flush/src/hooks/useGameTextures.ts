import { useEffect, useState } from 'react';

import * as PIXI from 'pixi.js';
import { ASSETS, FLUSHING_ITEM_SOURCES } from '@/lib/constants';

interface StaticTextures {
  bg: PIXI.Texture | null;
  seat: PIXI.Texture | null;
  water: PIXI.Texture | null;
}

interface GameTextures {
  staticTextures: StaticTextures;
  itemTextures: PIXI.Texture[];
  pooTexture: PIXI.Texture | null;
  pooWaterTexture: PIXI.Texture | null;
  peeWaterTexture: PIXI.Texture | null;
  peeStreamTextures: PIXI.Texture[];
  phoneTexture: PIXI.Texture | null;
  phoneWaterTexture: PIXI.Texture | null;
  phoneInHandTextures: PIXI.Texture[];
  plungerTexture: PIXI.Texture | null;
  plungerSuccessTexture: PIXI.Texture | null;
  plungerWaterTexture: PIXI.Texture | null;
  isLoading: boolean;
  loadingProgress: number;
}

export function useGameTextures(): GameTextures {
  const [staticTextures, setStaticTextures] = useState<StaticTextures>({
    bg: null,
    seat: null,
    water: null,
  });
  const [itemTextures, setItemTextures] = useState<PIXI.Texture[]>([]);
  const [pooTexture, setPooTexture] = useState<PIXI.Texture | null>(null);
  const [pooWaterTexture, setPooWaterTexture] = useState<PIXI.Texture | null>(
    null,
  );
  const [peeWaterTexture, setPeeWaterTexture] = useState<PIXI.Texture | null>(
    null,
  );
  const [peeStreamTextures, setPeeStreamTextures] = useState<PIXI.Texture[]>(
    [],
  );
  const [phoneTexture, setPhoneTexture] = useState<PIXI.Texture | null>(null);
  const [phoneWaterTexture, setPhoneWaterTexture] =
    useState<PIXI.Texture | null>(null);
  const [phoneInHandTextures, setPhoneInHandTextures] = useState<
    PIXI.Texture[]
  >([]);
  const [plungerTexture, setPlungerTexture] = useState<PIXI.Texture | null>(
    null,
  );
  const [plungerSuccessTexture, setPlungerSuccessTexture] =
    useState<PIXI.Texture | null>(null);
  const [plungerWaterTexture, setPlungerWaterTexture] =
    useState<PIXI.Texture | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Load static textures
  useEffect(() => {
    const loadStaticTextures = async () => {
      const [bgTexture, seatTexture, waterTexture] = await Promise.all([
        PIXI.Assets.load(ASSETS.BACKGROUND_IMG),
        PIXI.Assets.load(ASSETS.TOILET_SEAT),
        PIXI.Assets.load(ASSETS.WATER),
      ]);

      setStaticTextures({
        bg: bgTexture,
        seat: seatTexture,
        water: waterTexture,
      });
    };

    loadStaticTextures();
  }, []);

  // Load all game textures
  useEffect(() => {
    const loadTextures = async () => {
      try {
        const totalAssets = FLUSHING_ITEM_SOURCES.length + 13; // items + poo + poo_water + pee_water + 3 pee streams + phone + phone_water + 3 phone_in_hand + plunger + plunger_success + plunger_water
        let loadedCount = 0;

        const updateProgress = () => {
          loadedCount++;
          setLoadingProgress(Math.floor((loadedCount / totalAssets) * 100));
        };

        // Load flushing item textures
        const loadedItemTextures = await Promise.all(
          FLUSHING_ITEM_SOURCES.map(async (src) => {
            const texture = await PIXI.Assets.load(src);
            updateProgress();
            return texture;
          }),
        );
        setItemTextures(loadedItemTextures);

        // Load POO texture
        const loadedPooTexture = await PIXI.Assets.load(ASSETS.POO);
        updateProgress();
        setPooTexture(loadedPooTexture);

        // Load POO water texture
        const loadedPooWater = await PIXI.Assets.load(ASSETS.POO_WATER);
        updateProgress();
        setPooWaterTexture(loadedPooWater);

        // Load PEE water texture
        const loadedPeeWater = await PIXI.Assets.load(ASSETS.PEE_WATER);
        updateProgress();
        setPeeWaterTexture(loadedPeeWater);

        // Load PEE stream textures
        const loadedPeeStreams = await Promise.all([
          PIXI.Assets.load(ASSETS.PEE_STREAM_1),
          PIXI.Assets.load(ASSETS.PEE_STREAM_2),
          PIXI.Assets.load(ASSETS.PEE_STREAM_3),
        ]);
        loadedPeeStreams.forEach(() => updateProgress());
        setPeeStreamTextures(loadedPeeStreams);

        // Load PHONE texture
        const loadedPhoneTexture = await PIXI.Assets.load(ASSETS.PHONE);
        updateProgress();
        setPhoneTexture(loadedPhoneTexture);

        // Load PHONE water texture (purple)
        const loadedPhoneWater = await PIXI.Assets.load(ASSETS.PURPLE_WATER);
        updateProgress();
        setPhoneWaterTexture(loadedPhoneWater);

        // Load PHONE in hand animation textures
        const loadedPhoneInHand = await Promise.all([
          PIXI.Assets.load(ASSETS.PHONE_IN_HAND_1),
          PIXI.Assets.load(ASSETS.PHONE_IN_HAND_2),
          PIXI.Assets.load(ASSETS.PHONE_IN_HAND_3),
        ]);
        loadedPhoneInHand.forEach(() => updateProgress());
        setPhoneInHandTextures(loadedPhoneInHand);

        // Load PLUNGER texture
        const loadedPlungerTexture = await PIXI.Assets.load(ASSETS.PLUNGER);
        updateProgress();
        setPlungerTexture(loadedPlungerTexture);

        // Load PLUNGER SUCCESS texture
        const loadedPlungerSuccessTexture = await PIXI.Assets.load(
          ASSETS.PLUNGER_SUCCESS,
        );
        updateProgress();
        setPlungerSuccessTexture(loadedPlungerSuccessTexture);

        // Load PLUNGER water texture (orange)
        const loadedPlungerWater = await PIXI.Assets.load(ASSETS.ORANGE_WATER);
        updateProgress();
        setPlungerWaterTexture(loadedPlungerWater);

        setLoadingProgress(100);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading textures:', error);
        setIsLoading(false);
      }
    };

    loadTextures();
  }, []);

  return {
    staticTextures,
    itemTextures,
    pooTexture,
    pooWaterTexture,
    peeWaterTexture,
    peeStreamTextures,
    phoneTexture,
    phoneWaterTexture,
    phoneInHandTextures,
    plungerTexture,
    plungerSuccessTexture,
    plungerWaterTexture,
    isLoading,
    loadingProgress,
  };
}
