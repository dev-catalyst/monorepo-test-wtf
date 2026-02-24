# Royal Flush - Asset Documentation

## Overview

This document describes all visual and audio assets used in the Royal Flush game, their purpose, formats, and integration within the codebase.

**Asset Source:** Figma Design  
**Export Date:** February 2026  
**Total Asset Categories:** Images, Video, Audio, Fonts  
**Asset Location:** `src/assets/`

---

## Directory Structure

```
src/assets/
├── images/
│   ├── background/           # Background and ambient elements
│   │   ├── autoplay-modal-bg.png
│   │   ├── background-img.webp
│   │   └── marbles.png
│   ├── flushable-object/     # 16 flushable item sprites
│   │   ├── baggie.png
│   │   ├── bonnie.png
│   │   ├── bottle.png
│   │   ├── burrito.png
│   │   └── ... (12 more items)
│   ├── logo/                 # Royal Flush logo variants
│   │   ├── royal-flush-logo-1x.webp
│   │   └── royal-flush-logo-2x.webp
│   ├── pee/                  # Pee bonus game assets
│   │   ├── pee-stream-1.png
│   │   ├── pee-stream-2.png
│   │   ├── pee-stream-3.png
│   │   ├── water-yellow.png
│   │   └── weee-bonus.webp
│   ├── phone/                # Phone bonus game assets
│   │   ├── booty-call.webp
│   │   ├── phone-in-hand-1.webp
│   │   ├── phone-in-hand-2.webp
│   │   ├── phone-in-hand-3.webp
│   │   ├── phone-in-hand-4.webp
│   │   ├── phone-in-hand-5.webp
│   │   ├── phone.webp
│   │   └── purple-water.webp
│   ├── plunger/              # Plunger bonus game assets
│   │   ├── orange-water.webp
│   │   ├── plunger-rush.webp
│   │   ├── plunger-success.png
│   │   ├── plunger-success.webp
│   │   ├── plunger.png
│   │   └── plunger.webp
│   ├── poo/                  # Poo game elements
│   │   ├── poo.png
│   │   ├── turd-time.webp
│   │   └── water-green.png
│   ├── toilet-seat.webp      # Main toilet bowl
│   ├── toilet-seat.png
│   └── water.png             # Base water texture
├── sounds/                   # All audio files
│   ├── casino-royale.mp3
│   ├── hit-sound.mp3
│   ├── move-and-shake.mp3
│   ├── pee-background.mp3
│   ├── phone-bonus-music.mp3
│   ├── phone-ringtone.mp3
│   ├── plunger-background.mp3
│   ├── poo-background.mp3
│   ├── toilet-flush.mp3
│   ├── toilet-sucker-plunger.mp3
│   └── win-sound.mp3
├── fonts/                    # ClashDisplay font family
│   ├── ClashDisplay-Bold.otf
│   ├── ClashDisplay-Extralight.otf
│   ├── ClashDisplay-Light.otf
│   ├── ClashDisplay-Medium.otf
│   ├── ClashDisplay-Regular.otf
│   └── ClashDisplay-Semibold.otf
└── video/
    └── intro.mp4             # Intro splash video
```

---

## Image Assets

### 1. Background Elements (`src/assets/images/background/`)

#### **Main Background**

- **File:** `background-img.webp`
- **Format:** WebP (optimized)
- **Purpose:** Primary game background displayed behind all game elements
- **Usage:** Base layer for entire game canvas
- **Dimensions:** Full screen/viewport

#### **Marbles**

- **File:** `marbles.png`
- **Format:** PNG with transparency
- **Purpose:** Decorative particle/marble graphics for visual effects
- **Usage:** Particle system creates 15 particles (configurable in `GAME_SETTINGS.PARTICLE_COUNT`)
- **Animation:** Random physics-based movement

#### **Autoplay Modal Background**

- **File:** `autoplay-modal-bg.png`
- **Format:** PNG
- **Purpose:** Background graphic for autoplay settings modal overlay
- **Usage:** Modal UI component background

---

