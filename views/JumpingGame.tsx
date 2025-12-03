import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Character } from '../types';
import { speakText } from '../services/geminiService';

interface Props {
  onBack: () => void;
  userCharacters: Character[];
  addScore: (points: number) => void;
}

// PHYSICS CONSTANTS (Percentage based)
const GRAVITY = 0.15;        // Pulls down per frame
const JUMP_FORCE = 3.5;      // Initial upward velocity
const SPEED_START = 0.5;     // % of screen width per frame
const OBSTACLE_SPAWN_RATE = 150; // Frames approx

// DIMENSIONS (%)
const GROUND_LEVEL = 30;     // Ground takes up bottom 30% of screen
const CHAR_LEFT = 10;        // Character fixed horizontal position
const CHAR_WIDTH = 12;       // Character visual width
const CHAR_HIT_WIDTH = 6;    // Narrower hitbox for fairness
const OBS_WIDTH = 8;
const OBS_HEIGHT = 10;       // Height of obstacle for collision
const MAX_JUMP_HEIGHT = 60;  // Cap to prevent flying out

export const JumpingGame: React.FC<Props> = ({ onBack, userCharacters, addScore }) => {
  const [gameState, setGameState] = useState<'SELECT' | 'PLAYING' | 'GAME_OVER'>('SELECT');
  const [selectedChar, setSelectedChar] = useState<Character | { imageUrl: string; name: string } | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  // Refs for Game Loop State (Mutable to avoid re-renders during 60fps loop)
  const charY = useRef(0);         // Height above ground (0 = on ground)
  const velocityY = useRef(0);
  const obstacles = useRef<{ id: number; x: number; type: string }[]>([]);
  const gameSpeed = useRef(SPEED_START);
  const groundOffset = useRef(0);  // For scrolling background
  const scoreRef = useRef(0);
  const frameCount = useRef(0);
  const requestRef = useRef<number>(0);
  const isGameOverRef = useRef(false);

  // UI State for React Rendering
  const [renderCharY, setRenderCharY] = useState(0);
  const [renderObstacles, setRenderObstacles] = useState<{ id: number; x: number; type: string }[]>([]);
  const [renderGroundOffset, setRenderGroundOffset] = useState(0);

  // Default Character
  const defaultChar = {
    imageUrl: 'https://cdn-icons-png.flaticon.com/512/616/616408.png',
    name: 'Kedi'
  };

  const startGame = () => {
    setGameState('PLAYING');
    setScore(0);
    scoreRef.current = 0;
    
    // Reset Physics
    charY.current = 0;
    velocityY.current = 0;
    obstacles.current = [];
    gameSpeed.current = SPEED_START;
    groundOffset.current = 0;
    frameCount.current = 0;
    isGameOverRef.current = false;
    
    // Initial Jump
    velocityY.current = JUMP_FORCE / 1.5;

    speakText("Koş!");
    requestRef.current = requestAnimationFrame(gameLoop);
  };

  const jump = useCallback(() => {
    if (gameState !== 'PLAYING' || isGameOverRef.current) return;

    // Allow jump if on ground or very close (coyote timeish)
    if (charY.current < 5) {
      velocityY.current = JUMP_FORCE;
    }
  }, [gameState]);

  const gameLoop = () => {
    if (isGameOverRef.current) return;

    // 1. UPDATE PHYSICS
    // Gravity
    charY.current += velocityY.current;
    velocityY.current -= GRAVITY;

    // Floor Collision
    if (charY.current <= 0) {
      charY.current = 0;
      velocityY.current = 0;
    }

    // Ceiling Collision (prevent going out of frame)
    if (charY.current > MAX_JUMP_HEIGHT) {
        charY.current = MAX_JUMP_HEIGHT;
        velocityY.current = -0.5; // Bump head
    }

    // 2. MOVE WORLD
    groundOffset.current = (groundOffset.current + gameSpeed.current * 2) % 100;
    
    // Move Obstacles
    obstacles.current.forEach(obs => {
      obs.x -= gameSpeed.current;
    });

    // Remove off-screen obstacles & Score
    const initialCount = obstacles.current.length;
    obstacles.current = obstacles.current.filter(obs => obs.x > -20);
    if (obstacles.current.length < initialCount) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        // Increase speed slightly every 5 points
        if (scoreRef.current % 5 === 0) {
            gameSpeed.current += 0.05;
        }
    }

    // Spawn Obstacles
    frameCount.current++;
    // Randomize spawn rate slightly based on speed
    const currentSpawnRate = Math.max(60, OBSTACLE_SPAWN_RATE - (scoreRef.current * 2));
    
    if (frameCount.current > currentSpawnRate + (Math.random() * 50)) {
       frameCount.current = 0;
       const types = ['🌵', '🍄', '🪨', '🪵'];
       obstacles.current.push({
           id: Date.now(),
           x: 110, // Start just off screen right
           type: types[Math.floor(Math.random() * types.length)]
       });
    }

    // 3. COLLISION DETECTION
    // Character Hitbox: 
    // X: [CHAR_LEFT + padding, CHAR_LEFT + CHAR_WIDTH - padding]
    // Y: [charY, charY + HEIGHT]
    
    // We adjust hitboxes to be "forgiving" (smaller than visual)
    const charHitLeft = CHAR_LEFT + 2; 
    const charHitRight = CHAR_LEFT + CHAR_WIDTH - 2;
    const charHitBottom = charY.current; // Feet
    // const charHitTop = charY.current + 10; // Not really needed for ground obstacles

    for (const obs of obstacles.current) {
        const obsLeft = obs.x + 2; // +2 padding
        const obsRight = obs.x + OBS_WIDTH - 2;
        const obsTop = OBS_HEIGHT - 2; // Obstacles are on ground

        // AABB Collision
        const xOverlap = (charHitLeft < obsRight) && (charHitRight > obsLeft);
        const yOverlap = charHitBottom < obsTop; // If feet are below obstacle top

        if (xOverlap && yOverlap) {
            handleGameOver();
            return; 
        }
    }

    // 4. RENDER SYNC
    setRenderCharY(charY.current);
    setRenderObstacles([...obstacles.current]);
    setRenderGroundOffset(groundOffset.current);

    requestRef.current = requestAnimationFrame(gameLoop);
  };

  const handleGameOver = () => {
    isGameOverRef.current = true;
    cancelAnimationFrame(requestRef.current);
    setGameState('GAME_OVER');
    speakText("Yandın!");
    if (scoreRef.current > highScore) {
      setHighScore(scoreRef.current);
    }
  };

  useEffect(() => {
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  // -- RENDER --
  
  if (gameState === 'SELECT') {
    return (
      <div className="max-w-4xl mx-auto p-4 flex flex-col h-full bg-fun-100">
         <div className="flex justify-between items-center mb-6">
            <button onClick={onBack} className="bg-white hover:bg-gray-100 rounded-full p-2 text-2xl shadow">🔙</button>
            <h2 className="text-3xl font-bold text-fun-600">Koşucu Seç</h2>
         </div>
         
         <div className="grid grid-cols-2 md:grid-cols-3 gap-6 overflow-y-auto pb-24 px-2">
             <div 
                onClick={() => setSelectedChar(defaultChar)}
                className="bg-white p-4 rounded-3xl shadow-lg border-4 border-transparent hover:border-fun-400 cursor-pointer transform hover:scale-105 transition-all text-center group"
             >
                <img src={defaultChar.imageUrl} alt="Default" className="w-full aspect-square object-contain mb-2 group-hover:animate-bounce" />
                <h3 className="font-bold text-xl text-gray-700">Kedi</h3>
             </div>

             {userCharacters.map(char => (
                <div 
                    key={char.id}
                    onClick={() => setSelectedChar(char)}
                    className="bg-white p-4 rounded-3xl shadow-lg border-4 border-transparent hover:border-fun-400 cursor-pointer transform hover:scale-105 transition-all text-center"
                >
                    <img src={char.imageUrl} alt={char.name} className="w-full aspect-square object-cover rounded-xl mb-2" />
                    <h3 className="font-bold text-xl text-gray-700">{char.name}</h3>
                </div>
             ))}
         </div>

         {selectedChar && (
             <div className="fixed bottom-8 left-0 right-0 flex justify-center z-20 pointer-events-none">
                 <button 
                    onClick={startGame}
                    className="pointer-events-auto bg-gradient-to-r from-green-400 to-green-600 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-2xl animate-bounce hover:scale-110 transition-transform"
                 >
                    BAŞLA! 🚀
                 </button>
             </div>
         )}
      </div>
    );
  }

  return (
    <div 
      className="w-full h-full relative overflow-hidden bg-gradient-to-b from-sky-300 to-sky-100 touch-none select-none"
      onMouseDown={jump}
      onTouchStart={jump}
    >
      {/* --- HUD --- */}
      <div className="absolute top-4 left-4 right-4 flex justify-between z-30 pointer-events-none">
          <button onClick={onBack} className="pointer-events-auto bg-white/40 p-2 rounded-full text-xl backdrop-blur hover:bg-white/60">⏸️</button>
          <div className="text-5xl font-black text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)] stroke-black tracking-widest">
              {score}
          </div>
          <div className="bg-white/40 px-4 py-2 rounded-full text-sm font-bold text-sky-900 backdrop-blur">
              🏆 {highScore}
          </div>
      </div>

      {/* --- BACKGROUND (Clouds) --- */}
      <div className="absolute top-10 left-[10%] text-6xl opacity-60 animate-[pulse_4s_infinite]">☁️</div>
      <div className="absolute top-24 left-[60%] text-6xl opacity-40 animate-[pulse_6s_infinite]">☁️</div>
      <div className="absolute top-5 left-[80%] text-8xl opacity-30">🌤️</div>

      {/* --- GAME WORLD --- */}
      
      {/* Ground */}
      <div 
        className="absolute bottom-0 w-full bg-green-500 border-t-8 border-green-600 z-10"
        style={{ height: `${GROUND_LEVEL}%` }}
      >
         {/* Scrolling Ground Pattern */}
         <div 
            className="w-full h-full opacity-30"
            style={{
                backgroundImage: 'linear-gradient(90deg, transparent 50%, #166534 50%)',
                backgroundSize: '100px 100%',
                backgroundPositionX: `-${renderGroundOffset * 5}px` // Faster parallax
            }}
         />
      </div>

      {/* Obstacles */}
      {renderObstacles.map(obs => (
          <div
            key={obs.id}
            className="absolute flex items-end justify-center z-10"
            style={{
                left: `${obs.x}%`,
                bottom: `${GROUND_LEVEL}%`,
                width: `${OBS_WIDTH}%`,
                height: `${OBS_HEIGHT}%`, // roughly visual height
            }}
          >
              <span className="text-6xl filter drop-shadow-lg transform -translate-y-2">{obs.type}</span>
          </div>
      ))}

      {/* Character */}
      <div 
        className="absolute z-20 transition-transform duration-75"
        style={{ 
            left: `${CHAR_LEFT}%`,
            bottom: `${GROUND_LEVEL + renderCharY}%`, 
            width: `${CHAR_WIDTH}%`,
            // Simple rotation logic for jumping visuals
            transform: renderCharY > 0 ? 'rotate(-10deg)' : 'rotate(0deg)'
        }}
      >
          {/* Bobbing animation when on ground */}
          <div className={renderCharY === 0 && !isGameOverRef.current ? "animate-bounce" : ""}>
            <img 
                src={selectedChar?.imageUrl || defaultChar.imageUrl} 
                alt="Runner" 
                className="w-full h-auto drop-shadow-2xl object-contain"
            />
          </div>
      </div>

      {/* --- INSTRUCTIONS / OVERLAY --- */}
      
      {gameState === 'PLAYING' && !isGameOverRef.current && score < 2 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 text-center pointer-events-none">
             <div className="text-white font-black text-3xl drop-shadow-lg animate-ping opacity-75">TIKLA!</div>
             <div className="text-white font-bold text-xl mt-2 drop-shadow-md">Zıplamak için ekrana dokun</div>
          </div>
      )}

      {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center z-50 backdrop-blur-sm p-4">
              <div className="bg-white p-8 rounded-[2rem] text-center shadow-2xl max-w-sm w-full animate-[bounce_0.5s_ease-out]">
                  <div className="text-7xl mb-4">💥</div>
                  <h2 className="text-4xl font-black text-red-500 mb-2 tracking-tighter">YANDIN!</h2>
                  <div className="bg-gray-100 rounded-xl p-4 mb-6">
                     <p className="text-gray-500 text-sm font-bold uppercase tracking-wider">Skorun</p>
                     <p className="text-fun-600 text-4xl font-black">{score}</p>
                  </div>
                  
                  <div className="space-y-3">
                      <button 
                        onClick={startGame}
                        className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <span>🔄</span> Tekrar Oyna
                      </button>
                      <button 
                        onClick={() => setGameState('SELECT')}
                        className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-3 rounded-xl shadow-lg transform transition hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <span>👤</span> Karakter Seç
                      </button>
                      <button 
                        onClick={onBack}
                        className="text-gray-400 hover:text-gray-600 font-bold py-2 text-sm"
                      >
                        Menüye Dön
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};