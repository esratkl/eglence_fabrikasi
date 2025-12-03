import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SYSTEM_INSTRUCTION_LIVE, MODEL_LIVE } from '../constants';

// PCM Audio helpers
function floatTo16BitPCM(input: Float32Array) {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return output.buffer;
}

function base64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export const useLiveAudio = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isTalking, setIsTalking] = useState(false); // Model is outputting audio
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingRef = useRef(false);

  // Play from queue to avoid gaps
  const playQueue = useCallback(() => {
    if (!audioContextRef.current || audioQueueRef.current.length === 0 || isPlayingRef.current) return;
    
    // Simple playback logic, can be enhanced for gapless streaming
    // For this demo, we just play chunks as they come but ensure sequence
    const buffer = audioQueueRef.current.shift();
    if (buffer) {
        isPlayingRef.current = true;
        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContextRef.current.destination);
        
        // Schedule
        const currentTime = audioContextRef.current.currentTime;
        const start = Math.max(currentTime, nextStartTimeRef.current);
        source.start(start);
        nextStartTimeRef.current = start + buffer.duration;

        source.onended = () => {
             isPlayingRef.current = false;
             // Check if queue has more
             if(audioQueueRef.current.length > 0) {
                 playQueue();
             } else {
                 setIsTalking(false);
             }
        };
        setIsTalking(true);
    }
  }, []);


  const connect = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio Contexts
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true
      }});

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: MODEL_LIVE,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: SYSTEM_INSTRUCTION_LIVE,
          speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          }
        },
        callbacks: {
          onopen: () => {
            console.log("Live API Connected");
            setIsConnected(true);
            nextStartTimeRef.current = audioContextRef.current?.currentTime || 0;

            // Setup Input Stream
            const inputCtx = new AudioContext({ sampleRate: 16000 });
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcm16 = floatTo16BitPCM(inputData);
              const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16)));
              
              sessionPromise.then(session => {
                  session.sendRealtimeInput({
                      media: {
                          mimeType: "audio/pcm;rate=16000",
                          data: base64
                      }
                  });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
            
            inputSourceRef.current = source as any; // Type casting for simplicity in demo
            processorRef.current = processor;
          },
          onmessage: async (msg: LiveServerMessage) => {
             // Handle Audio Output
             const data = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (data && audioContextRef.current) {
                 const bytes = base64ToUint8Array(data);
                 
                 // Decode
                 const dataInt16 = new Int16Array(bytes.buffer);
                 const buffer = audioContextRef.current.createBuffer(1, dataInt16.length, 24000);
                 const channelData = buffer.getChannelData(0);
                 for (let i = 0; i < dataInt16.length; i++) {
                     channelData[i] = dataInt16[i] / 32768.0;
                 }
                 
                 audioQueueRef.current.push(buffer);
                 if (!isPlayingRef.current) {
                     playQueue();
                 }
             }

             if (msg.serverContent?.interrupted) {
                 audioQueueRef.current = [];
                 setIsTalking(false);
                 nextStartTimeRef.current = 0;
             }
          },
          onclose: () => {
            setIsConnected(false);
            setIsTalking(false);
          },
          onerror: (e) => {
            console.error("Live API Error", e);
            setIsConnected(false);
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error("Connection Failed", e);
      setIsConnected(false);
    }
  };

  const disconnect = () => {
    if (sessionRef.current) {
        sessionRef.current.then((s: any) => s.close());
    }
    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current = null;
    }
    if (inputSourceRef.current) {
        inputSourceRef.current.disconnect();
        inputSourceRef.current = null;
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    setIsConnected(false);
    setIsTalking(false);
  };

  return { isConnected, isTalking, connect, disconnect };
};