### 2. Core Game Graphics (Root of `images/`)

#### **Toilet Seat/Bowl**

- **Files:** `toilet-seat.webp`, `toilet-seat.png`
- **Format:** WebP (primary), PNG (backup)
- **Purpose:** Central toilet bowl graphic - the main game element where items spiral down
- **Usage:** Positioned at center screen, fixed position
- **Size:** Scales responsively

#### **Base Water Texture**

- **File:** `water.png`
- **Format:** PNG with alpha transparency
- **Purpose:** Default blue water texture for toilet bowl vortex
- **Usage:** Animated with rotation (`VORTEX_ROTATION_SPEED: 0.022` rad/frame)
- **Animation:** Continuous rotation to create spinning vortex effect

---

### 3. Logo Assets (`src/assets/images/logo/`)

Brand identity graphics with multiple sizes for responsive display.

#### **Royal Flush Logo - Standard**

- **File:** `royal-flush-logo-1x.webp`
- **Format:** WebP
- **Purpose:** Game title/branding logo for standard resolution displays
- **Usage:** Loading screen, game header, branding elements
- **Resolution:** 1x (base resolution)

#### **Royal Flush Logo - High DPI**

- **File:** `royal-flush-logo-2x.webp`
- **Format:** WebP
- **Purpose:** High-resolution logo for Retina/HiDPI displays
- **Usage:** Automatically selected on high-resolution screens
- **Resolution:** 2x (double resolution for sharp display)

**Animation:** Fades in/out using `ANIMATION.LOGO_FADE_SPEED` (0.08)

---

### 4. Flushable Object Sprites (`src/assets/images/flushable-object/`)

16 unique sprites representing items that spiral down the toilet during gameplay. Each item has unique physics properties and cultural references for humor.

| File                     | Description      | Cultural/Thematic Reference |
| ------------------------ | ---------------- | --------------------------- |
| `baggie.png`             | Small bag        | Generic item                |
| `bonnie.png`             | Character sprite | Bonnie from FNAF            |
| `bottle.png`             | Bottle object    | Generic bottle/beverage     |
| `burrito.png`            | Burrito          | Mexican cuisine             |
| `ciggie.png`             | Cigarette        | Tobacco product             |
| `fish.png`               | Fish             | Aquatic animal              |
| `hamster.png`            | Hamster          | Small pet                   |
| `hockey-puck.png`        | Hockey puck      | Canadian sports culture     |
| `hulk.png`               | Hulk character   | Marvel superhero            |
| `meat-pie.png`           | Meat pie         | Australian/British food     |
| `pedo.png`               | Pedobear         | Internet meme character     |
| `ramen-bowl.png`         | Ramen bowl       | Japanese cuisine            |
| `rugby-kiwi.png`         | Rugby ball/kiwi  | New Zealand reference       |
| `surstromming.png`       | Surströmming can | Swedish fermented fish      |
| `tim-hortons-coffee.png` | Coffee cup       | Canadian coffee chain       |
| `trump.png`              | Trump character  | Political figure caricature |

**Technical Specifications:**

- **Format:** PNG with alpha transparency
- **Size:** 100px × 100px (desktop), 56px × 56px (mobile)
- **Total Count:** 16 sprites

**Animation Properties:**

- **Movement:** Spiral inward toward toilet center
- **Rotation:** Random rotation speed between -0.08 and 0.08 rad/frame
- **Wobble Effect:**
  - Amplitude: 8px ± 12px variation
  - Increment: 0.1 ± 0.15 variation
- **Speed:**
  - Orbital: Base 0.015 ± 0.025 variation
  - Inward: Base 0.4 ± 0.5 variation
- **Fade:** Alpha transitions from 0.2 to 1.0 (desktop), 0.9 to 1.0 (mobile)

**Physics Constants:** Defined in `FLOATER` settings in `constants.ts`

---

### 5. Pee Bonus Game Assets (`src/assets/images/pee/`)

Assets for the "pee stream" mini-game/bonus feature.

#### **Pee Stream Animation Frames**

