import { io } from 'socket.io-client';

class SocketManager {
  constructor() {
    this.socket = null;
    this.listeners = {};
  }

  connect(url = 'http://localhost:3001') {
    this.socket = io(url);
    
    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.trigger('connected', this.socket.id);
    });

    this.socket.on('gameState', (state) => {
      this.trigger('gameState', state);
    });

    this.socket.on('gameTick', (stateDiff) => {
      this.trigger('gameTick', stateDiff);
    });
  }

  joinGame(color) {
    if (this.socket) {
      this.socket.emit('joinGame', { color });
    }
  }

  spawnBase(x, y) {
    if (this.socket) {
      this.socket.emit('spawnBase', { x, y });
    }
  }

  buildStructure(type, x, y) {
    if (this.socket) {
      this.socket.emit('build', { type, x, y });
    }
  }

  moveHero(x, y) {
    if (this.socket) {
      this.socket.emit('moveHero', { x, y });
    }
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  trigger(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }
}

export const socketManager = new SocketManager();
