// ============================================================
// Project Medieval Survival — MainScene
// Core gameplay: grid, camera, base placement, territory
// ============================================================

import Phaser from 'phaser';
import { CONSTANTS } from '../constants';
import { socketSim } from '../SocketSimulator';
import { GameConfig, BasePlacedPayload } from '../types';

const { TILE_SIZE, MAP_COLS, MAP_ROWS, PLAYER_COLORS, TERRITORY_RADIUS } = CONSTANTS;

export class MainScene extends Phaser.Scene {
  // ── Scene data passed from React ──────────────────────────
  private gameConfig!: GameConfig;

  // ── Map ───────────────────────────────────────────────────
  private tileMap: number[][] = [];          // 2D array of tile types
  private tileLayer!: Phaser.GameObjects.Group;
  private gridGraphics!: Phaser.GameObjects.Graphics;

  // ── Camera drag ───────────────────────────────────────────
  private isDragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private camStartScrollX: number = 0;
  private camStartScrollY: number = 0;

  // ── Base placement (ghost preview) ────────────────────────
  private ghostGraphics!: Phaser.GameObjects.Graphics;
  private ghostLabel!: Phaser.GameObjects.Text;
  private isBasePlaced: boolean = false;

  // ── Territory & base graphics (keyed by playerId) ─────────
  private territoryGraphics: Map<string, Phaser.GameObjects.Graphics> = new Map();
  private baseGraphics: Map<string, Phaser.GameObjects.Graphics> = new Map();
  private baseLabels: Map<string, Phaser.GameObjects.Text> = new Map();

  // ── Notification text ─────────────────────────────────────
  private notifText!: Phaser.GameObjects.Text;
  private notifTimer?: Phaser.Time.TimerEvent;