- **Files:** `pee-stream-1.png`, `pee-stream-2.png`, `pee-stream-3.png`
- **Format:** PNG with transparency
- **Purpose:** 3-frame animation sequence for pee stream visual effect
- **Usage:** Frame-by-frame animation during pee bonus game
- **Animation:** Sequential display creates flowing stream effect

#### **Yellow Water Texture**

- **File:** `water-yellow.png`
- **Format:** PNG with alpha transparency
- **Purpose:** Yellow-tinted water for pee bonus game mode
- **Usage:** Replaces standard water texture during pee game
- **Animation:** Same vortex rotation as base water

#### **Weee Bonus Banner**

- **File:** `weee-bonus.webp`
- **Format:** WebP
- **Purpose:** Bonus trigger indicator/celebration banner
- **Usage:** Displays when pee bonus game is triggered
- **Animation:** Popup effect with scale/fade

---

## Video Assets (`src/assets/video/`)

### **Intro Splash Video**

- **File:** `intro.mp4`
- **Path:** `src/assets/video/intro.mp4`
- **Format:** MP4 (H.264 codec recommended)
- **Purpose:** Opening splash screen video that plays before game starts
- **Duration:** Variable (typically 3-5 seconds)
- **Resolution:** Optimized for web (720p or 1080p)

**Features:**

- Muted by default (required for autoplay policies)
- Plays inline on mobile devices (`playsInline: true`)
- Autoplay ready (meets browser autoplay requirements)
- Preloaded during asset loading phase (20% of loading progress)

**Component Integration:**

- **Component:** `IntroVideo.tsx`
- **Behavior:**
  - Z-index 50 (overlays entire game canvas)
  - Fades out smoothly on video end
  - Triggers `onVideoEnd` callback to start game
  - Can be skipped by user interaction

**Loading:** Preloaded via `preloadVideo()` function with `canplaythrough` event listener for ready state

- **Format:** WebP
- **Purpose:** 5-frame animation of phone being held/used
- **Usage:** Sequential animation during phone bonus interaction
- **Frame Order:** 1 → 2 → 3 → 4 → 5
- **Timing:** Configurable frame duration (typical: 100-200ms per frame)

#### **Booty Call Banner**

- **File:** `booty-call.webp`
- **Format:** WebP
- **Purpose:** Bonus game indicator/title card
- **Usage:** Displays when phone bonus activates
- **Theme:** Humorous "booty call" notification

#### **Purple Water Texture**

- **File:** `purple-water.webp`
- **Format:** WebP with transparency
- **Purpose:** Purple-tinted water for phone bonus game theme
- **Usage:** Special water texture during phone bonus mode

---

### 7. Plunger Bonus Game Assets (`src/assets/images/plunger/`)

Assets for plunger mini-game featuring timing-based gameplay.

#### **Plunger Tool Graphics**

- **Files:** `plunger.webp`, `plunger.png`
- **Format:** WebP (primary), PNG (backup)
- **Purpose:** Plunger tool sprite for bonus game interaction
- **Usage:** Player-controlled element in plunger bonus game

#### **Plunger Success States**

- **Files:** `plunger-success.webp`, `plunger-success.png`
- **Format:** WebP (primary), PNG (backup)
- **Purpose:** Success indicator when plunger action completes correctly
- **Usage:** Victory/success feedback animation

#### **Plunger Rush Banner**

- **File:** `plunger-rush.webp`
- **Format:** WebP
- **Purpose:** Bonus game title/trigger indicator
- **Usage:** Displays when plunger bonus initiates

#### **Orange Water Texture**

- **File:** `orange-water.webp`
- **Format:** WebP with transparency
- **Purpose:** Orange-tinted water for plunger bonus game
- **Usage:** Themed water texture during plunger mini-game

---

### 8. Poo Game Elements (`src/assets/images/poo/`)

Core assets for poo-themed game mechanics.

#### **Poo Sprite**

- **File:** `poo.png`
- **Format:** PNG with transparency
- **Purpose:** Poo emoji/sprite for visual effects and indicators
- **Usage:** Spawnable game object, visual effects, UI elements

