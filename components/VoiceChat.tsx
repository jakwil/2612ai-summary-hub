
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Mic, MicOff, Send, MessageCircle, Volume2, Info } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SummaryItem } from '../types';

interface VoiceChatProps {
  summaries: SummaryItem[];
  onClose: () => void;
}

const VoiceChat: React.FC<VoiceChatProps> = ({ summaries, onClose }) => {
  const [isLive, setIsLive] = useState(false);
  const [transcript, setTranscript] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
  
  const nextStartTimeRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);

  const summariesContext = summaries.map(s => `- ${s.title} (${s.type}): ${s.url}`).join('\n');

  const decodeBase64 = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const encodePCM = (data: Float32Array) => {
    const int16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) {
      int16[i] = data[i] * 32768;
    }
    let binary = '';
    const bytes = new Uint8Array(int16.buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const startLiveSession = async () => {
    try {
      setStatus('connecting');
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `You are an expert AI Assistant for "2612 Summary". 
          You have access to the following documents and links that the user has added:
          ${summariesContext}
          
          Respond in a helpful, concise, and professional manner. You can speak about the topics, summarize them, or guide users to the links. 
          Use the same language as the user (Thai or English).`,
        },
        callbacks: {
          onopen: () => {
            setStatus('listening');
            setIsLive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const base64 = encodePCM(inputData);
              sessionPromise.then(s => {
                s.sendRealtimeInput({ media: { data: base64, mimeType: 'audio/pcm;rate=16000' } });
              });
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setStatus('speaking');
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const buffer = await decodeAudioData(decodeBase64(audioData), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setStatus('listening');
              };
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Gemini Live error:', e);
            setStatus('error');
          },
          onclose: () => {
            setIsLive(false);
            setStatus('idle');
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const stopLiveSession = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    setIsLive(false);
    setStatus('idle');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="bg-slate-800 px-6 py-4 flex justify-between items-center border-b border-slate-700">
          <div className="flex items-center gap-2">
            <MessageCircle className="text-blue-500" />
            <h3 className="font-bold">Smart Assistant</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-10 flex flex-col items-center gap-8 text-center">
          <div className="relative">
            <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${
              status === 'connecting' ? 'bg-amber-500 animate-pulse' :
              status === 'listening' ? 'bg-blue-600 animate-bounce' :
              status === 'speaking' ? 'bg-purple-600 scale-110' :
              status === 'error' ? 'bg-red-600' : 'bg-slate-800'
            }`}>
              {status === 'speaking' ? <Volume2 size={48} className="text-white" /> : 
               isLive ? <Mic size={48} className="text-white" /> : <MicOff size={48} className="text-slate-500" />}
            </div>
            {isLive && (
              <div className="absolute inset-[-10px] border-4 border-blue-500/30 rounded-full animate-ping" />
            )}
          </div>

          <div className="space-y-2">
            <h4 className="text-xl font-bold text-white">
              {status === 'idle' && "Start Voice Conversation"}
              {status === 'connecting' && "Connecting to Gemini..."}
              {status === 'listening' && "I'm Listening..."}
              {status === 'speaking' && "Assistant is Talking..."}
              {status === 'error' && "Connection Error"}
            </h4>
            <p className="text-slate-400 max-w-xs mx-auto text-sm">
              Ask me about the {summaries.length} summaries you've added to this hub.
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full">
            {!isLive ? (
              <button
                onClick={startLiveSession}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-900/40"
              >
                <Mic size={20} /> Start Talking
              </button>
            ) : (
              <button
                onClick={stopLiveSession}
                className="w-full bg-red-600/20 hover:bg-red-600 text-red-500 hover:text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all border border-red-500/30"
              >
                <X size={20} /> End Conversation
              </button>
            )}
            
            <div className="flex items-start gap-2 text-left bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <Info size={16} className="text-slate-400 mt-1 shrink-0" />
              <p className="text-xs text-slate-500 leading-relaxed">
                This AI is trained on your current collection titles and links. It uses real-time audio for a natural conversation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceChat;
