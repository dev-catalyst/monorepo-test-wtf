'use client';

import { LadyboyGameRenderer } from '@/lib/pixiRenderUtils';

import { createPixiRendererContext } from '@wtfstudios/game-ui';

export const { PixiRendererProvider, usePixiRenderer, useSetPixiRenderer } =
  createPixiRendererContext<LadyboyGameRenderer>();