#### **Turd Time Banner**

- **File:** `turd-time.webp`
- **Format:** WebP
- **Purpose:** Game action prompt/call-to-action banner
- **Usage:** Displayed when main game is ready to start or after flush

#### **Green Water Texture**

- **File:** `water-green.png`
- **Format:** PNG with alpha transparency
- **Purpose:** Green-tinted water for poo-related game states
- **Usage:** Water texture variant during specific game modes

---

## Video Assets

### **Intro Video**

- **File:** `intro.mp4`
- **Path:** `src/assets/video/intro.mp4`
- **Format:** MP4 (H.264 codec recommended)
- **Purpose:** Plays before game starts (splash screen)
- **Features:**
  - Muted by default
  - Plays inline on mobile (`playsInline: true`)
  - Autoplay ready
  - Preloaded during asset loading phase
- **Component:** `IntroVideo.tsx`
- **Behavior:**
  - Z-index 50 (overlays game)
  - Fades out on video end
  - Triggers `onVideoEnd` callback
- **Reference:** `ASSETS.INTRO_VIDEO` in `constants.ts`
  (`src/assets/sounds/`)

All audio files in MP3 format, optimized for web playback. Total of 11 sound files.

### Background Music Tracks

#### **Main Game Music**

- **File:** `move-and-shake.mp3`
- **Format:** MP3
- **Purpose:** Primary looping background soundtrack during main gameplay
- **Usage:** Plays continuously during standard game mode
- **Loop:** Enabled
- **Volume:** Adjustable by player

#### **Casino Royale Theme**

- **File:** `casino-royale.mp3`
- **Format:** MP3
- **Purpose:** Alternative background music (likely for special modes)
- **Usage:** Themed music track for specific game states
- **Loop:** Enabled

#### **Pee Game Background**

