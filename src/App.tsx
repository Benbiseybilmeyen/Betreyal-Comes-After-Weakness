// ============================================================
// Project Medieval Survival — App Root
// Orchestrates Login → Game flow
// ============================================================

import { useState, Suspense, lazy } from 'react';
import { GameConfig, GamePhase } from './game/types';
import { LoginScreen } from './components/LoginScreen';

// Lazy load Phaser game to avoid blocking initial render
const PhaserGame = lazy(() =>
  import('./game/PhaserGame').then(m => ({ default: m.PhaserGame }))
);

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('login');
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);

  // ── Handle name submission → enter game ──────────────────
  const handleEnterGame = (config: GameConfig) => {
    setGameConfig(config);
    setPhase('playing');
  };

  // ── Render ───────────────────────────────────────────────
  if (phase === 'login') {
    return <LoginScreen onEnterGame={handleEnterGame} />;
  }

  return (
    <div
      className="w-screen h-screen flex items-center justify-center overflow-hidden"
      style={{ background: '#000000' }}
    >
      <Suspense
        fallback={
          <div className="text-center" style={{ color: '#c8a96e', fontFamily: 'Georgia, serif' }}>
            <div className="text-4xl mb-4 animate-spin inline-block">⚙</div>
            <p className="text-xl">Initializing the realm...</p>
          </div>
        }
      >
        {gameConfig && <PhaserGame config={gameConfig} />}
      </Suspense>
    </div>
  );
}
