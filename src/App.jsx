import { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import { socketManager } from './game/SocketManager';
import './index.css';

function App() {
  const [inGame, setInGame] = useState(false);
  const [gameState, setGameState] = useState(null);
  const [buildMode, setBuildMode] = useState(null);
  const [previewAction, setPreviewAction] = useState(null);
  const [color, setColor] = useState('#3498db');

  useEffect(() => {
    socketManager.connect('http://localhost:3001');
    return () => {
      // Cleanup theoretically
    };
  }, []);

  const handleJoin = () => {
    socketManager.joinGame(color);
    setInGame(true);
  };

  if (!inGame) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="glass-panel" style={{ width: 400, textAlign: 'center' }}>
          <h1 style={{ marginBottom: 24 }}>Dawn of Kingdom</h1>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 8 }}>Choose Your Color:</label>
            <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: 64, height: 32, cursor: 'pointer' }} />
          </div>
          <button className="btn" style={{ width: '100%', fontSize: '1.2rem', padding: '12px' }} onClick={handleJoin}>
            Enter Kingdom
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <GameCanvas 
        buildMode={buildMode} 
        setBuildMode={setBuildMode}
        setGameState={setGameState} 
        gameState={gameState} 
        previewAction={previewAction}
        setPreviewAction={setPreviewAction}
      />
      <UIOverlay 
        gameState={gameState} 
        buildMode={buildMode} 
        setBuildMode={setBuildMode} 
        previewAction={previewAction}
        setPreviewAction={setPreviewAction}
      />
    </div>
  );
}

export default App;