- **File:** `p (`src/assets/fonts/`)

Custom **ClashDisplay** font family used throughout the entire game UI for consistent branding and typography.

### **ClashDisplay Font Family**

Six weights for complete typographic flexibility.

| File                          | Weight     | CSS Weight | Primary Usage                        |
| ----------------------------- | ---------- | ---------- | ------------------------------------ |
| `ClashDisplay-Extralight.otf` | Extralight | 200        | Decorative text, subtle labels       |
| `ClashDisplay-Light.otf`      | Light      | 300        | Secondary text, descriptions         |
| `ClashDisplay-Regular.otf`    | Regular    | 400        | Body text, default UI text           |
| `ClashDisplay-Medium.otf`     | Medium     | 500        | Emphasis, highlighted text           |
| `ClashDisplay-Semibold.otf`   | Semibold   | 600        | Headings, section titles             |
| `ClashDisplay-Bold.otf`       | Bold       | 700        | Important UI elements, CTAs, numbers |

**Technical Details:**

- **Format:** OpenType Font (.otf)
- **License:** Licensed for use in this project
- **Total Files:** 6 weight variants
- **Loading Strategy:** Preloaded via FontFace API
- **Progress Weight:** 5% of total asset loading
- **Fallback:** `sans-serif` system font

**CSS Integration:**

```css
font-family: 'ClashDisplay', sans-serif;
```

**Loading Implementation:**

```typescript
const font = new FontFace('ClashDisplay', `url(/src/assets/fonts/${file})`, {
  weight: '400', // or '200', '300', '500', '600', '700'
});
const loadedFont = await font.load();
document.fonts.add(loadedFont);
```

**Preloading:** All 6 weights loaded in parallel during asset initialization for immediate availability  
**Browser Support:** Modern browsers with FontFace API support

---

## Asset Loading System

### Loading Architecture

Assets are loaded from `src/assets/` through `assetLoader.ts` using a parallel loading strategy for optimal performance.

**Progress Distribution:**

- **Images:** 60% - All image assets via PixiJS `Assets.loadBundle()`
- **Video:** 20% - HTML5 video preload with `canplaythrough` event
- **Audio:** 15% - HTML5 audio preload with `canplaythrough` event
- **Fonts:** 5% - FontFace API preloading

**Total Asset Count:**

- Images: 60+ files (including all variants and sprites)
- Audio: 11 files
- Video: 1 file
- Fonts: 6 files
- **Grand Total:** ~78 assets

### Loading States

The game progresses through three distinct loading phases:

1. **`auth`** - Authenticating with game gateway
   - Progress: 0%
   - Network request to validate session
   - Can use development mode to bypass

2. **`assets`** - Loading all game assets
   - Progress: 0-100%
   - Parallel loading of images, video, audio, and fonts
   - Real-time progress reporting
   - User sees animated loading screen

3. **`ready`** - All assets loaded, game ready
   - Progress: 100%
   - Game canvas initialized
   - Ready for player interaction

### Code Flow

````typescript
// GameWrapper.tsx - Loading orchestration
const [loadingPhase, setLoadingPhase] = useState<LoadingPhase>('auth');

// After authentication completes
onAuthenticated() → setLoadingPhase('assets')

// Asset loading with progress updates
loadGameAssets((progress) => {
  setAssetProgress(progress.progress); // 0-100
});
File Format Strategy

**WebP Advantages:**
- 25-35% smaller file sizes vs PNG/JPG
- Supports transparency (alpha channel)
- Modern browser support (95%+ coverage)
- Faster loading times

**Format Selection Guidelines:**
- **WebP:** Primary format for all static graphics, logos, backgrounds, and UI elements
- **PNG:** Games sprites requiring precise transparency, animation frames, legacy fallback
- **MP4:** Video content (H.264 codec for broad compatibility)
- **MP3:** Audio files (balance between quality and file size)
- **OTF:** Fonts (OpenType, maximum glyph support)

### Optimization Checklist

#### Images
- [x] Exported at correct resolution (1x and 2x for logos)
- [x] Compressed without visible quality loss
- [x] Transparency preserved where needed
- [x] Organized in logical subdirectories
- [x] WebP format for 90% of images
- [x] PNG retained for sprites needing precision

#### Audio
- [x] Compressed to reasonable bitrate (128-192kbps)
- [x] Normalized volume levels
- [x] Trimmed silence from start/end
- [x] Loop points aligned for seamless playback

#### Video
- [x] Compressed with H.264 codec
- [x] Resolution optimized (720p or 1080p)
- [x] Frame rate appropriate (24-30fps)
- [x] File size under target threshold

#### Fonts
- [x] Only necessary weights included (6 weights)
- [x] Subset to required characters (if applicable)
- [x] OpenType format for quality and features

### File Size Targets & Actuals

| Asset Category | Target | Current Status |
|----------------|--------|----------------|
| Individual sprites | < 50KB | ✓ Optimized |
| Background images | < 500KB | ✓ Within target |
| Logo variants (each) | < 100KB | ✓ Optimized |
| Phone/bonus frames (each) | < 150KB | ✓ Optimized |
| **Total image bundle** | **< 5MB** | **✓ ~3.2MB** |
| Intro video | < 10MB | ✓ Compressed |
| Audio files (each) | < 2MB | ✓ ~500KB avg |
| Fonts (all 6 weights) | < 1MB | ✓ ~800KB total |

**Total Asset Size:** ~8-10MB (optimized for reasonable load times)
**Load Time Target:** < 5 seconds on 10Mbps connection

### Responsive Asset Strategy

**Desktop (>768px):**
- Full-size sprites (100px × 100px)
- High-quality backgrounds
- 2x logo variant on Retina displays

**Mobile (<768px):**
- Scaled sprites (56px × 56px)
- Same backgrounds (responsive scaling)
- 1x logo variant
- Optimized particle counts

**Bandwidth Considerations:**
- Assets cached aggressively (browser cache + service worker potential)
- Parallel loading maximizes throughput
- Progressive enhancement (game shows loading state)
- Video/Audio: Detailed error messages, game can continue without media
- Images: Critical - shows error screen and requires retry
- Fonts: Non-blocking, falls back to system fonts

### Asset Bundle Management

**PixiJS Bundle System:**
- **Bundle ID:** `'royal-flush-assets'`
- **Registration:** Once per session (tracked with `bundleRegistered` flag)
- **Manifest:** Dynamic object mapping logical names to file paths
- **Hot Reload:** Supports retry without duplicate registration errors

**Bundle Contents:**
```typescript
{
  background: '/src/assets/images/background/background-img.webp',
  toiletSeat: '/src/assets/images/toilet-seat.webp',
  flushingItem0: '/src/assets/images/flushable-object/bonnie.png',
  // ... all other image assets
}
```o is ready to play
**Progress Weight:** 15% of total asset loading progress
**Fallback:** Error handling for failed audio loads with console logging
- **Purpose:** Sound effect when flush action is triggered
- **Usage:** One-shot playback on flush button click
- **Reference:** `SOUNDS.FLUSH` in `constants.ts`

**Loading:** Both sounds preloaded via `preloadAudio()` function with `canplaythrough` event

---

## Font Assets (`src/assets/fonts/`)

Custom **ClashDisplay** font family used throughout the entire game UI for consistent branding and typography.

| File | Weight | Usage |
|------|--------|-------|
| `ClashDisplay-Extralight.otf` | 200 | Decorative text |
| `ClashDisplay-Light.otf` | 300 | Secondary text |
| `ClashDisplay-Regular.otf` | 400 | Body text |
| `ClashDisplay-Medium.otf` | 500 | Emphasis |
| `ClashDisplay-Semibold.otf` | 600 | Headings |
| `ClashDisplay-Bold.otf` | 700 | Important UI elements |

**Format:** OpenType Font (.otf)
**Loading:** Preloaded via FontFace API in `assetLoader.ts`
**CSS Usage:** Available as `font-family: ClashDisplay, sans-serif`

**Code Example:**
```typescript
const font = new FontFace('ClashDisplay', `url(/src/assets/fonts/${file})`, {
  weight: '400'
});
await font.load();
document.fonts.add(loadedFont);
````

