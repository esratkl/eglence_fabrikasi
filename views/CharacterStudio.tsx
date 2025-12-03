import React, { useState } from 'react';
import { Character } from '../types';
import { generateCharacterImage, editCharacterImage } from '../services/geminiService';

interface Props {
  onBack: () => void;
  onSave: (char: Character) => void;
  characters: Character[];
  onDelete: (id: string) => void;
}

export const CharacterStudio: React.FC<Props> = ({ onBack, onSave, characters, onDelete }) => {
  const [prompt, setPrompt] = useState("");
  const [charName, setCharName] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [editMode, setEditMode] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setEditMode(false);
    setSelectedChar(null);
    try {
      const b64 = await generateCharacterImage(prompt);
      setGeneratedImage(b64);
    } catch (e) {
      alert("Hata oluştu. Lütfen tekrar dene.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    if(!selectedChar || !editPrompt.trim()) return;
    setLoading(true);
    try {
        const b64 = await editCharacterImage(selectedChar.imageUrl, editPrompt);
        setGeneratedImage(b64); 
        setEditMode(true); 
    } catch(e) {
        alert("Düzenleme hatası.");
    } finally {
        setLoading(false);
    }
  }

  const handleSave = () => {
    // If in edit mode, use the name input (or default to existing name)
    // If in create mode, use the name input
    const finalName = charName.trim() || (selectedChar ? selectedChar.name : "");

    if (generatedImage && finalName) {
      const newChar: Character = {
        id: Date.now().toString(),
        name: finalName,
        imageUrl: generatedImage,
        description: editMode ? editPrompt : prompt
      };
      onSave(newChar);
      resetForm();
    }
  };

  const resetForm = () => {
      setGeneratedImage(null);
      setPrompt("");
      setCharName("");
      setEditMode(false);
      setEditPrompt("");
      setSelectedChar(null);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 h-full overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
         <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 rounded-full p-2 text-2xl">🔙</button>
         <h2 className="text-2xl font-bold text-fun-800">Karakter Atölyesi</h2>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-xl mb-8">
        <h3 className="text-lg font-bold mb-4 text-fun-600">
             {selectedChar ? `"${selectedChar.name}" Düzenle` : "Yeni Karakter Tasarla"}
        </h3>
        
        {selectedChar ? (
            // Edit Mode
            <div className="flex flex-col gap-3 mb-4">
                <p className="text-sm text-gray-500">Mevcut karakter üzerinde değişiklik yap:</p>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={editPrompt}
                        onChange={(e) => setEditPrompt(e.target.value)}
                        placeholder="Ör: 'Gözlük ekle', 'Mavi yap'..."
                        className="flex-grow border-2 border-fun-200 rounded-xl px-4 py-2 focus:outline-none focus:border-fun-500"
                    />
                    <button 
                        onClick={handleEdit}
                        disabled={loading}
                        className="bg-purple-500 text-white px-4 py-2 rounded-xl font-bold disabled:opacity-50"
                    >
                        {loading ? "..." : "Değiştir"}
                    </button>
                </div>
                 <button 
                    onClick={resetForm}
                    className="text-gray-500 underline text-sm mt-2 self-start"
                >
                    Yeni Karakter Oluşturmaya Dön
                </button>
            </div>
        ) : (
            // Create Mode (Separate Inputs)
            <div className="flex flex-col gap-4 mb-4">
                <div>
                     <label className="block text-gray-700 font-bold mb-1 ml-1">Karakterin Adı</label>
                     <input 
                        type="text" 
                        value={charName}
                        onChange={(e) => setCharName(e.target.value)}
                        placeholder="Ör: Pofuduk"
                        className="w-full border-2 border-fun-200 rounded-xl px-4 py-2 focus:outline-none focus:border-fun-500"
                    />
                </div>
                <div>
                     <label className="block text-gray-700 font-bold mb-1 ml-1">Nasıl Görünsün?</label>
                     <textarea 
                        rows={2}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Ör: Uçan pembe bir fil, şapka takan kedi..."
                        className="w-full border-2 border-fun-200 rounded-xl px-4 py-2 focus:outline-none focus:border-fun-500 resize-none"
                    />
                </div>
                <button 
                    onClick={handleGenerate}
                    disabled={loading || !prompt.trim()}
                    className="w-full bg-fun-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-fun-600 disabled:opacity-50 transition-colors shadow-lg mt-2"
                >
                    {loading ? "Sihirli Fırça Çalışıyor..." : "Karakteri Oluştur ✨"}
                </button>
            </div>
        )}

        {(generatedImage || selectedChar) && (
          <div className="flex flex-col items-center gap-4 bg-fun-100 p-4 rounded-2xl border-2 border-fun-200 border-dashed mt-6">
            <div className="relative group">
                <img 
                    src={generatedImage || selectedChar!.imageUrl} 
                    alt="Preview" 
                    className="w-64 h-64 object-cover rounded-2xl shadow-lg bg-white" 
                />
                {loading && <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-2xl"><span className="text-2xl animate-bounce">🎨</span></div>}
            </div>

            {/* Save Button for New Character */}
            {!selectedChar && generatedImage && (
                 <button 
                    onClick={handleSave} 
                    disabled={!charName.trim()}
                    className={`
                        px-8 py-3 rounded-xl font-bold text-lg shadow-md transition-all
                        ${charName.trim() ? 'bg-green-500 hover:bg-green-600 text-white hover:scale-105' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}
                    `}
                 >
                    {charName.trim() ? "Karakteri Kaydet ✅" : "Lütfen İsim Girin ☝️"}
                 </button>
            )}
            
            {/* Save Button for Edit */}
            {selectedChar && generatedImage && (
                 <div className="flex flex-col items-center gap-2 w-full">
                     <p className="text-sm text-gray-600">Yeni haliyle kaydetmek istiyor musun?</p>
                     <div className="flex gap-2">
                        <input 
                            type="text" 
                            value={charName}
                            onChange={(e) => setCharName(e.target.value)}
                            placeholder={selectedChar.name}
                            className="border rounded px-2 py-1 w-32"
                        />
                        <button onClick={handleSave} className="bg-green-500 text-white px-4 py-1 rounded-lg font-bold">Kaydet</button>
                     </div>
                 </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-20">
        {characters.map(char => (
          <div key={char.id} className="bg-white p-3 rounded-2xl shadow-md relative group">
            <img src={char.imageUrl} alt={char.name} className="w-full aspect-square object-cover rounded-xl mb-2 bg-gray-50" />
            <h4 className="font-bold text-center text-gray-700 truncate">{char.name}</h4>
            
            <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                    onClick={() => { 
                        setSelectedChar(char); 
                        setGeneratedImage(null); 
                        setEditPrompt(""); 
                        setCharName(char.name); 
                    }}
                    className="bg-blue-500 text-white p-1 rounded-full shadow hover:bg-blue-600 text-xs w-8 h-8"
                    title="Düzenle"
                >
                    ✏️
                </button>
                <button 
                    onClick={() => onDelete(char.id)}
                    className="bg-red-500 text-white p-1 rounded-full shadow hover:bg-red-600 text-xs w-8 h-8"
                    title="Sil"
                >
                    🗑️
                </button>
            </div>
          </div>
        ))}
        {characters.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-10 border-2 border-dashed border-gray-200 rounded-xl">
                Henüz karakterin yok.<br/>Yukarıdan hayal et ve oluştur!
            </div>
        )}
      </div>
    </div>
  );
};