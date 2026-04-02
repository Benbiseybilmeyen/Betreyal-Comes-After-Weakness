import React from 'react';
import { socketManager } from '../game/SocketManager';

export default function UIOverlay({ gameState, buildMode, setBuildMode }) {
  const me = gameState?.players?.[socketManager.socket?.id];
  
  if (!me) return null;

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 10 }}>
      {/* Top Bar - Resources */}
      <div className="glass-panel" style={{ position: 'absolute', top: 16, left: 16, pointerEvents: 'auto' }}>
        <div className="resource-bar">
          <div className="resource-item">
            <div className="icon wood"></div> {me.resources.wood}
          </div>
          <div className="resource-item">
            <div className="icon stone"></div> {me.resources.stone}
          </div>
          <div className="resource-item">
            <div className="icon iron"></div> {me.resources.iron}
          </div>
        </div>
      </div>

      {/* Top Right - Status */}
      <div className="glass-panel" style={{ position: 'absolute', top: 16, right: 16, pointerEvents: 'auto', textAlign: 'right' }}>
        <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
          {gameState.isNight ? '🌙 Night' : '☀️ Day'} 
        </div>
        <div>Wave: {gameState.wave}</div>
        <div style={{ fontSize: '0.8rem', color: '#ccc' }}>
          Time: {Math.floor(gameState.time / 10)}s
        </div>
      </div>

      {/* Build Menu - Bottom */}
      {me.baseSpawned && (
        <div className="glass-panel" style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'auto', display: 'flex', gap: '8px' }}>
          <button 
            className="btn" 
            style={{ border: buildMode === 'wall' ? '2px solid #f1c40f' : '2px solid transparent' }}
            onClick={() => setBuildMode(buildMode === 'wall' ? null : 'wall')}
          >
            🧱 Wall (10W, 10S)
          </button>
          <button 
            className="btn"
            style={{ border: buildMode === 'tower' ? '2px solid #f1c40f' : '2px solid transparent' }}
            onClick={() => setBuildMode(buildMode === 'tower' ? null : 'tower')}
          >
            🗼 Tower (50W, 50S)
          </button>
        </div>
      )}

      {/* Center Message */}
      {!me.baseSpawned && (
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
          <h2 style={{ textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>Left Click anywhere to place your Base Territory</h2>
          <p style={{ textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>Right Click to pan camera</p>
        </div>
      )}
    </div>
  );
}
