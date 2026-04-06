'use client';

import { createAssetContext } from '@wtfstudios/game-ui';

import { GameAssets } from '../lib/assetLoader';

export const { AssetProvider, useAssets } = createAssetContext<GameAssets>();
