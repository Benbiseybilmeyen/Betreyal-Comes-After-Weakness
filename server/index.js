import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { GameRoom } from './game/GameRoom.js';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const gameRoom = new GameRoom();

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on('joinGame', (data) => {
    const playerConfig = {
      id: socket.id,
      color: data.color || 'blue'
    };
    
    const gameState = gameRoom.addPlayer(playerConfig);
    socket.emit('gameState', gameState);
    socket.broadcast.emit('playerJoined', gameRoom.getPlayer(socket.id));
  });
  
  socket.on('spawnBase', (data) => {
    // data: { x, y }
    const success = gameRoom.spawnBase(socket.id, data.x, data.y);
    if (success) {
      io.emit('baseSpawned', gameRoom.getPlayer(socket.id));
    }
  });

  socket.on('build', (data) => {
    // data: { type, x, y }
    const success = gameRoom.buildStructure(socket.id, data);
    if (success) {
      io.emit('structureBuilt', {
        playerId: socket.id,
        structures: gameRoom.getStructures(),
        playerResources: gameRoom.getPlayer(socket.id).resources
      });
    }
  });

  socket.on('moveHero', (data) => {
    // data: { x, y }
    gameRoom.moveHero(socket.id, data.x, data.y);
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    gameRoom.removePlayer(socket.id);
    io.emit('playerLeft', socket.id);
  });
});

// Start game loop
setInterval(() => {
  const diff = gameRoom.tick();
  if (diff) {
    io.emit('gameTick', diff);
  }
}, 1000 / 10); // 10 ticks per second

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
