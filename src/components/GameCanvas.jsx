import { useEffect, useRef, useState } from 'react';
import { socketManager } from '../game/SocketManager';
import { Renderer } from '../game/Renderer';

export default function GameCanvas({ buildMode, setGameState, gameState }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const [camera, setCamera] = useState({ x: 0, y: 0 });
  const [isPressing, setIsPressing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    // Resize
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    rendererRef.current = new Renderer(canvas);

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!rendererRef.current) return;
    rendererRef.current.setState(gameState);
    rendererRef.current.draw();
  }, [gameState, camera]);

  // Handle Game Updates
  useEffect(() => {
    socketManager.on('gameState', setGameState);
    socketManager.on('gameTick', setGameState);

    return () => {
      socketManager.off('gameState', setGameState);
      socketManager.off('gameTick', setGameState);
    };
  }, []);

  // Loop
  useEffect(() => {
    let frameId;
    const loop = () => {
      if (rendererRef.current) {
        rendererRef.current.setCamera(camera.x, camera.y);
        rendererRef.current.draw();
      }
      frameId = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frameId);
  }, [camera]);

  const handlePointerDown = (e) => {
    if (e.button === 0) { // left click
      const rect = canvasRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left + camera.x;
      const clickY = e.clientY - rect.top + camera.y;

      const gridX = Math.floor(clickX / 32);
      const gridY = Math.floor(clickY / 32);

      const me = gameState?.players?.[socketManager.socket?.id];
      
      if (!me?.baseSpawned) {
        socketManager.spawnBase(gridX, gridY);
      } else if (buildMode) {
        socketManager.buildStructure(buildMode, gridX, gridY);
      }
    } else if (e.button === 2) { // right click pan
       setIsPressing(true);
       setLastPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerMove = (e) => {
    if (isPressing) {
      const dx = e.clientX - lastPos.x;
      const dy = e.clientY - lastPos.y;
      setCamera(prev => ({ x: prev.x - dx, y: prev.y - dy }));
      setLastPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerUp = (e) => {
    if (e.button === 2) setIsPressing(false);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: 'absolute', top: 0, left: 0, zIndex: 1, cursor: buildMode ? 'crosshair' : 'default' }}
    />
  );
}
