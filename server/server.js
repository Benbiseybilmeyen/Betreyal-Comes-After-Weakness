// ============================================================
// Project Medieval Survival — Node.js Server
// Express + Socket.io server for real multiplayer
// Run: node server/server.js
// ============================================================

// NOTE: This file is for future real-server deployment.
// The browser build uses SocketSimulator.ts for sandbox testing.

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

// ── Static files ──────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ── Player store ─────────────────────────────────────────
const players = {};

// ── Constants ────────────────────────────────────────────
const TERRITORY_RADIUS = 5;
const MIN_BASE_DISTANCE = TERRITORY_RADIUS * 2;

// ── Socket.io connection handler ─────────────────────────
io.on('connection', (socket) => {
  console.log(`[Server] Player connected: ${socket.id}`);

  // Register new player
  players[socket.id] = {
    id: socket.id,
    name: 'Unknown',
    colorIndex: Object.keys(players).length % 4,
    baseLocation: null,
    isBasePlaced: false,
  };

  // Send current game state to new player
  socket.emit('playerJoined', {
    playerId: socket.id,
    players: Object.values(players),
  });

  // Broadcast to others
  socket.broadcast.emit('playerJoined', {
    playerId: socket.id,
    players: Object.values(players),
  });

  // ── placeBase handler ─────────────────────────────────
  socket.on('placeBase', ({ tileX, tileY, colorIndex, name }) => {
    const player = players[socket.id];
    if (!player) return;
    if (player.isBasePlaced) return;

    // Update player name
    player.name = name;
    player.colorIndex = colorIndex;

    // Collision check
    const tooClose = Object.values(players).some((p) => {
      if (!p.isBasePlaced || !p.baseLocation) return false;
      const dx = Math.abs(p.baseLocation.tileX - tileX);
      const dy = Math.abs(p.baseLocation.tileY - tileY);
      return dx < MIN_BASE_DISTANCE && dy < MIN_BASE_DISTANCE;
    });

    if (tooClose) {
      socket.emit('basePlacementDenied', { reason: 'Too close to another base!' });
      return;
    }

    // Accept placement
    player.baseLocation = { tileX, tileY };
    player.isBasePlaced = true;

    console.log(`[Server] ${name} placed base at (${tileX}, ${tileY})`);

    // Broadcast to ALL players (including sender)
    io.emit('basePlaced', {
      playerId: socket.id,
      tileX,
      tileY,
      colorIndex,
      name,
    });
  });

  // ── Disconnect handler ────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`[Server] Player disconnected: ${socket.id}`);
    delete players[socket.id];
    io.emit('playerLeft', { playerId: socket.id });
  });
});

// ── Start server ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[Server] Medieval Survival running on http://localhost:${PORT}`);
});
