# Project Medieval Survival — Technical Architecture

## Tech Stack
- **Frontend Framework**: React 19 + Vite + TypeScript
- **Game Engine**: Phaser.js 3.x (loaded via CDN in browser)
- **Multiplayer**: Socket.io (simulated client-side in sandbox; real server = Node.js + Express)
- **Styling**: Tailwind CSS 4.x (UI shell / lobby)
- **Server Target**: Node.js + Express (server/server.js — future integration)

## Visual Rules
- **Art Style**: 2D Top-down Pixel Art — Minimalist
- **Tile Size**: 32x32 pixels
- **Base Building**: 2x2 tiles = 64x64px footprint
- **Territory Radius**: 5 tiles around base center
- **Color Palette**:
  - Grass tile: #4a7c59 (green)
  - Dirt tile:  #8B6914 (brown)
  - Water tile: #2c6fad (blue)
  - Grid line:  #000000 at alpha 0.15
  - Player colors: [0xe74c3c, 0x3498db, 0xf39c12, 0x2ecc71]

## Game Mechanics
- **Genre**: RTS + Tower Defense Hybrid
- **Max Players**: 4
- **Map**: Tile-based (32x32px tiles), procedurally generated
- **Camera**: Mouse drag (pan) + scroll wheel zoom
- **Game Flow**: Login Screen → Lobby → Base Selection → Game

## Scene Structure (Phaser)
- **BootScene**: Preload assets / graphics generation
- **MainScene**: Core gameplay — grid, camera, base placement, territory

## Strict Mode Code Rules
- All functions must be named with camelCase
- All Phaser scene methods follow: `create()`, `update()`, `shutdown()`
- Socket events: camelCase (e.g., `placeBase`, `basePlaced`, `playerJoined`)
- No inline magic numbers — use CONSTANTS object
- Graphics objects must be destroyed on scene shutdown
- Territory graphics stored in `territoryGraphics` Map keyed by playerId

## Server Events (Socket.io)
- `playerJoined`  → server sends current players state
- `placeBase`     → client sends { x, y } tile coords
- `basePlaced`    → server broadcasts { playerId, x, y, color }
- `playerLeft`    → server broadcasts playerId

## Folder Structure
```
/public          ← static assets (if any)
/server          ← Node.js server (future)
  server.js
/src
  App.tsx        ← React shell (lobby UI + Phaser mount)
  game/
    PhaserGame.tsx   ← Phaser canvas mount component
    scenes/
      BootScene.ts
      MainScene.ts
    constants.ts
    types.ts
```
