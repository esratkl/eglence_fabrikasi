import React, { useState } from 'react';
import { GameView, Character } from './types';
import { LogicGame } from './views/LogicGame';
import { MemoryGame } from './views/MemoryGame';
import { CharacterStudio } from './views/CharacterStudio';
import { JumpingGame } from './views/JumpingGame';
import { SimonGame } from './views/SimonGame';
import { VoiceWidget } from './components/VoiceWidget';

const App: React.FC = () => {
  const [view, setView] = useState<GameView>(GameView.MENU);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [score, setScore] = useState(0);

  const addScore = (points: number) => setScore(s => s + points);

  const renderContent = () => {
    switch (view) {
      case GameView.LOGIC:
        return <LogicGame onBack={() => setView(GameView.MENU)} addScore={addScore} />;
      
      case GameView.MEMORY:
        return <MemoryGame onBack={() => setView(GameView.MENU)} userCharacters={characters} addScore={addScore} />;
      
      case GameView.JUMPING:
        return <JumpingGame onBack={() => setView(GameView.MENU)} userCharacters={characters} addScore={addScore} />;

      case GameView.SIMON:
        return <SimonGame onBack={() => setView(GameView.MENU)} addScore={addScore} />;

      case GameView.CHAR_CREATOR:
      case GameView.CHAR_LIST:
        return (
          <CharacterStudio 
            onBack={() => setView(GameView.MENU)} 
            characters={characters}
            onSave={(char) => setCharacters(prev => [...prev, char])}
            onDelete={(id) => setCharacters(prev => prev.filter(c => c.id !== id))}
          />
        );

      default:
        return (
          <div className="flex flex-col items-center justify-center h-full p-6 space-y-6 max-w-md mx-auto">
             <div className="text-center mb-4">
                 <h1 className="text-4xl font-extrabold text-fun-600 mb-2 drop-shadow-sm">Eğlence<br/>Fabrikası</h1>
                 <p className="text-gray-500 font-medium">Toplam Puan: <span className="text-fun-500 text-xl">{score}</span></p>
             </div>

             <button 
               onClick={() => setView(GameView.LOGIC)}
               className="w-full bg-gradient-to-r from-orange-400 to-red-500 text-white p-5 rounded-3xl shadow-lg hover:scale-105 transition-transform flex items-center gap-4 group"
             >
                <span className="text-4xl group-hover:rotate-12 transition-transform">🦁</span>
                <div className="text-left">
                    <div className="text-2xl font-bold">Şifre Çöz</div>
                    <div className="text-white/80 text-sm">Sembolleri sayıya çevir!</div>
                </div>
             </button>

             <button 
               onClick={() => setView(GameView.MEMORY)}
               className="w-full bg-gradient-to-r from-teal-400 to-blue-500 text-white p-5 rounded-3xl shadow-lg hover:scale-105 transition-transform flex items-center gap-4 group"
             >
                <span className="text-4xl group-hover:rotate-12 transition-transform">🃏</span>
                <div className="text-left">
                    <div className="text-2xl font-bold">Hafıza Kartları</div>
                    <div className="text-white/80 text-sm">Kartları eşleştir!</div>
                </div>
             </button>

             <button 
               onClick={() => setView(GameView.JUMPING)}
               className="w-full bg-gradient-to-r from-green-400 to-lime-500 text-white p-5 rounded-3xl shadow-lg hover:scale-105 transition-transform flex items-center gap-4 group"
             >
                <span className="text-4xl group-hover:rotate-12 transition-transform">🏃</span>
                <div className="text-left">
                    <div className="text-2xl font-bold">Zıplama Oyunu</div>
                    <div className="text-white/80 text-sm">Engellerden kaç, rekor kır!</div>
                </div>
             </button>

             <button 
               onClick={() => setView(GameView.SIMON)}
               className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white p-5 rounded-3xl shadow-lg hover:scale-105 transition-transform flex items-center gap-4 group"
             >
                <span className="text-4xl group-hover:rotate-12 transition-transform">🌀</span>
                <div className="text-left">
                    <div className="text-2xl font-bold">Sırayı Hatırla</div>
                    <div className="text-white/80 text-sm">Işıkları takip et!</div>
                </div>
             </button>

             <button 
               onClick={() => setView(GameView.CHAR_CREATOR)}
               className="w-full bg-gradient-to-r from-purple-400 to-pink-500 text-white p-5 rounded-3xl shadow-lg hover:scale-105 transition-transform flex items-center gap-4 group"
             >
                <span className="text-4xl group-hover:rotate-12 transition-transform">🎨</span>
                <div className="text-left">
                    <div className="text-2xl font-bold">Karakter Yap</div>
                    <div className="text-white/80 text-sm">Kendi kahramanını tasarla</div>
                </div>
             </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-fun-100 font-sans text-gray-800 overflow-hidden relative">
       {/* Background Decoration */}
       <div className="absolute top-0 left-0 w-64 h-64 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 -translate-x-1/2 -translate-y-1/2"></div>
       <div className="absolute bottom-0 right-0 w-64 h-64 bg-yellow-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 translate-x-1/2 translate-y-1/2"></div>

       <main className="relative z-10 h-screen overflow-y-auto">
         {renderContent()}
       </main>
       
       <VoiceWidget />
    </div>
  );
};

export default App;