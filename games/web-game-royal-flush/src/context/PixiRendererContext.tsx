'use client';

import { PixiGameRenderer } from '@/lib/pixiRenderUtils';

import { createPixiRendererContext } from '@wtfstudios/game-ui';

export const { PixiRendererProvider, usePixiRenderer, useSetPixiRenderer } =
  createPixiRendererContext<PixiGameRenderer>();
