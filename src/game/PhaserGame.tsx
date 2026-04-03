// ============================================================
// Project Medieval Survival — PhaserGame React Component
// Mounts the Phaser canvas inside the React tree
// ============================================================

import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MainScene } from './scenes/MainScene';
import { GameConfig } from './types';

interface PhaserGameProps {
  config: GameConfig;
}

export function PhaserGame({ config }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    // Calculate responsive dimensions
    const maxW = Math.min(window.innerWidth, 1200);
    const maxH = Math.min(window.innerHeight - 0, 800);

    const phaserConfig: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: maxW,
      height: maxH,
      backgroundColor: '#1a1a2e',
      parent: containerRef.current,
      scene: [BootScene, MainScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: maxW,
        height: maxH,
      },
      // Pass config to MainScene via scene data
      callbacks: {
        postBoot: (game) => {
          // Start MainScene with player config after BootScene
          game.scene.getScene('MainScene')?.scene.settings.data;
          // Data is passed via scene.start() in BootScene
        },
      },
    };

    // We need to pass config to MainScene — patch BootScene to do it
    // Store config on window for scenes to access
    (window as unknown as Record<string, unknown>).__medievalConfig = config;

    gameRef.current = new Phaser.Game(phaserConfig);

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ lineHeight: 0 }}
    />
  );
}
