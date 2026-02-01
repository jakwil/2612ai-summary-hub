
import React, { useState, useRef, useEffect } from 'react';
import { X, Mic, MicOff, Send, MessageSquare, Volume2, Bot, Database, BrainCircuit, Loader2, Globe, ExternalLink } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { ChatMessage, AIKnowledgeItem } from '../types';

interface AIChatbotProps {
  aiKnowledge: AIKnowledgeItem[];
  onClose: () => void;
}

const AIChatbot: React.FC<AIChatbotProps> = ({ aiKnowledge, onClose }) => {
  const [activeMode, setActiveMode] = useState<'text' | 'voice'>('text');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [fetchingRemote, setFetchingRemote] = useState(false);
  
  const [isLive, setIsLive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
  
  const nextStartTimeRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping, fetchingRemote]);

  // Function to render text with clickable links
  const renderContentWithLinks = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);
    
    return parts.map((part, i) => {
      if (part.match(urlRegex)) {
        return (
          <a 
            key={i} 
            href={part} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="inline-flex items-center gap-1 text-blue-400 underline underline-offset-4 decoration-blue-500/50 hover:text-blue-300 transition-colors break-all font-bold"
          >
            {part} <ExternalLink size={12} className="shrink-0" />
          </a>
        );
      }
      return part;
    });
  };

  // Function to fetch content from Google Docs or other public URLs
  const fetchRemoteContent = async (url: string): Promise<string> => {
    try {
      let fetchUrl = url;
      if (url.includes('docs.google.com/document/d/')) {
        const docId = url.match(/\/d\/(.+?)\//)?.[1];
        if (docId) fetchUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;
      }
      
      const response = await fetch(fetchUrl);
      if (!response.ok) throw new Error("Failed to fetch");
      return await response.text();
    } catch (e) {
      console.error("Remote fetch error:", e);
      return `[ไม่สามารถดึงข้อมูลจากลิ้งก์: ${url} ได้ กรุณาตรวจสอบว่าแชร์ไฟล์เป็น Public หรือยัง]`;
    }
  };

  const buildSystemInstruction = async (): Promise<string> => {
    setFetchingRemote(true);
    const knowledgeParts = [];

    for (const k of aiKnowledge) {
      if (k.type === 'text') knowledgeParts.push(k.textContext);
      else if (k.type === 'remote_doc' && k.sourceUrl) {
        const content = await fetchRemoteContent(k.sourceUrl);
        knowledgeParts.push(`ข้อมูลจากลิ้งก์ภายนอก (${k.sourceUrl}):\n${content}`);
      }
    }

    setFetchingRemote(false);
    return `คุณคือ "2612 Knowledge Assistant" ผู้ช่วยอัจฉริยะที่จะตอบคำถามโดยอ้างอิงจากคลังความรู้ต่อไปนี้:
    
    ${knowledgeParts.join('\n\n')}
    
    กฎการตอบ:
    1. ตอบเป็นภาษาไทยที่สุภาพ กระชับ เป็นกันเอง
    2. หากมีลิงก์ที่เกี่ยวข้อง ให้แสดงลิงก์เต็มรูปแบบ (https://...) เพื่อให้ระบบแปลงเป็นปุ่มกดได้
    3. หากข้อมูลไม่อยู่ในคลังความรู้ ให้ตอบว่า "ขออภัยครับ ข้อมูลส่วนนี้ยังไม่ได้ถูกบรรจุไว้ในคลังความรู้ของผม"
    4. ห้ามเมคข้อมูลขึ้นมาเองนอกเหนือจากที่ให้ไว้`;
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isTyping) return;

    const userMsg: ChatMessage = { role: 'user', content: inputText, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = inputText;
    setInputText('');
    setIsTyping(true);

    try {
      const instruction = await buildSystemInstruction();
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const parts: any[] = [{ text: `คำถามของผู้ใช้: ${currentInput}` }];
      
      aiKnowledge.filter(k => k.type === 'image' && k.imageContext).forEach(k => {
        const [mime, data] = k.imageContext!.split(';base64,');
        parts.push({ inlineData: { data, mimeType: mime.split(':')[1] } });
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts },
        config: { systemInstruction: instruction }
      });

      setMessages(prev => [...prev, { role: 'assistant', content: response.text || 'ไม่สามารถตอบได้ในขณะนี้', timestamp: Date.now() }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'เกิดข้อผิดพลาดในการประมวลผลข้อมูลขนาดใหญ่จากลิ้งก์ภายนอก', timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  };

  const decodeBase64 = (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
    return buffer;
  };

  const encodePCM = (data: Float32Array) => {
    const int16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
    let binary = '';
    const bytes = new Uint8Array(int16.buffer);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  const startLiveSession = async () => {
    try {
      setVoiceStatus('connecting');
      const instruction = await buildSystemInstruction();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: instruction,
        },
        callbacks: {
          onopen: () => {
            setVoiceStatus('listening'); setIsLive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const base64 = encodePCM(inputData);
              sessionPromise.then(s => s.sendRealtimeInput({ media: { data: base64, mimeType: 'audio/pcm;rate=16000' } }));
            };
            source.connect(processor); processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setVoiceStatus('speaking');
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const buffer = await decodeAudioData(decodeBase64(audioData), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = buffer; source.connect(outputCtx.destination);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setVoiceStatus('listening');
              };
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
          },
          onerror: () => setVoiceStatus('error'),
          onclose: () => { setIsLive(false); setVoiceStatus('idle'); }
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      setVoiceStatus('error');
    }
  };

  const stopLiveSession = () => {
    if (sessionRef.current) { sessionRef.current.close(); sessionRef.current = null; }
    setIsLive(false); setVoiceStatus('idle');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl h-[85vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        
        <div className="bg-slate-800/60 px-8 pt-6 border-b border-slate-700/50">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-500 rounded-2xl flex items-center justify-center shadow-lg"><BrainCircuit className="text-white" size={24} /></div>
              <div>
                <h3 className="font-black text-white text-lg leading-tight uppercase italic tracking-tighter">Knowledge Assistant</h3>
                <p className="text-[9px] text-indigo-400 font-black uppercase tracking-widest mt-0.5">Using AI Vault Intelligence</p>
              </div>
            </div>
            <button onClick={onClose} className="w-10 h-10 flex items-center justify-center hover:bg-slate-700 rounded-full transition-colors text-slate-400"><X size={24} /></button>
          </div>
          <div className="flex gap-8">
            <button onClick={() => setActiveMode('text')} className={`pb-4 px-2 text-[10px] font-black uppercase tracking-[0.3em] transition-all border-b-2 ${activeMode === 'text' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>Text Assistant</button>
            <button onClick={() => setActiveMode('voice')} className={`pb-4 px-2 text-[10px] font-black uppercase tracking-[0.3em] transition-all border-b-2 ${activeMode === 'voice' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>Voice Assistant</button>
          </div>
        </div>

        <div className="flex-grow overflow-hidden relative flex flex-col bg-slate-950/20">
          {activeMode === 'text' ? (
            <>
              <div ref={scrollRef} className="flex-grow overflow-y-auto p-8 space-y-6">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-6 py-12">
                    <div className="w-20 h-20 bg-indigo-500/10 rounded-[2rem] flex items-center justify-center border border-indigo-500/20"><Database className="text-indigo-500" size={32} /></div>
                    <h4 className="text-2xl font-black text-white italic uppercase tracking-tighter">Ready to Consult?</h4>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest max-w-xs mx-auto">แชทถามข้อมูลได้เลย ลิงก์ที่ AI ตอบจะคลิกเปิดได้ทันที</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-5 rounded-[2rem] ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700/50 shadow-sm'}`}>
                      <div className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                        {msg.role === 'assistant' ? renderContentWithLinks(msg.content) : msg.content}
                      </div>
                    </div>
                  </div>
                ))}
                {(isTyping || fetchingRemote) && (
                  <div className="flex justify-start">
                    <div className="bg-slate-800 p-5 rounded-[2rem] rounded-tl-none flex gap-4 items-center">
                      <Loader2 className="animate-spin text-indigo-500" size={16} />
                      <span className="text-xs text-slate-500 font-bold uppercase">{fetchingRemote ? 'Reading from Google Docs...' : 'AI is Thinking...'}</span>
                    </div>
                  </div>
                )}
              </div>
              <form onSubmit={handleSendMessage} className="p-6 bg-slate-900/80 border-t border-slate-800/50 flex gap-4">
                <input type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Type your question..." className="flex-grow bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                <button type="submit" disabled={isTyping || fetchingRemote} className="bg-indigo-600 hover:bg-indigo-500 text-white w-14 h-14 rounded-2xl transition-all shadow-xl flex items-center justify-center active:scale-95"><Send size={24} /></button>
              </form>
            </>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center p-8 text-center space-y-12">
              <div className="relative">
                <div className={`w-40 h-40 rounded-[3rem] flex items-center justify-center transition-all duration-700 ${
                  voiceStatus === 'connecting' || fetchingRemote ? 'bg-amber-500 animate-pulse' :
                  voiceStatus === 'listening' ? 'bg-indigo-600' :
                  voiceStatus === 'speaking' ? 'bg-purple-600 scale-105' : 'bg-slate-800'
                }`}>
                  {voiceStatus === 'speaking' ? <Volume2 size={72} className="text-white animate-pulse" /> : <Mic size={72} className={isLive ? 'text-white' : 'text-slate-600'} />}
                </div>
                {isLive && <div className="absolute inset-[-20px] border-2 border-indigo-500/10 rounded-[4rem] animate-ping" />}
              </div>
              <h4 className="text-4xl font-black text-white uppercase italic tracking-tighter">
                {fetchingRemote ? "READING DOCS..." : voiceStatus.toUpperCase()}
              </h4>
              <button onClick={isLive ? stopLiveSession : startLiveSession} disabled={fetchingRemote} className={`w-full max-sm px-6 py-6 rounded-[2rem] font-black text-lg uppercase italic tracking-wider transition-all active:scale-95 ${isLive ? 'bg-red-500/10 border border-red-500 text-red-500' : 'bg-indigo-600 text-white shadow-2xl shadow-indigo-900/40'}`}>
                {isLive ? 'End Session' : 'Start Voice AI'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIChatbot;
