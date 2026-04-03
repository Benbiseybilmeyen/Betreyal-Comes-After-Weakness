// ============================================================
// Project Medieval Survival — Login Screen Component
// Medieval-themed name entry UI
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { GameConfig } from '../game/types';
import { CONSTANTS } from '../game/constants';

interface LoginScreenProps {
  onEnterGame: (config: GameConfig) => void;
}

function generatePlayerId(): string {
  return 'player_' + Math.random().toString(36).substring(2, 9);
}

// Medieval decorative shield SVG
function ShieldIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 60 70" className="w-12 h-14" fill="none">
      <path
        d="M30 2 L58 14 L58 38 C58 54 44 66 30 70 C16 66 2 54 2 38 L2 14 Z"
        fill={color}
        opacity="0.9"
      />
      <path
        d="M30 8 L52 18 L52 38 C52 51 40 62 30 66 C20 62 8 51 8 38 L8 18 Z"
        fill="rgba(0,0,0,0.2)"
      />
      <path
        d="M30 14 L46 22 L46 38 C46 48 38 57 30 61 C22 57 14 48 14 38 L14 22 Z"
        fill="rgba(255,255,255,0.1)"
      />
      {/* Cross on shield */}
      <rect x="27" y="24" width="6" height="22" fill="rgba(255,255,255,0.6)" rx="1" />
      <rect x="19" y="32" width="22" height="6" fill="rgba(255,255,255,0.6)" rx="1" />
    </svg>
  );
}

// Sword decoration SVG
function SwordDecor({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 60" className={className} fill="none">
      <rect x="5" y="0" width="2" height="48" fill="#c8a96e" rx="1" />
      <rect x="0" y="10" width="12" height="2" fill="#c8a96e" rx="1" />
      <polygon points="6,48 4,56 6,60 8,56" fill="#c8a96e" />
    </svg>
  );
}

