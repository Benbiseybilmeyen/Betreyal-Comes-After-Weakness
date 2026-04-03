// ============================================================
// Project Medieval Survival — Game Constants
// cloude.md Strict Mode: No inline magic numbers
// ============================================================

export const CONSTANTS = {
  // Canvas dimensions
  GAME_WIDTH: 800,
  GAME_HEIGHT: 600,

  // Tile system
  TILE_SIZE: 32,
  MAP_COLS: 40,
  MAP_ROWS: 30,

  // Base building
  BASE_TILE_SIZE: 2,       // 2x2 tiles
  BASE_PX_SIZE: 64,        // 2 * 32

  // Territory
  TERRITORY_RADIUS: 5,     // tiles

  // Camera
  CAMERA_DRAG_BUTTON: 2,   // right mouse button
  ZOOM_MIN: 0.5,
  ZOOM_MAX: 2.0,
  ZOOM_STEP: 0.1,

  // Colors (hex numbers for Phaser Graphics)
  COLORS: {
    GRASS_LIGHT: 0x4a7c59,
    GRASS_DARK:  0x3d6b4a,
    DIRT:        0x8b6914,
    WATER:       0x2c6fad,
    GRID_LINE:   0x000000,
    BASE_DARK:   0x3e2b0e,
    GHOST_FILL:  0xffffff,
  },

  // Player colors (up to 4 players)
  PLAYER_COLORS: [
    0xe74c3c, // Red
    0x3498db, // Blue
    0xf39c12, // Orange
    0x2ecc71, // Green
  ],

  PLAYER_COLOR_NAMES: ['Red', 'Blue', 'Orange', 'Green'],

  // Tile types
  TILE_GRASS: 0,
  TILE_DIRT:  1,
  TILE_WATER: 2,

  // Alpha values
  ALPHA_GHOST: 0.45,
  ALPHA_TERRITORY: 0.18,
  ALPHA_GRID: 0.15,
};
