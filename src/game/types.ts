// ============================================================
// Project Medieval Survival — Shared Types
// ============================================================

export interface PlayerData {
  id: string;
  name: string;
  colorIndex: number;
  baseLocation: { tileX: number; tileY: number } | null;
  isBasePlaced: boolean;
}

export interface PlaceBasePayload {
  playerId: string;
  tileX: number;
  tileY: number;
  colorIndex: number;
  name: string;
}

export interface BasePlacedPayload {
  playerId: string;
  tileX: number;
  tileY: number;
  colorIndex: number;
  name: string;
}

export interface GameConfig {
  playerName: string;
  playerId: string;
  colorIndex: number;
}

export type GamePhase = 'login' | 'playing';
