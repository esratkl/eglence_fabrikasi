import React from 'react';
import { useLiveAudio } from '../hooks/useLiveAudio';

export const VoiceWidget: React.FC = () => {
  const { isConnected, isTalking, connect, disconnect } = useLiveAudio();

  const toggleVoice = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-2">
      {isConnected && (
        <div className="bg-white/80 backdrop-blur text-sm px-3 py-1 rounded-full shadow-lg mb-2 animate-bounce">
           {isTalking ? "Konuşuyor..." : "Dinliyor..."}
        </div>
      )}
      <button
        onClick={toggleVoice}
        className={`w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-105 active:scale-95 ${
          isConnected 
            ? 'bg-red-500 hover:bg-red-600 animate-pulse ring-4 ring-red-200' 
            : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600'
        }`}
        title="Sesli Modu Aç/Kapa"
      >
        {isConnected ? (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </button>
    </div>
  );
};
