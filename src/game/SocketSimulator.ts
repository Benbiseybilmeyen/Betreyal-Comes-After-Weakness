// ============================================================
// Project Medieval Survival — Socket.io Simulator
// Simulates server-side logic in the browser for sandbox env.
// In production: replace with real socket.io-client connection.
// ============================================================

import { PlayerData, PlaceBasePayload, BasePlacedPayload } from './types';
import { CONSTANTS } from './constants';

type EventCallback = (data: unknown) => void;

class SocketSimulator {
  private listeners: Map<string, EventCallback[]> = new Map();
  private players: Map<string, PlayerData> = new Map();
  private localPlayerId: string = '';

  // ── Register event listener ──────────────────────────────
  on(event: string, callback: EventCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  // ── Remove event listener ────────────────────────────────
  off(event: string, callback: EventCallback): void {
    const cbs = this.listeners.get(event) || [];
    this.listeners.set(event, cbs.filter(cb => cb !== callback));
  }

  // ── Emit event to local listeners ────────────────────────
  private emit(event: string, data: unknown): void {
    const cbs = this.listeners.get(event) || [];
    cbs.forEach(cb => cb(data));
  }

  // ── Connect a player (simulates server handshake) ─────────
  connect(playerId: string, playerName: string, colorIndex: number): void {
    this.localPlayerId = playerId;

    const player: PlayerData = {
      id: playerId,
      name: playerName,
      colorIndex,
      baseLocation: null,
      isBasePlaced: false,
    };
    this.players.set(playerId, player);

    // Simulate server sending current state
    setTimeout(() => {
      this.emit('playerJoined', {
        playerId,
        players: Array.from(this.players.values()),
      });
    }, 100);

    // Simulate demo bots for visual testing (2 bots)
    this.spawnDemoBots();
  }

  // ── Spawn demo bots so the player isn't alone ────────────
  private spawnDemoBots(): void {
    const botNames = ['Sir Aldric', 'Lady Mira'];
    const botPositions = [
      { tileX: 5, tileY: 5 },
      { tileX: 32, tileY: 22 },
    ];

    // Determine which color indices are free
    const usedColors = new Set(
      Array.from(this.players.values()).map(p => p.colorIndex)
    );

    let botColorIdx = 0;
    botNames.forEach((name, i) => {
      // find next free color
      while (usedColors.has(botColorIdx)) botColorIdx++;
      usedColors.add(botColorIdx);

      const botId = `bot_${i}`;
      const bot: PlayerData = {
        id: botId,
        name,
        colorIndex: botColorIdx,
        baseLocation: botPositions[i],
        isBasePlaced: true,
      };
      this.players.set(botId, bot);
      botColorIdx++;

      // Broadcast bot bases after short delay
      setTimeout(() => {
        const payload: BasePlacedPayload = {
          playerId: botId,
          tileX: botPositions[i].tileX,
          tileY: botPositions[i].tileY,
          colorIndex: bot.colorIndex,
          name,
        };
        this.emit('basePlaced', payload);
      }, 800 + i * 400);
    });
  }

  // ── Send placeBase request (simulates server validation) ──
  send(event: string, data: unknown): void {
    if (event === 'placeBase') {
      this.handlePlaceBase(data as PlaceBasePayload);
    }
  }

  // ── Server-side base placement validation ─────────────────
  private handlePlaceBase(payload: PlaceBasePayload): void {
    const { playerId, tileX, tileY } = payload;

    const player = this.players.get(playerId);
    if (!player) return;

    // Already placed
    if (player.isBasePlaced) return;

    // Collision check — no two bases within 5 tiles of each other
    const MIN_DIST = CONSTANTS.TERRITORY_RADIUS * 2;
    const tooClose = Array.from(this.players.values()).some(p => {
      if (!p.isBasePlaced || !p.baseLocation) return false;
      const dx = Math.abs(p.baseLocation.tileX - tileX);
      const dy = Math.abs(p.baseLocation.tileY - tileY);
      return dx < MIN_DIST && dy < MIN_DIST;
    });

    if (tooClose) {
      this.emit('basePlacementDenied', { reason: 'Too close to another base!' });
      return;
    }

    // Water tile check would happen here with map data
    // Accept placement
    player.baseLocation = { tileX, tileY };
    player.isBasePlaced = true;
    this.players.set(playerId, player);

    // Broadcast to all clients
    const broadcastPayload: BasePlacedPayload = {
      playerId: payload.playerId,
      tileX,
      tileY,
      colorIndex: payload.colorIndex,
      name: payload.name,
    };

    setTimeout(() => {
      this.emit('basePlaced', broadcastPayload);
    }, 50);
  }

  disconnect(): void {
    this.players.delete(this.localPlayerId);
    this.listeners.clear();
  }
}

// Singleton instance
export const socketSim = new SocketSimulator();