  // ── UI overlay (fixed to camera) ──────────────────────────
  private uiCamera!: Phaser.Cameras.Scene2D.Camera;
  private uiContainer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'MainScene' });
  }

  // ── Init — receive config from React ─────────────────────
  init(data: GameConfig): void {
    this.gameConfig = data;
  }

  // ── Create ───────────────────────────────────────────────
  create(): void {
    this.generateTileMap();
    this.renderTileMap();
    this.drawGrid();
    this.setupGhostPreview();
    this.setupCamera();
    this.setupInputHandlers();
    this.setupSocketListeners();
    this.createUIOverlay();

    // Connect to socket simulator
    const { playerId, playerName, colorIndex } = this.gameConfig;
    socketSim.connect(playerId, playerName, colorIndex);

    this.showNotification(`Welcome, ${playerName}! Click to place your base.`, 4000);
  }

  // ── Update (game loop) ───────────────────────────────────
  update(): void {
    if (!this.isBasePlaced) {
      this.updateGhostPreview();
    }
  }

  // ════════════════════════════════════════════════════════
  // MAP GENERATION
  // ════════════════════════════════════════════════════════

  private generateTileMap(): void {
    // Seeded procedural map using simple noise pattern
    this.tileMap = [];
    for (let row = 0; row < MAP_ROWS; row++) {
      this.tileMap[row] = [];
      for (let col = 0; col < MAP_COLS; col++) {
        const tile = this.decideTileType(col, row);
        this.tileMap[row][col] = tile;
      }
    }
  }

  private decideTileType(col: number, row: number): number {
    // Simple procedural pattern (no external noise lib needed)
    const v = Math.sin(col * 0.4) * Math.cos(row * 0.4) +
              Math.sin(col * 0.15 + row * 0.2) * 0.5;

    if (v > 0.8)  return CONSTANTS.TILE_WATER;
    if (v > 0.3)  return CONSTANTS.TILE_DIRT;
    return CONSTANTS.TILE_GRASS;
  }

  // ════════════════════════════════════════════════════════
  // MAP RENDERING
  // ════════════════════════════════════════════════════════

  private renderTileMap(): void {
    this.tileLayer = this.add.group();

    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;
        const tileType = this.tileMap[row][col];

        let textureKey = 'tile_grass';
        if (tileType === CONSTANTS.TILE_DIRT)  textureKey = 'tile_dirt';
        if (tileType === CONSTANTS.TILE_WATER) textureKey = 'tile_water';

        const sprite = this.add.image(x, y, textureKey).setOrigin(0, 0);
        this.tileLayer.add(sprite);
      }
    }
  }

  private drawGrid(): void {
    this.gridGraphics = this.add.graphics();
    this.gridGraphics.lineStyle(1, CONSTANTS.COLORS.GRID_LINE, CONSTANTS.ALPHA_GRID);

    const mapWidth  = MAP_COLS * TILE_SIZE;
    const mapHeight = MAP_ROWS * TILE_SIZE;

    // Vertical lines
    for (let col = 0; col <= MAP_COLS; col++) {
      const x = col * TILE_SIZE;
      this.gridGraphics.moveTo(x, 0);
      this.gridGraphics.lineTo(x, mapHeight);
    }

    // Horizontal lines
    for (let row = 0; row <= MAP_ROWS; row++) {
      const y = row * TILE_SIZE;
      this.gridGraphics.moveTo(0, y);
      this.gridGraphics.lineTo(mapWidth, y);
    }

    this.gridGraphics.strokePath();
  }

  // ════════════════════════════════════════════════════════
  // GHOST PREVIEW (Base placement cursor)
  // ════════════════════════════════════════════════════════

  private setupGhostPreview(): void {
    this.ghostGraphics = this.add.graphics();
    this.ghostGraphics.setDepth(10);

    this.ghostLabel = this.add.text(0, 0, 'Place Base', {
      fontSize: '9px',
      color: '#ffffff',
      fontFamily: 'monospace',
      backgroundColor: '#00000066',
      padding: { x: 2, y: 1 },
    });
    this.ghostLabel.setDepth(11);
    this.ghostLabel.setOrigin(0.5, 1);
  }

  private updateGhostPreview(): void {
    const pointer = this.input.activePointer;
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    // Snap to tile grid
    const tileX = Math.floor(worldPoint.x / TILE_SIZE);
    const tileY = Math.floor(worldPoint.y / TILE_SIZE);

    // Clamp within map bounds (base is 2x2 tiles)
    const clampedTileX = Phaser.Math.Clamp(tileX, 0, MAP_COLS - 2);
    const clampedTileY = Phaser.Math.Clamp(tileY, 0, MAP_ROWS - 2);

    const px = clampedTileX * TILE_SIZE;
    const py = clampedTileY * TILE_SIZE;
    const size = CONSTANTS.BASE_PX_SIZE;

    const colorIdx = this.gameConfig.colorIndex;
    const color = PLAYER_COLORS[colorIdx];

    this.ghostGraphics.clear();

    // Check if placement is valid
    const valid = this.isValidPlacement(clampedTileX, clampedTileY);

    // Ghost fill
    this.ghostGraphics.fillStyle(color, valid ? CONSTANTS.ALPHA_GHOST : 0.3);
    this.ghostGraphics.fillRect(px, py, size, size);

    // Ghost border
    this.ghostGraphics.lineStyle(2, valid ? color : 0xff0000, 0.9);
    this.ghostGraphics.strokeRect(px, py, size, size);

    // Diagonal cross if invalid
    if (!valid) {
      this.ghostGraphics.lineStyle(2, 0xff0000, 0.7);
      this.ghostGraphics.moveTo(px, py);
      this.ghostGraphics.lineTo(px + size, py + size);
      this.ghostGraphics.moveTo(px + size, py);
      this.ghostGraphics.lineTo(px, py + size);
      this.ghostGraphics.strokePath();
    }

    // Label
    this.ghostLabel.setPosition(px + size / 2, py - 4);
    this.ghostLabel.setText(valid ? '⚔ Place Base' : '✗ Invalid');
    this.ghostLabel.setColor(valid ? '#ffffff' : '#ff4444');
  }

  private isValidPlacement(tileX: number, tileY: number): boolean {
    // Cannot place on water tiles
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const row = tileY + dy;
        const col = tileX + dx;
        if (row >= MAP_ROWS || col >= MAP_COLS) return false;
        if (this.tileMap[row]?.[col] === CONSTANTS.TILE_WATER) return false;
      }
    }

    // Check distance from existing bases
    const MIN_DIST = TERRITORY_RADIUS * 2;
    for (const gfx of this.baseGraphics.keys()) {
      const label = this.baseLabels.get(gfx);
      if (label) {
        const bx = Math.floor((label.x) / TILE_SIZE);
        const by = Math.floor((label.y) / TILE_SIZE);
        if (
          Math.abs(bx - tileX) < MIN_DIST &&
          Math.abs(by - tileY) < MIN_DIST
        ) return false;
      }
    }

    return true;
  }

  // ════════════════════════════════════════════════════════
  // CAMERA SYSTEM
  // ════════════════════════════════════════════════════════

  private setupCamera(): void {
    const mapWidth  = MAP_COLS * TILE_SIZE;
    const mapHeight = MAP_ROWS * TILE_SIZE;

    this.cameras.main.setBounds(0, 0, mapWidth, mapHeight);
    this.cameras.main.setZoom(1.2);
    this.cameras.main.centerOn(mapWidth / 2, mapHeight / 2);

    // UI camera (fixed, no scroll)
    this.uiCamera = this.cameras.add(0, 0, CONSTANTS.GAME_WIDTH, CONSTANTS.GAME_HEIGHT);
    this.uiCamera.setScroll(0, 0);
  }

  // ════════════════════════════════════════════════════════
  // INPUT HANDLERS
  // ════════════════════════════════════════════════════════

  private setupInputHandlers(): void {
    const cam = this.cameras.main;

    // ── Left-click: place base ───────────────────────────
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button === 0 && !this.isBasePlaced) {
        const worldPoint = cam.getWorldPoint(pointer.x, pointer.y);
        const tileX = Phaser.Math.Clamp(
          Math.floor(worldPoint.x / TILE_SIZE), 0, MAP_COLS - 2
        );
        const tileY = Phaser.Math.Clamp(
          Math.floor(worldPoint.y / TILE_SIZE), 0, MAP_ROWS - 2
        );

        if (this.isValidPlacement(tileX, tileY)) {
          socketSim.send('placeBase', {
            playerId: this.gameConfig.playerId,
            tileX,
            tileY,
            colorIndex: this.gameConfig.colorIndex,
            name: this.gameConfig.playerName,
          });
        } else {
          this.showNotification('❌ Cannot place here! Try another spot.', 2000);
        }
      }

      // ── Middle/Right-click: start drag ────────────────
      if (pointer.button === 1 || pointer.button === 2) {
        this.isDragging = true;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        this.camStartScrollX = cam.scrollX;
        this.camStartScrollY = cam.scrollY;
      }
    });

    // ── Left click drag (pan with left button too) ───────
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && pointer.button !== 0) {
        if (!this.isDragging) {
          this.isDragging = true;
          this.dragStartX = pointer.x;
          this.dragStartY = pointer.y;
          this.camStartScrollX = cam.scrollX;
          this.camStartScrollY = cam.scrollY;
        }
        const dx = (this.dragStartX - pointer.x) / cam.zoom;
        const dy = (this.dragStartY - pointer.y) / cam.zoom;
        cam.setScroll(this.camStartScrollX + dx, this.camStartScrollY + dy);
      }
    });

    this.input.on('pointerup', () => {
      this.isDragging = false;
    });

    // ── Scroll wheel zoom ────────────────────────────────
    this.input.on(
      'wheel',
      (_ptr: Phaser.Input.Pointer, _dx: number, _dy: number, deltaY: number) => {
        const zoom = Phaser.Math.Clamp(
          cam.zoom - deltaY * 0.001,
          CONSTANTS.ZOOM_MIN,
          CONSTANTS.ZOOM_MAX
        );
        cam.setZoom(zoom);
      }
    );
  }

  // ════════════════════════════════════════════════════════
  // SOCKET LISTENERS
  // ════════════════════════════════════════════════════════

  private setupSocketListeners(): void {
    // Base placed (own or other player)
    socketSim.on('basePlaced', (data: unknown) => {
      const payload = data as BasePlacedPayload;
      this.onBasePlaced(payload);
    });

    // Placement denied
    socketSim.on('basePlacementDenied', (data: unknown) => {
      const d = data as { reason: string };
      this.showNotification(`❌ ${d.reason}`, 2500);
    });
  }

  // ── Handle basePlaced event ───────────────────────────────
  private onBasePlaced(payload: BasePlacedPayload): void {
    const { playerId, tileX, tileY, colorIndex, name } = payload;
    const isOwnBase = playerId === this.gameConfig.playerId;

    this.drawBase(playerId, tileX, tileY, colorIndex, name);
    this.drawTerritory(playerId, tileX, tileY, colorIndex);

    if (isOwnBase) {
      this.isBasePlaced = true;
      this.ghostGraphics.setVisible(false);
      this.ghostLabel.setVisible(false);

      // Pan camera to own base
      const worldX = tileX * TILE_SIZE + CONSTANTS.BASE_PX_SIZE / 2;
      const worldY = tileY * TILE_SIZE + CONSTANTS.BASE_PX_SIZE / 2;
      this.cameras.main.pan(worldX, worldY, 600, 'Power2');

      this.showNotification(`✅ Base established, ${name}! Defend your territory!`, 4000);
    } else {
      this.showNotification(`⚔ ${name} has placed their base!`, 3000);
    }
  }

  // ════════════════════════════════════════════════════════
  // BASE DRAWING
  // ════════════════════════════════════════════════════════

  private drawBase(
    playerId: string,
    tileX: number,
    tileY: number,
    colorIndex: number,
    name: string
  ): void {
    const px = tileX * TILE_SIZE;
    const py = tileY * TILE_SIZE;
    const size = CONSTANTS.BASE_PX_SIZE;
    const color = PLAYER_COLORS[colorIndex];

    // Remove old base if exists
    this.baseGraphics.get(playerId)?.destroy();

    const gfx = this.add.graphics();
    gfx.setDepth(5);

    // Base shadow
    gfx.fillStyle(0x000000, 0.3);
    gfx.fillRect(px + 4, py + 4, size, size);

    // Base body (dark)
    gfx.fillStyle(CONSTANTS.COLORS.BASE_DARK, 1);
    gfx.fillRect(px, py, size, size);

    // Base color stripe
    gfx.fillStyle(color, 0.7);
    gfx.fillRect(px + 4, py + 4, size - 8, size - 8);

    // Battlements (top)
    gfx.fillStyle(CONSTANTS.COLORS.BASE_DARK, 1);
    for (let i = 0; i < 3; i++) {
      gfx.fillRect(px + 8 + i * 16, py - 6, 10, 8);
    }

    // Door
    gfx.fillStyle(0x000000, 0.8);
    gfx.fillRect(px + size / 2 - 8, py + size - 16, 16, 16);

    // Banner (player color)
    gfx.fillStyle(color, 1);
    gfx.fillTriangle(
      px + size / 2, py - 18,
      px + size / 2 + 10, py - 10,
      px + size / 2, py - 2
    );

    // Border
    gfx.lineStyle(2, color, 1);
    gfx.strokeRect(px, py, size, size);

    this.baseGraphics.set(playerId, gfx);

    // Player name label
    this.baseLabels.get(playerId)?.destroy();
    const label = this.add.text(px + size / 2, py + size + 6, name, {
      fontSize: '10px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      backgroundColor: '#00000088',
      padding: { x: 3, y: 1 },
    });
    label.setOrigin(0.5, 0);
    label.setDepth(6);
    this.baseLabels.set(playerId, label);
  }

  // ════════════════════════════════════════════════════════
  // TERRITORY DRAWING
  // ════════════════════════════════════════════════════════

  private drawTerritory(
    playerId: string,
    tileX: number,
    tileY: number,
    colorIndex: number
  ): void {
    const color = PLAYER_COLORS[colorIndex];
    const radius = TERRITORY_RADIUS;

    // Remove old territory if exists
    this.territoryGraphics.get(playerId)?.destroy();

    const gfx = this.add.graphics();
    gfx.setDepth(2);

    // Draw territory tile-by-tile (diamond/square radius)
    for (let dy = -radius; dy <= radius + 1; dy++) {
      for (let dx = -radius; dx <= radius + 1; dx++) {
        const tx = tileX + 1 + dx; // center on base center
        const ty = tileY + 1 + dy;

        if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) continue;

        // Circular territory check
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > radius + 0.5) continue;

        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        // Inner fill
        gfx.fillStyle(color, CONSTANTS.ALPHA_TERRITORY);
        gfx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Edge highlight — draw border only on boundary tiles
        const isEdge = dist > radius - 0.8;
        if (isEdge) {
          gfx.lineStyle(1, color, 0.5);
          gfx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // Hatch pattern over territory
    gfx.lineStyle(1, color, 0.08);
    const minTX = (tileX - radius) * TILE_SIZE;
    const minTY = (tileY - radius) * TILE_SIZE;
    const maxTX = (tileX + radius + 2) * TILE_SIZE;
    const maxTY = (tileY + radius + 2) * TILE_SIZE;

    for (let hx = minTX; hx < maxTX; hx += 8) {
      gfx.moveTo(hx, minTY);
      gfx.lineTo(hx, maxTY);
    }
    gfx.strokePath();

    this.territoryGraphics.set(playerId, gfx);
  }

  // ════════════════════════════════════════════════════════
  // UI OVERLAY
  // ════════════════════════════════════════════════════════

  private createUIOverlay(): void {
    const { GAME_WIDTH, GAME_HEIGHT } = CONSTANTS;

    this.uiContainer = this.add.container(0, 0);
    this.uiContainer.setDepth(100);

    // ── Top bar ─────────────────────────────────────────
    const topBar = this.add.graphics();
    topBar.fillStyle(0x1a0a00, 0.85);
    topBar.fillRect(0, 0, GAME_WIDTH, 36);
    topBar.lineStyle(1, 0xc8a96e, 0.6);
    topBar.strokeRect(0, 0, GAME_WIDTH, 36);

    const titleText = this.add.text(10, 8, '⚔ MEDIEVAL SURVIVAL', {
      fontSize: '14px',
      color: '#c8a96e',
      fontFamily: 'serif',
      fontStyle: 'bold',
    });

    const { playerName, colorIndex } = this.gameConfig;
    const colorName = CONSTANTS.PLAYER_COLOR_NAMES[colorIndex];
    const playerText = this.add.text(GAME_WIDTH - 10, 8, `${playerName} [${colorName}]`, {
      fontSize: '12px',
      color: '#' + PLAYER_COLORS[colorIndex].toString(16).padStart(6, '0'),
      fontFamily: 'monospace',
    });
    playerText.setOrigin(1, 0);

    // ── Controls hint (bottom bar) ───────────────────────
    const bottomBar = this.add.graphics();
    bottomBar.fillStyle(0x1a0a00, 0.75);
    bottomBar.fillRect(0, GAME_HEIGHT - 26, GAME_WIDTH, 26);

    const hintText = this.add.text(10, GAME_HEIGHT - 18, '🖱 Left: Place Base  |  Right drag: Pan  |  Scroll: Zoom', {
      fontSize: '10px',
      color: '#8a7a5a',
      fontFamily: 'monospace',
    });

    // ── Notification text (center top) ───────────────────
    this.notifText = this.add.text(GAME_WIDTH / 2, 50, '', {
      fontSize: '13px',
      color: '#ffe0a0',
      fontFamily: 'serif',
      backgroundColor: '#3a1a0099',
      padding: { x: 12, y: 6 },
      align: 'center',
    });
    this.notifText.setOrigin(0.5, 0);
    this.notifText.setDepth(101);
    this.notifText.setAlpha(0);

    this.uiContainer.add([topBar, titleText, playerText, bottomBar, hintText]);

    // Tell main camera to ignore UI elements
    this.cameras.main.ignore([
      topBar, titleText, playerText, bottomBar, hintText, this.notifText,
    ]);

    // UI camera ignores game world objects
    if (this.uiCamera) {
      this.uiCamera.ignore(this.tileLayer.getChildren() as Phaser.GameObjects.GameObject[]);
      this.uiCamera.ignore(this.gridGraphics);
      this.uiCamera.ignore(this.ghostGraphics);
      this.uiCamera.ignore(this.ghostLabel);
    }
  }

  private showNotification(message: string, duration: number = 3000): void {
    if (this.notifTimer) {
      this.notifTimer.destroy();
    }

    this.notifText.setText(message);
    this.notifText.setAlpha(1);

    this.notifTimer = this.time.delayedCall(duration, () => {
      this.tweens.add({
        targets: this.notifText,
        alpha: 0,
        duration: 500,
        ease: 'Power2',
      });
    });
  }

  // ════════════════════════════════════════════════════════
  // SHUTDOWN (cleanup)
  // ════════════════════════════════════════════════════════

  shutdown(): void {
    socketSim.disconnect();
    this.territoryGraphics.forEach(gfx => gfx.destroy());
    this.territoryGraphics.clear();
    this.baseGraphics.forEach(gfx => gfx.destroy());
    this.baseGraphics.clear();
    this.baseLabels.forEach(lbl => lbl.destroy());
    this.baseLabels.clear();
  }
}
