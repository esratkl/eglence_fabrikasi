import React, { useState, useEffect, useRef, useCallback } from 'react';
import { speakText } from '../services/geminiService';

interface Props {
  onBack: () => void;
  addScore: (points: number) => void;
}

// Colors for up to 9 buttons
const BUTTON_CONFIGS = [
  { color: 'bg-red-500', active: 'bg-red-300', shadow: 'shadow-red-500/50', freq: 261.63 }, // C4
  { color: 'bg-blue-500', active: 'bg-blue-300', shadow: 'shadow-blue-500/50', freq: 293.66 }, // D4
  { color: 'bg-yellow-400', active: 'bg-yellow-200', shadow: 'shadow-yellow-400/50', freq: 329.63 }, // E4
  { color: 'bg-green-500', active: 'bg-green-300', shadow: 'shadow-green-500/50', freq: 349.23 }, // F4
  { color: 'bg-purple-500', active: 'bg-purple-300', shadow: 'shadow-purple-500/50', freq: 392.00 }, // G4
  { color: 'bg-orange-500', active: 'bg-orange-300', shadow: 'shadow-orange-500/50', freq: 440.00 }, // A4
  { color: 'bg-cyan-400', active: 'bg-cyan-200', shadow: 'shadow-cyan-400/50', freq: 493.88 }, // B4
  { color: 'bg-pink-500', active: 'bg-pink-300', shadow: 'shadow-pink-500/50', freq: 523.25 }, // C5
  { color: 'bg-lime-500', active: 'bg-lime-300', shadow: 'shadow-lime-500/50', freq: 587.33 }, // D5
];

export const SimonGame: React.FC<Props> = ({ onBack, addScore }) => {
  const [gameState, setGameState] = useState<'START' | 'WATCH' | 'PLAY' | 'GAME_OVER'>('START');
  const [buttonCount, setButtonCount] = useState(2);
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [activeBtn, setActiveBtn] = useState<number | null>(null);
  const [level, setLevel] = useState(1);
  const [message, setMessage] = useState("Sırayı Takip Et!");

  const audioCtxRef = useRef<AudioContext | null>(null);

  // Initialize Audio
  useEffect(() => {
    audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioCtxRef.current?.close();
    };
  }, []);

  const playSound = (index: number) => {
    if (!audioCtxRef.current) return;
    const osc = audioCtxRef.current.createOscillator();
    const gain = audioCtxRef.current.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(BUTTON_CONFIGS[index].freq, audioCtxRef.current.currentTime);
    
    gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(audioCtxRef.current.destination);
    osc.start();
    osc.stop(audioCtxRef.current.currentTime + 0.5);
  };

  const activateButton = (index: number) => {
    setActiveBtn(index);
    playSound(index);
    setTimeout(() => setActiveBtn(null), 300);
  };

  const playSequence = useCallback(async (seq: number[]) => {
    setGameState('WATCH');
    setMessage("İzle...");
    
    // Initial delay
    await new Promise(r => setTimeout(r, 800));

    for (let i = 0; i < seq.length; i++) {
      activateButton(seq[i]);
      await new Promise(r => setTimeout(r, 600)); // Gap between notes
    }

    setGameState('PLAY');
    setMessage("Sıra Sende!");
  }, []);

  const startGame = () => {
    setButtonCount(2); // Start with 2 buttons
    setLevel(1);
    const firstSeq = [Math.floor(Math.random() * 2), Math.floor(Math.random() * 2)];
    setSequence(firstSeq);
    setUserStep(0);
    playSequence(firstSeq);
  };

  const handleBtnClick = (index: number) => {
    if (gameState !== 'PLAY') return;

    activateButton(index);

    if (index === sequence[userStep]) {
      // Correct click
      const nextStep = userStep + 1;
      setUserStep(nextStep);

      if (nextStep === sequence.length) {
        // Round Complete
        handleRoundSuccess();
      }
    } else {
      // Wrong click
      setGameState('GAME_OVER');
      speakText("Yanlış tuş! Tekrar dene.");
      setMessage("Oyun Bitti!");
    }
  };

  const handleRoundSuccess = () => {
    addScore(10 * level);
    speakText("Harika!");
    setGameState('WATCH'); // Lock input
    setMessage("Harika! Devam ediyor...");
    
    setTimeout(() => {
      // Increase difficulty logic
      // Every round adds 1 step to sequence
      // Every 2 rounds adds 1 new button (up to 9)
      
      let nextBtnCount = buttonCount;
      if (level % 2 === 0 && buttonCount < 9) {
          nextBtnCount++;
          setButtonCount(nextBtnCount);
          speakText("Daha fazla buton!");
      }

      setLevel(l => l + 1);

      // Add random step based on CURRENT button count
      const nextNum = Math.floor(Math.random() * nextBtnCount);
      const nextSeq = [...sequence, nextNum];
      
      setSequence(nextSeq);
      setUserStep(0);
      
      // Play new sequence
      playSequence(nextSeq);
    }, 1000);
  };

  // Dynamic Grid Class
  const getGridClass = () => {
    if (buttonCount <= 2) return 'grid-cols-2';
    if (buttonCount <= 4) return 'grid-cols-2';
    if (buttonCount <= 6) return 'grid-cols-3';
    return 'grid-cols-3';
  };

  return (
    <div className="max-w-xl mx-auto p-4 flex flex-col h-full">
       <div className="flex justify-between items-center mb-6">
         <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 rounded-full p-2 text-2xl">🔙</button>
         <div className="text-xl font-bold text-fun-600">Seviye: {level}</div>
      </div>

      <h2 className="text-3xl font-bold text-center text-fun-800 mb-2">Sırayı Hatırla</h2>
      <p className="text-center text-xl font-medium text-gray-500 mb-8 h-8">{message}</p>

      {gameState === 'START' || gameState === 'GAME_OVER' ? (
        <div className="flex-grow flex flex-col items-center justify-center">
            {gameState === 'GAME_OVER' && (
                <div className="text-5xl mb-4 animate-bounce">💥</div>
            )}
            <button 
                onClick={startGame}
                className="bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-xl hover:scale-105 transition-transform"
            >
                {gameState === 'START' ? 'OYUNA BAŞLA ▶️' : 'TEKRAR OYNA 🔄'}
            </button>
        </div>
      ) : (
        <div className={`grid ${getGridClass()} gap-4 flex-grow content-center justify-items-center transition-all duration-500`}>
          {Array.from({ length: buttonCount }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => handleBtnClick(idx)}
              className={`
                w-full aspect-square rounded-3xl transition-all duration-150 transform
                ${activeBtn === idx ? `${BUTTON_CONFIGS[idx].active} scale-95 ring-4 ring-white` : BUTTON_CONFIGS[idx].color}
                ${activeBtn === idx ? BUTTON_CONFIGS[idx].shadow : 'shadow-lg'}
                ${gameState === 'WATCH' ? 'cursor-not-allowed opacity-90' : 'cursor-pointer hover:opacity-90 active:scale-95'}
              `}
              style={{ maxWidth: '160px' }}
            />
          ))}
        </div>
      )}
      
      {/* Simple Instruction */}
      <div className="text-center mt-6 text-gray-400 text-sm">
          {buttonCount < 9 ? "Doğru bildikçe zorlaşacak!" : "Maksimum zorluk!"}
      </div>
    </div>
  );
};