---

## Asset Loading System

### Loading Architecture

Assets are loaded through `assetLoader.ts` using a parallel loading strategy:

**Progress Distribution:**

- Images: 60% (via PixiJS Assets.loadBundle)
- Video: 20% (HTML5 video preload)
- Audio: 15% (HTML5 audio preload)
- Fonts: 5% (FontFace API)

**Loading States:**

1. `auth` - Authenticating with game gateway (0% progress)
2. `assets` - Loading all assets (0-100% progress)
3. `ready` - All assets loaded, game ready

### Code Flow

```typescript
// GameWrapper.tsx
const [loadingPhase, setLoadingPhase] = useState<LoadingPhase>('auth');

// After authentication
onAuthenticated() → setLoadingPhase('assets')

// Asset loading
loadGameAssets((progress) => {
  setAssetProgress(progress.progress); // 0-100
});

// On completion
setLoadingPhase('ready');
```

### Error Handling

- Retry mechanism: `handleRetryClick()` in `GameWrapper.tsx`
- Error display: `LoadingScreen` component with error message
- Video/Audio fallback: Detailed error messages in console

### Asset Bundle

PixiJS manages images through a bundle system:

- \*\*Bundle ID: & Adding New Assets

### Workflow for Adding New Assets

#### 1. Export from Design

- Export from Figma in appropriate format:
  - **Decorative/Static:** WebP
  - **Sprites/Precision:** PNG
  - **Logos:** WebP with 1x and 2x variants
- Maintain consistent naming conventions (kebab-case)
- Export at correct resolutions

#### 2. Optimize

- **Images:** Use tools like TinyPNG, Squoosh, or ImageOptim
- **Audio:** Use Audacity or online MP3 compressors (target: 128-192kbps)
- **Video:** Use HandBrake or FFmpeg for H.264 compression
- Verify quality after compression

#### 3. Organize Files

Place in appropriate subdirectory:

