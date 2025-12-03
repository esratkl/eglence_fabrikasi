import React, { useState, useEffect } from 'react';
import { Character, MemoryCard } from '../types';
import { EMOJI_POOL } from '../constants';
import { speakText } from '../services/geminiService';

interface Props {
  onBack: () => void;
  userCharacters: Character[];
  addScore: (pts: number) => void;
}

export const MemoryGame: React.FC<Props> = ({ onBack, userCharacters, addScore }) => {
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    startNewGame(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewGame = (lvl: number) => {
    // Level 1 = 2 pairs (4 cards)
    // Level 2 = 3 pairs (6 cards)
    // Level 3 = 4 pairs (8 cards)
    const pairCount = lvl + 1;
    
    let items: { content: string, isImage: boolean }[] = [];
    
    // Use user characters if available (up to half the pairs)
    const charCount = Math.min(Math.floor(pairCount / 2), userCharacters.length);
    const emojiCount = pairCount - charCount;

    // Pick random characters
    if (charCount > 0) {
       const userPicks = [...userCharacters].sort(() => 0.5 - Math.random()).slice(0, charCount);
       userPicks.forEach(c => items.push({ content: c.imageUrl, isImage: true }));
    }

    // Pick random emojis
    const randomEmojis = [...EMOJI_POOL].sort(() => 0.5 - Math.random()).slice(0, emojiCount);
    randomEmojis.forEach(e => items.push({ content: e, isImage: false }));

    // Duplicate for pairs
    const deckItems = [...items, ...items];
    
    // Shuffle
    const newCards: MemoryCard[] = deckItems
      .sort(() => 0.5 - Math.random())
      .map((item, index) => ({
        id: `card-${index}`,
        content: item.content,
        isImage: item.isImage,
        isFlipped: false,
        isMatched: false
      }));
    
    setCards(newCards);
    setFlippedIds([]);
    setIsProcessing(false);
  };

  const handleCardClick = (id: string) => {
    if (isProcessing) return;
    const clickedCard = cards.find(c => c.id === id);
    if (!clickedCard || clickedCard.isMatched || clickedCard.isFlipped) return;

    // Flip logic
    setCards(prev => prev.map(c => c.id === id ? { ...c, isFlipped: true } : c));
    
    const newFlipped = [...flippedIds, id];
    setFlippedIds(newFlipped);

    if (newFlipped.length === 2) {
      setIsProcessing(true);
      checkForMatch(newFlipped[0], newFlipped[1]);
    }
  };

  const checkForMatch = (id1: string, id2: string) => {
    const card1 = cards.find(c => c.id === id1);
    const card2 = cards.find(c => c.id === id2);

    if (card1 && card2 && card1.content === card2.content) {
      // Match!
      speakText("Eşleşti!");
      addScore(10 * level);
      setTimeout(() => {
        setCards(prev => prev.map(c => 
          (c.id === id1 || c.id === id2) ? { ...c, isMatched: true, isFlipped: true } : c
        ));
        setFlippedIds([]);
        setIsProcessing(false);
      }, 1000);
    } else {
      // No match
      setTimeout(() => {
        setCards(prev => prev.map(c => 
          (c.id === id1 || c.id === id2) ? { ...c, isFlipped: false } : c
        ));
        setFlippedIds([]);
        setIsProcessing(false);
      }, 1000);
    }
  };

  const handleNextLevel = () => {
      const nextLvl = level + 1;
      setLevel(nextLvl);
      startNewGame(nextLvl);
  };

  const handleRestart = () => {
      setLevel(1);
      startNewGame(1);
  };

  const isWin = cards.length > 0 && cards.every(c => c.isMatched);

  // Dynamic grid layout based on card count
  const getGridClass = () => {
      const count = cards.length;
      if (count <= 4) return 'grid-cols-2 max-w-sm';
      if (count <= 6) return 'grid-cols-3 max-w-md';
      if (count <= 8) return 'grid-cols-4 max-w-lg'; 
      if (count <= 12) return 'grid-cols-3 max-w-lg';
      if (count <= 16) return 'grid-cols-4 max-w-xl';
      return 'grid-cols-4 max-w-2xl';
  };

  return (
    <div className="w-full h-full flex flex-col items-center p-4">
      <div className="w-full max-w-2xl flex justify-between items-center mb-4">
         <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 rounded-full p-2 text-2xl">🔙</button>
         <div className="flex flex-col items-end">
            <h2 className="text-2xl font-bold text-fun-800">Hafıza Oyunu</h2>
            <span className="text-fun-600 font-bold bg-white px-3 py-1 rounded-full shadow-sm">Seviye {level}</span>
         </div>
      </div>

      {isWin && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
           <div className="bg-white p-8 rounded-[2rem] text-center animate-bounce shadow-2xl max-w-xs sm:max-w-sm mx-4">
              <h3 className="text-4xl font-bold text-fun-500 mb-2">Harika! 🎉</h3>
              <p className="text-gray-500 mb-6 font-medium">Tüm kartları eşleştirdin!</p>
              
              <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleNextLevel}
                    className="bg-gradient-to-r from-green-400 to-green-600 text-white px-8 py-4 rounded-2xl font-bold text-xl hover:scale-105 transition-transform shadow-lg border-b-4 border-green-700"
                  >
                    Sonraki Seviye ➡️
                  </button>
                  <button 
                    onClick={handleRestart}
                    className="bg-yellow-400 text-white px-6 py-2 rounded-xl font-bold hover:bg-yellow-500"
                  >
                    Başa Dön 🔄
                  </button>
              </div>
           </div>
        </div>
      )}

      <div className={`grid ${getGridClass()} gap-3 w-full transition-all duration-500 content-center flex-grow`}>
        {cards.map(card => (
          <div 
            key={card.id}
            onClick={() => handleCardClick(card.id)}
            className="relative w-full aspect-square cursor-pointer"
            style={{ perspective: '1000px' }}
          >
             <div 
               className="w-full h-full transition-transform duration-500"
               style={{ 
                 transformStyle: 'preserve-3d', 
                 transform: card.isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' 
               }}
             >
                {/* Front Face (Question Mark) */}
                <div 
                  className="absolute inset-0 bg-gradient-to-br from-fun-400 to-fun-600 rounded-2xl flex items-center justify-center shadow-md border-b-4 border-r-4 border-black/10 hover:brightness-110"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                    <span className="text-4xl text-white opacity-50 font-bold">?</span>
                </div>

                {/* Back Face (Content) */}
                <div 
                  className="absolute inset-0 bg-white rounded-2xl flex items-center justify-center shadow-md border-4 border-fun-200"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                   {card.isImage ? (
                      <img src={card.content} alt="img" className="w-full h-full object-cover rounded-lg" />
                   ) : (
                      <span className="text-5xl filter drop-shadow-sm">{card.content}</span>
                   )}
                </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};