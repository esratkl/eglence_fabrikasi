import { GoogleGenAI, Modality } from "@google/genai";
import { MODEL_IMAGE_GEN, MODEL_TTS } from "../constants";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Image Generation ---
export const generateCharacterImage = async (prompt: string): Promise<string> => {
  const ai = getAI();
  const fullPrompt = `Cute cartoon style ${prompt}, yuvarlak hatlar, çocuk dostu, parlak renkler, basit yüz ifadeleri, Disney/Pixar hissiyatlı. White background.`;
  
  const response = await ai.models.generateContent({
    model: MODEL_IMAGE_GEN,
    contents: {
      parts: [{ text: fullPrompt }],
    },
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

// --- Image Editing ---
export const editCharacterImage = async (base64Image: string, instruction: string): Promise<string> => {
  const ai = getAI();
  // Remove prefix if present for API
  const cleanBase64 = base64Image.split(',')[1] || base64Image;

  const response = await ai.models.generateContent({
    model: MODEL_IMAGE_GEN,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/png',
            data: cleanBase64
          }
        },
        { text: `Edit this image: ${instruction}. Keep the style cute and cartoonish.` }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No edited image generated");
};

// --- TTS ---
export const speakText = async (text: string): Promise<void> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const audioBuffer = await audioCtx.decodeAudioData(bytes.buffer);
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    source.start();

  } catch (error) {
    console.error("TTS Error:", error);
  }
};