export function LoginScreen({ onEnterGame }: LoginScreenProps) {
  const [playerName, setPlayerName] = useState('');
  const [selectedColor, setSelectedColor] = useState(0);
  const [error, setError] = useState('');
  const [isEntering, setIsEntering] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Generate floating particle positions on mount
  useEffect(() => {
    const pts = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      delay: Math.random() * 4,
    }));
    setParticles(pts);
    inputRef.current?.focus();
  }, []);

  const colorHexMap = ['#e74c3c', '#3498db', '#f39c12', '#2ecc71'];
  const colorNames = CONSTANTS.PLAYER_COLOR_NAMES;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playerName.trim();

    if (!trimmed) {
      setError('Thy name must be spoken, warrior!');
      inputRef.current?.focus();
      return;
    }
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (trimmed.length > 20) {
      setError('Name cannot exceed 20 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9 _\-]+$/.test(trimmed)) {
      setError('Only letters, numbers, spaces, _ and - allowed.');
      return;
    }

    setError('');
    setIsEntering(true);

    setTimeout(() => {
      onEnterGame({
        playerName: trimmed,
        playerId: generatePlayerId(),
        colorIndex: selectedColor,
      });
    }, 800);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #0d0705 0%, #1a0e05 40%, #0a0f1a 100%)' }}
    >
      {/* Animated background particles (ember effect) */}
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute w-1 h-1 rounded-full opacity-0 animate-pulse"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            backgroundColor: '#c8a96e',
            animationDelay: `${p.delay}s`,
            animationDuration: `${2 + p.delay}s`,
            boxShadow: '0 0 6px 2px #c8a96e55',
          }}
        />
      ))}

      {/* Background vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)',
        }}
      />

      {/* Decorative swords */}
      <SwordDecor className="absolute left-8 top-1/2 -translate-y-1/2 opacity-20 h-40" />
      <SwordDecor className="absolute right-8 top-1/2 -translate-y-1/2 opacity-20 h-40 scale-x-[-1]" />

      {/* Main card */}
      <div
        className={`relative z-10 w-full max-w-md mx-4 transition-all duration-700 ${
          isEntering ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
        }`}
        style={{
          background: 'linear-gradient(180deg, #1e1008 0%, #120a03 100%)',
          border: '1px solid #c8a96e44',
          borderRadius: '2px',
          boxShadow: '0 0 60px rgba(200,169,110,0.15), inset 0 1px 0 rgba(200,169,110,0.2)',
        }}
      >
        {/* Top ornamental border */}
        <div
          className="w-full h-px"
          style={{ background: 'linear-gradient(90deg, transparent, #c8a96e, transparent)' }}
        />

        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, transparent, #c8a96e55)' }} />
              <span className="text-yellow-600/60 text-lg">⚔</span>
              <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, #c8a96e55, transparent)' }} />
            </div>

            <h1
              className="text-3xl font-bold tracking-widest uppercase mb-1"
              style={{
                color: '#c8a96e',
                fontFamily: 'Georgia, serif',
                textShadow: '0 0 20px rgba(200,169,110,0.4)',
                letterSpacing: '0.15em',
              }}
            >
              Medieval
            </h1>
            <h2
              className="text-xl tracking-widest uppercase"
              style={{
                color: '#8a6a3a',
                fontFamily: 'Georgia, serif',
                letterSpacing: '0.3em',
              }}
            >
              Survival
            </h2>

            <div className="flex items-center justify-center gap-4 mt-4">
              <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, transparent, #c8a96e33)' }} />
              <span className="text-yellow-800/40 text-xs tracking-widest">MMXXVI</span>
              <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, #c8a96e33, transparent)' }} />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name input */}
            <div className="space-y-2">
              <label
                htmlFor="playerName"
                className="block text-xs tracking-widest uppercase"
                style={{ color: '#8a7a5a', fontFamily: 'monospace' }}
              >
                ✦ Thy Name, Warrior
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  id="playerName"
                  type="text"
                  value={playerName}
                  onChange={e => {
                    setPlayerName(e.target.value);
                    if (error) setError('');
                  }}
                  maxLength={20}
                  placeholder="Enter your warrior name..."
                  className="w-full px-4 py-3 text-sm outline-none transition-all duration-200"
                  style={{
                    background: 'rgba(0,0,0,0.4)',
                    border: error
                      ? '1px solid #e74c3c88'
                      : '1px solid #c8a96e44',
                    borderRadius: '1px',
                    color: '#e8d5a0',
                    fontFamily: 'monospace',
                    caretColor: '#c8a96e',
                    boxShadow: error
                      ? '0 0 12px rgba(231,76,60,0.1)'
                      : 'inset 0 1px 3px rgba(0,0,0,0.5)',
                  }}
                  onFocus={e => {
                    e.target.style.borderColor = '#c8a96e';
                    e.target.style.boxShadow = '0 0 15px rgba(200,169,110,0.15)';
                  }}
                  onBlur={e => {
                    e.target.style.borderColor = error ? '#e74c3c88' : '#c8a96e44';
                    e.target.style.boxShadow = 'inset 0 1px 3px rgba(0,0,0,0.5)';
                  }}
                />
                {/* Character count */}
                <span
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
                  style={{ color: playerName.length > 16 ? '#e74c3c' : '#5a4a2a' }}
                >
                  {playerName.length}/20
                </span>
              </div>

              {/* Error message */}
              {error && (
                <p className="text-xs flex items-center gap-1" style={{ color: '#e74c3c', fontFamily: 'monospace' }}>
                  <span>⚠</span> {error}
                </p>
              )}
            </div>

            {/* Color selection */}
            <div className="space-y-3">
              <label
                className="block text-xs tracking-widest uppercase"
                style={{ color: '#8a7a5a', fontFamily: 'monospace' }}
              >
                ✦ Choose Thy Banner
              </label>
              <div className="grid grid-cols-4 gap-3">
                {colorHexMap.map((hex, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedColor(idx)}
                    className="relative flex flex-col items-center gap-2 p-2 transition-all duration-200"
                    style={{
                      background: selectedColor === idx
                        ? `${hex}22`
                        : 'rgba(0,0,0,0.2)',
                      border: selectedColor === idx
                        ? `1px solid ${hex}88`
                        : '1px solid #ffffff11',
                      borderRadius: '1px',
                      transform: selectedColor === idx ? 'scale(1.05)' : 'scale(1)',
                    }}
                  >
                    <ShieldIcon color={hex} />
                    <span
                      className="text-xs tracking-wider"
                      style={{
                        color: selectedColor === idx ? hex : '#5a4a2a',
                        fontFamily: 'monospace',
                      }}
                    >
                      {colorNames[idx]}
                    </span>
                    {selectedColor === idx && (
                      <div
                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-xs"
                        style={{ background: hex, color: 'white' }}
                      >
                        ✓
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={isEntering}
              className="w-full py-3 text-sm font-bold tracking-widest uppercase transition-all duration-200 relative overflow-hidden"
              style={{
                background: isEntering
                  ? '#5a3a0a'
                  : 'linear-gradient(180deg, #8a5a1a 0%, #5a3a0a 100%)',
                border: '1px solid #c8a96e66',
                borderRadius: '1px',
                color: '#e8d5a0',
                fontFamily: 'Georgia, serif',
                letterSpacing: '0.15em',
                boxShadow: isEntering
                  ? 'none'
                  : '0 2px 12px rgba(200,169,110,0.2)',
                cursor: isEntering ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={e => {
                if (!isEntering) {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    'linear-gradient(180deg, #a06a20 0%, #6a4a10 100%)';
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    '0 4px 20px rgba(200,169,110,0.35)';
                }
              }}
              onMouseLeave={e => {
                if (!isEntering) {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    'linear-gradient(180deg, #8a5a1a 0%, #5a3a0a 100%)';
                  (e.currentTarget as HTMLButtonElement).style.boxShadow =
                    '0 2px 12px rgba(200,169,110,0.2)';
                }
              }}
            >
              {isEntering ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⚙</span>
                  Entering the realm...
                </span>
              ) : (
                '⚔  Enter the Realm  ⚔'
              )}
            </button>
          </form>

          {/* Footer info */}
          <div className="mt-6 pt-4 flex items-center justify-between"
            style={{ borderTop: '1px solid #c8a96e11' }}
          >
            <span className="text-xs" style={{ color: '#3a2a1a', fontFamily: 'monospace' }}>
              Max 4 warriors
            </span>
            <span className="text-xs" style={{ color: '#3a2a1a', fontFamily: 'monospace' }}>
              RTS · Tower Defense
            </span>
          </div>
        </div>

        {/* Bottom ornamental border */}
        <div
          className="w-full h-px"
          style={{ background: 'linear-gradient(90deg, transparent, #c8a96e, transparent)' }}
        />
      </div>

      {/* Version watermark */}
      <div
        className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs"
        style={{ color: '#2a1a0a', fontFamily: 'monospace' }}
      >
        Project Medieval Survival v0.4 · Web Edition
      </div>
    </div>
  );
}
