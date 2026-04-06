# Ladyboy Game

A new game built on the WTF Studios game template.

## Project Structure

- **Reusable Template Components**: Loading screen, intro video, settings, game controls, notifications, etc.
- **Game-Specific Canvas**: Custom PixiJS renderer and game logic in `src/lib/pixiRenderUtils.ts`
- **Game Store**: State management in `src/store/useLadyboyStore.ts`
- **Shared Libraries**: Uses `@wtfstudios/game-client` and `@wtfstudios/game-ui`

## Development

```bash
# Build the game
npx nx build web-game-ladyboy

# Run in development mode
npx nx dev web-game-ladyboy

# Run tests
npx nx test web-game-ladyboy

# Run e2e tests
npx nx e2e web-game-ladyboy-e2e
```

## TODO

### Canvas Implementation

- [ ] Implement ladyboy-specific game rendering in `src/lib/pixiRenderUtils.ts`
- [ ] Define game object types in `src/lib/pixiTypes.ts`
- [ ] Create game animations and effects

### Assets

- [ ] Add all required game assets (see ASSETS.md)
- [ ] Update asset paths in `src/lib/constants.ts`
- [ ] Optimize assets for web delivery

### Game Logic

- [ ] Customize multiplier tables in `src/lib/constants.ts`
- [ ] Define bonus animation ranges in `src/lib/gameLogic.ts`
- [ ] Implement bonus animations

### Testing

- [ ] Add comprehensive e2e tests
- [ ] Add unit tests for game logic
- [ ] Test on different devices and browsers

## Architecture

This game follows the same architecture as `web-game-royal-flush` but with completely new canvas and game logic:

1. **Template Components** (Reused)
   - Loading screen
   - Intro video
   - Settings sidebar
   - Game controls
   - Notifications
   - Winner display

2. **Game-Specific Components** (New)
   - `LadyboyCanvas` - Main game canvas
   - `LadyboyGameRenderer` - PixiJS renderer
   - `LadyboyRoundManager` - Round lifecycle management

3. **Shared Logic** (Adapted)
   - Asset loading
   - Audio management
   - Mobile detection
   - Page visibility handling

## Notes

- The canvas implementation is intentionally separated from `web-game-royal-flush`
- Game-specific logic should be implemented in the designated files
- Reusable components are shared across all games
- Follow the same patterns as `web-game-royal-flush` for consistency
