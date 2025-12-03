import React, { useState, useEffect, useCallback } from 'react';
import { EMOJI_POOL } from '../constants';
import { LogicQuestion, GameView } from '../types';
import { speakText } from '../services/geminiService';

interface Props {
  onBack: () => void;
  addScore: (points: number) => void;
}

export const LogicGame: React.FC<Props> = ({ onBack, addScore }) => {
  const [question, setQuestion] = useState<LogicQuestion | null>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [streak, setStreak] = useState(0);

  const generateQuestion = useCallback(() => {
    // 1. Select 3 random symbols
    const shuffledEmojis = [...EMOJI_POOL].sort(() => 0.5 - Math.random());
    const symbols = shuffledEmojis.slice(0, 3);

    // 2. Assign unique numbers 1-9
    const shuffledNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => 0.5 - Math.random());
    const values = shuffledNumbers.slice(0, 3);
    
    // Map: Sym[0]->Val[0], etc.
    const getVal = (symIndex: number) => values[symIndex];

    // 3. Create Clues (Visual Patterns)
    // Clue 1: Sym0 Sym1 Sym2
    const clues = [
      { sequence: [symbols[0], symbols[1], symbols[2]], numbers: [getVal(0), getVal(1), getVal(2)] },
      { sequence: [symbols[1], symbols[0], symbols[2]], numbers: [getVal(1), getVal(0), getVal(2)] },
      { sequence: [symbols[2], symbols[1], symbols[0]], numbers: [getVal(2), getVal(1), getVal(0)] }
    ].sort(() => 0.5 - Math.random()).slice(0, 3); // Randomize clue order

    // 4. Create Question: Random permutation
    const qPermutationIndices = [0, 1, 2].sort(() => 0.5 - Math.random());
    const questionSequence = qPermutationIndices.map(i => symbols[i]);
    const correctNumbers = qPermutationIndices.map(i => getVal(i));
    const correctAnswer = correctNumbers.join(' ');

    // 5. Options
    const options = new Set<string>();
    options.add(correctAnswer);
    
    while (options.size < 3) {
       const fakeNums = [...correctNumbers].sort(() => 0.5 - Math.random());
       options.add(fakeNums.join(' '));
    }

    setQuestion({
      symbols,
      values,
      clues,
      questionSequence,
      options: Array.from(options).sort(),
      correctAnswer
    });
    setFeedback("");
  }, []);

  useEffect(() => {
    generateQuestion();
  }, [generateQuestion]);

  const handleAnswer = (ans: string) => {
    if (!question) return;

    if (ans === question.correctAnswer) {
      setFeedback("Harika! Doğru cevap!");
      speakText("Harika! Doğru cevap!");
      addScore(10);
      setStreak(s => s + 1);
      setTimeout(generateQuestion, 1500);
    } else {
      setFeedback("Biraz daha dikkatli bak. Tekrar dene!");
      speakText("Tekrar dene!");
      setStreak(0);
    }
  };

  if (!question) return <div className="p-10 text-center animate-pulse">Yükleniyor...</div>;

  return (
    <div className="max-w-2xl mx-auto p-4 flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
         <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 rounded-full p-2 text-2xl">🔙</button>
         <div className="text-xl font-bold text-fun-600">Seri: {streak} 🔥</div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-xl mb-6">
        <h2 className="text-2xl font-bold text-center mb-4 text-fun-800">Şifreyi Çöz!</h2>
        <div className="space-y-4">
          {question.clues.map((clue, idx) => (
            <div key={idx} className="flex justify-between items-center bg-fun-100 p-3 rounded-xl">
              <div className="text-3xl tracking-widest">{clue.sequence.join(' ')}</div>
              <div className="text-3xl font-mono font-bold text-fun-600 tracking-widest">
                {clue.numbers.join(' ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-8 shadow-2xl text-white">
        <div className="text-center mb-6">
          <p className="opacity-80 mb-2">Bu semboller hangi sayılar?</p>
          <div className="text-5xl tracking-widest bg-white/20 inline-block px-8 py-4 rounded-2xl">
            {question.questionSequence.join(' ')}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
           {question.options.map(opt => (
             <button
               key={opt}
               onClick={() => handleAnswer(opt)}
               className="bg-white text-indigo-600 font-bold text-2xl py-4 rounded-xl hover:bg-yellow-300 hover:scale-105 hover:text-indigo-800 transition-all shadow-lg"
             >
               {opt}
             </button>
           ))}
        </div>
        {feedback && (
          <div className="mt-4 text-center text-xl font-bold bg-black/20 p-2 rounded-lg animate-bounce">
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
};
