// ============================================================
// Project Medieval Survival — BootScene
// Preloads / generates all graphical assets via Phaser Graphics
// ============================================================

import Phaser from 'phaser';
import { CONSTANTS } from '../constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  // ── Preload ──────────────────────────────────────────────
  preload(): void {
    // No external assets — all drawn procedurally
    this.generateTileTextures();
  }

  // ── Generate tile textures via Graphics ──────────────────
  private generateTileTextures(): void {
    const ts = CONSTANTS.TILE_SIZE;

    // ── Grass tile (checkerboard pattern for depth) ────────
    const grassGfx = this.make.graphics({ x: 0, y: 0 });
    grassGfx.fillStyle(CONSTANTS.COLORS.GRASS_LIGHT, 1);
    grassGfx.fillRect(0, 0, ts, ts);
    grassGfx.fillStyle(CONSTANTS.COLORS.GRASS_DARK, 0.5);
    grassGfx.fillRect(0, 0, ts / 2, ts / 2);
    grassGfx.fillRect(ts / 2, ts / 2, ts / 2, ts / 2);
    grassGfx.generateTexture('tile_grass', ts, ts);
    grassGfx.destroy();

    // ── Dirt tile ─────────────────────────────────────────
    const dirtGfx = this.make.graphics({ x: 0, y: 0 });
    dirtGfx.fillStyle(CONSTANTS.COLORS.DIRT, 1);
    dirtGfx.fillRect(0, 0, ts, ts);
    dirtGfx.fillStyle(0x000000, 0.1);
    dirtGfx.fillRect(2, 2, ts - 4, ts - 4);
    dirtGfx.generateTexture('tile_dirt', ts, ts);
    dirtGfx.destroy();

    // ── Water tile ────────────────────────────────────────
    const waterGfx = this.make.graphics({ x: 0, y: 0 });
    waterGfx.fillStyle(CONSTANTS.COLORS.WATER, 1);
    waterGfx.fillRect(0, 0, ts, ts);
    waterGfx.fillStyle(0xffffff, 0.15);
    waterGfx.fillRect(4, 4, ts - 8, 4);
    waterGfx.fillRect(4, ts - 10, ts - 8, 4);
    waterGfx.generateTexture('tile_water', ts, ts);
    waterGfx.destroy();
  }

  // ── Create ───────────────────────────────────────────────
  create(): void {
    // Brief boot screen then launch MainScene
    const { width, height } = this.scale;

    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x1a0a00);
    bg.setOrigin(0.5);

    const title = this.add.text(width / 2, height / 2 - 20, 'MEDIEVAL SURVIVAL', {
      fontSize: '28px',
      color: '#c8a96e',
      fontFamily: 'serif',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const sub = this.add.text(width / 2, height / 2 + 20, 'Loading world...', {
      fontSize: '14px',
      color: '#8a7a5a',
      fontFamily: 'serif',
    }).setOrigin(0.5);

    // Animate loading dots
    let dots = 0;
    const timer = this.time.addEvent({
      delay: 300,
      repeat: 5,
      callback: () => {
        dots = (dots + 1) % 4;
        sub.setText('Loading world' + '.'.repeat(dots));
      },
    });

    // Transition to MainScene after 2 seconds, passing player config
    this.time.delayedCall(2000, () => {
      timer.destroy();
      title.destroy();
      sub.destroy();
      bg.destroy();
      // Read config stored by PhaserGame component
      const config = (window as unknown as Record<string, unknown>).__medievalConfig as object;
      this.scene.start('MainScene', config);
    });
  }
}