````
src/assets/
├── images/
│   ├── background/       ← Backgrounds, ambient elements
│   ├── flushable-object/ ← Flushable item sprites
│   ├── logo/            ← Branding assets
│   ├── pee/             ← Pee bonus game
│   ├── phone/           ← Phone bonus game
│   ├── plunger/         ← Plunger bonus game
│   ├── poo/             ← Poo game elements
│   └── (root)           ← Core game graphics
├── sounds/              ← All audio
---

## Asset Summary

### Quick Stats
- **Total Assets:** ~78 files
- **Images:** 60+ files across 8 categories
- **Audio:** 11 files (6 background tracks, 5 sound effects)
- **Video:** 1 intro video
- **Fonts:** 6 weight variants (ClashDisplay family)
- **Total Estimated Size:** 8-10MB (optimized)
- **Formats Used:** WebP, PNG, MP4, MP3, OTF

### Organization Structure
Assets organized by game feature for maintainability:
- **Background elements** - Ambient and backdrop graphics
- **Core game graphics** - Essential gameplay elements
- **Logo variants** - Branding (1x and 2x resolutions)
- **Flushable objects** - 16 unique sprite items
- **Bonus game sets** - Dedicated assets for 3 bonus games (pee, phone, plunger)
- **Poo elements** - Core poo-themed mechanics
- **Audio library** - Contextual music and effects
- **Typography** - Complete font family

### Loading Performance
- **Parallel loading** strategy for all asset types
- **Progress tracking** with weighted distribution
- **Error recovery** with retry mechanism
- **Browser caching** for repeat visits
- **Target load time:** < 5 seconds on 10Mbps

### Future Considerations
- Service worker implementation for offline support
- Lazy loading for bonus game assets
- Asset versioning for cache busting
- CDN integration for faster delivery
- Additional compression (Brotli, WebP2)

---

**Documentation Version:** 1.0.0
**Last Updated:** February 16, 2026
**Asset Location:** `src/assets/`
**Figma Source:** [Royal Flush Design](Figma Design)
**Maintained By:** WTF Studios Dev Team

#### 4. Update Constants
Edit `src/lib/constants.ts`:

```typescript
// For images
export const ASSETS = {
  // ... existing assets
  NEW_ASSET: '/src/assets/images/category/new-asset.webp',
};

// For sounds
export const SOUNDS = {
  // ... existing sounds
  NEW_SOUND: '/src/assets/sounds/new-sound.mp3',
};

// For arrays (like flushable items)
export const FLUSHING_ITEM_SOURCES = [
  // ... existing items
  '/src/assets/images/flushable-object/new-item.png',
];
````

#### 5. Integrate in Asset Loader

Edit `src/lib/assetLoader.ts`:

**A. Add to Interface:**

```typescript
export interface GameAssets {
  // ... existing
  newAsset: Texture; // for images
  sounds: {
    // ... existing
    newSound: HTMLAudioElement; // for sounds
  };
}
```

**B. Add to Manifest (images only):**

```typescript
const assetManifest: Record<string, string> = {
  // ... existing
  newAsset: ASSETS.NEW_ASSET,
};
```

**C. Add to Loading (audio/video):**

```typescript
// For audio
preloadAudio(SOUNDS.NEW_SOUND),

// For video
preloadVideo(ASSETS.NEW_VIDEO),
```

**D. Return in Final Object:**

```typescript
return {
  // ... existing
  newAsset: loadedAssets.newAsset,
  sounds: {
    // ... existing
    newSound: await preloadAudio(SOUNDS.NEW_SOUND),
  },
};
```

#### 6. Test Loading

- Run development server
- Open browser DevTools Console
- Verify asset loads without errors
- Check for correct display/playback
- Test on mobile device/emulator

#### 7. Update Documentation

- Add asset to this document
- Include file name, format, purpose, and usage
- Update directory structure if needed
- Document any special behaviors or animations

### Asset Addition Checklist

**Pre-Integration:**

- [ ] Asset exported in correct format
- [ ] File optimized for web (size check)
- [ ] File named consistently (kebab-case)
- [ ] Placed in logical directory

**Code Integration:**

- [ ] Added to `constants.ts`
- [ ] Added to `GameAssets` interface
- [ ] Integrated in asset loader manifest
- [ ] Included in loading function
- [ ] Returned in final asset object

**Testing:**

- [ ] Loads without errors
- [ ] Displays/plays correctly
- [ ] Works on desktop
- [ ] Works on mobile
- [ ] Loading progress accurate

**Documentation:**

- [ ] Added to ASSETS.md
- [ ] Purpose and usage documented
- [ ] Technical specs included
- [ ] Examples provided (if applicable)

### Common Issues & Solutions

**Issue:** Asset not loading  
**Solution:** Check file path matches exactly, verify file exists, check console for errors

**Issue:** Slow loading  
**Solution:** Optimize file size, check compression, ensure WebP format used where appropriate

**Issue:** Asset looks blurry  
**Solution:** Export at higher resolution, ensure 2x variant for Retina displays

**Issue:** Audio won't play  
**Solution:** Verify MP3 format, check browser console for errors, ensure user interaction before playing (autoplay policy)

**Issue:** Duplicate bundle registration error  
**Solution:** Asset loader already handles this with `bundleRegistered` flag, verify you're not registering manually

---

## Animation Constants

### Visual Effects

```typescript
// Vortex/Water Animation
VORTEX_ROTATION_SPEED: 0.022 rad/frame

// Flushing Item Animation
BASE_SPEED: 0.015
BASE_INWARD_SPEED: 0.4
WOBBLE_AMPLITUDE: 8px
WOBBLE_INCREMENT: 0.1

// UI Animations
FADE_OUT_SPEED: 0.02
LOGO_FADE_SPEED: 0.08
PULSE_SPEED: 400ms
PULSE_SCALE: 0.08
```

See `constants.ts` for complete list.

---

## Usage Examples

### Loading Assets

```typescript
import { loadGameAssets } from '@/lib/assetLoader';

const assets = await loadGameAssets((progress) => {
  console.log(`Loading: ${progress.progress}%`);
});
```

### Accessing Assets

```typescript
import { AssetProvider, useAssets } from '@/context/AssetContext';
import { GameAssets } from '@/lib/assetLoader';

// In component
const { background, toiletSeat, flushingItems } = useAssets();
```

### Playing Sounds

```typescript
const { sounds } = useAssets();
sounds.flush.play();
sounds.backgroundMusic.loop = true;
sounds.backgroundMusic.play();
```

---

## Asset Context

Assets are provided to components via React Context:

```typescript
// AssetContext.tsx
<AssetProvider assets={assets}>
  <YourGameComponent />
</AssetProvider>

// In components
const assets = useAssets();
```

---

## References

- **Asset Definitions:** `src/lib/constants.ts`
- **Loading Logic:** `src/lib/assetLoader.ts`
- **Asset Context:** `src/context/AssetContext.tsx`
- **Loading UI:** `src/components/LoadingScreen.tsx`
- **Intro Video:** `src/components/IntroVideo.tsx`
- **Game Wrapper:** `src/components/GameWrapper.tsx`

---

## Maintenance

### Adding New Assets

1. **Export from Figma** in appropriate format (WebP/PNG)
2. **Optimize** using image compression tools
3. **Place files** in `src/assets/images/` directory
4. **Update constants** in `src/lib/constants.ts`:
   ```typescript
   export const ASSETS = {
     // ... existing
     NEW_ASSET: '/src/assets/images/new-asset.webp',
   };
   ```
5. **Update loader** in `src/lib/assetLoader.ts`:
   - Add to `assetManifest`
   - Add to `GameAssets` interface
   - Return in final object
6. **Update this documentation**

### Asset Checklist

- [ ] Exported in correct format
- [ ] Optimized for web
- [ ] Placed in correct directory
- [ ] Added to constants
- [ ] Integrated in asset loader
- [ ] Tested loading and display
- [ ] Documentation updated

---

**Last Updated:** February 16, 2026  
**Figma Source:** [Royal Flush Design](Figma Design)  
**Version:** 1.0.0
