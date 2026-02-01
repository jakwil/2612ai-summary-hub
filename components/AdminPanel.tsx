
import React, { useState, useRef, useMemo } from 'react';
import { Plus, Trash2, Presentation, Image as ImageIcon, FileText, Video, Network, Eye, Upload, X, Briefcase, Database, Sparkles, Layout, Save, Link as LinkIcon, Info, Gauge, Globe, Calendar, Clock, Edit3 } from 'lucide-react';
import { SummaryItem, AIKnowledgeItem, SummaryType, MeetingMetadata, KnowledgeSourceType } from '../types';
import { SUMMARY_TYPE_CONFIG } from '../constants';

const icons = {
  slide: Presentation,
  infographic: ImageIcon,
  doc: FileText,
  video: Video,
  mindmap: Network,
  meeting_image: ImageIcon,
};

interface AdminPanelProps {
  meetingInfo: MeetingMetadata;
  onUpdateMeeting: (info: MeetingMetadata) => void;
  summaries: SummaryItem[];
  aiKnowledge: AIKnowledgeItem[];
  onAddSummary: (item: Omit<SummaryItem, 'id' | 'createdAt'>) => void;
  onDeleteSummary: (id: string) => void;
  onAddKnowledge: (item: Omit<AIKnowledgeItem, 'id' | 'createdAt'>) => void;
  onDeleteKnowledge: (id: string) => void;
  onPreview: (item: SummaryItem) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  meetingInfo,
  onUpdateMeeting,
  summaries, 
  aiKnowledge, 
  onAddSummary, 
  onDeleteSummary, 
  onAddKnowledge, 
  onDeleteKnowledge, 
  onPreview 
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<SummaryType>('slide');
  
  const [textContext, setTextContext] = useState('');
  const [imageContext, setImageContext] = useState<string | undefined>(undefined);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [inputMode, setInputMode] = useState<KnowledgeSourceType>('text');
  
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sharingCapacity = useMemo(() => {
    const jsonData = JSON.stringify({ summaries, aiKnowledge, meetingInfo });
    const currentSize = encodeURIComponent(jsonData).length * 1.33;
    const maxSize = 14000;
    const percent = Math.min((currentSize / maxSize) * 100, 100);
    return { percent, isFull: percent >= 95 };
  }, [summaries, aiKnowledge, meetingInfo]);

  const handleMeetingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onUpdateMeeting({ ...meetingInfo, [name]: value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width; let height = img.height;
        const MAX_DIM = 300;
        if (width > height) { if (width > MAX_DIM) { height *= MAX_DIM / width; width = MAX_DIM; } }
        else { if (height > MAX_DIM) { width *= MAX_DIM / height; height = MAX_DIM; } }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        setImageContext(canvas.toDataURL('image/jpeg', 0.4));
        setIsProcessingImage(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleKnowledgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputMode === 'text' && !textContext) return;
    if (inputMode === 'image' && !imageContext) return;
    if ((inputMode === 'remote_doc' || inputMode === 'remote_image') && !remoteUrl) return;

    onAddKnowledge({ 
      type: inputMode,
      textContext: inputMode === 'text' ? textContext : undefined,
      imageContext: inputMode === 'image' ? imageContext : undefined,
      sourceUrl: (inputMode === 'remote_doc' || inputMode === 'remote_image') ? remoteUrl : undefined
    });
    
    setTextContext(''); setImageContext(undefined); setRemoteUrl('');
  };

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* MEETING INFO SETTINGS */}
      <section className="bg-slate-900/40 p-6 md:p-8 rounded-[2rem] border border-slate-800 shadow-xl">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg text-white">
            <Edit3 size={20} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white italic uppercase tracking-tight">Meeting Settings</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">ข้อมูลที่จะปรากฏบนหน้าเวบ (Header)</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Meeting Title</label>
            <input type="text" name="name" value={meetingInfo.name} onChange={handleMeetingChange} placeholder="ชื่อการประชุม..." className="w-full bg-black/40 border border-slate-800 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Date</label>
            <input type="date" name="date" value={meetingInfo.date} onChange={handleMeetingChange} className="w-full bg-black/40 border border-slate-800 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Start Time</label>
            <input type="time" name="startTime" value={meetingInfo.startTime} onChange={handleMeetingChange} className="w-full bg-black/40 border border-slate-800 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">End Time</label>
            <input type="time" name="endTime" value={meetingInfo.endTime} onChange={handleMeetingChange} className="w-full bg-black/40 border border-slate-800 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors" />
          </div>
        </div>
      </section>

      {/* CAPACITY METER */}
      <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-[2rem] flex flex-col md:flex-row items-center gap-6">
        <div className="flex items-center gap-4 shrink-0">
          <div className={`p-3 rounded-2xl ${sharingCapacity.isFull ? 'bg-red-500' : 'bg-indigo-600'} shadow-lg`}>
            <Gauge className="text-white" size={24} />
          </div>
          <div>
            <h4 className="text-white font-black uppercase italic tracking-tighter">Share Link Health</h4>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">ใช้ 'Remote Doc' เพื่อประหยัดพื้นที่</p>
          </div>
        </div>
        <div className="flex-grow w-full space-y-2">
          <div className="h-3 bg-black rounded-full overflow-hidden border border-slate-800 p-0.5">
            <div className={`h-full rounded-full transition-all duration-1000 ${sharingCapacity.percent > 85 ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${sharingCapacity.percent}%` }}></div>
          </div>
          <div className="flex justify-between text-[10px] font-bold uppercase">
            <span className={sharingCapacity.percent > 85 ? 'text-red-400' : 'text-slate-600'}>{sharingCapacity.percent.toFixed(1)}% Used</span>
            <span className="text-slate-600">Max URL limit: 14KB</span>
          </div>
        </div>
      </div>

      {/* DASHBOARD ITEMS */}
      <section className="bg-slate-900/40 p-6 md:p-8 rounded-[2rem] border border-slate-800 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg text-white"><Layout size={20} /></div>
          <div>
            <h2 className="text-xl font-black text-white italic uppercase tracking-tight">Dashboard Resources</h2>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">สื่อสำหรับผู้เข้าประชุมดูผ่านหน้าเวบ</p>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onAddSummary({ title, url, type }); setTitle(''); setUrl(''); }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title Name..." className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3 px-5 text-white text-sm focus:outline-none focus:border-indigo-500" required />
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Media Link (Drive/YouTube)..." className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3 px-5 text-white text-sm focus:outline-none focus:border-indigo-500" required />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {(Object.keys(SUMMARY_TYPE_CONFIG) as SummaryType[]).map((key) => (
              <button key={key} type="button" onClick={() => setType(key)} className={`p-2.5 rounded-xl border transition-all text-center ${type === key ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-slate-800 bg-slate-950/30 text-slate-700'}`}>
                <span className="text-[8px] font-black uppercase tracking-tighter">{SUMMARY_TYPE_CONFIG[key].label}</span>
              </button>
            ))}
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-3.5 rounded-xl transition-all shadow-xl uppercase italic tracking-tighter">Add to Dashboard</button>
        </form>

        {summaries.length > 0 && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {summaries.map(s => (
              <div key={s.id} className="bg-black/20 border border-slate-800 p-3 rounded-xl flex items-center justify-between group">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg ${SUMMARY_TYPE_CONFIG[s.type].color} bg-opacity-20 flex items-center justify-center shrink-0`}>
                    <span className="text-white text-[10px]"><LinkIcon size={14} /></span>
                  </div>
                  <span className="text-xs text-white truncate font-bold uppercase italic">{s.title}</span>
                </div>
                <button onClick={() => onDeleteSummary(s.id)} className="p-2 text-slate-600 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI KNOWLEDGE VAULT (REMOTE FOCUS) */}
      <section className="bg-emerald-600/5 p-6 md:p-8 rounded-[2rem] border border-emerald-500/10 shadow-2xl">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-emerald-600/20 rounded-xl flex items-center justify-center border border-emerald-500/30 text-emerald-400"><Sparkles size={20} /></div>
            <div>
              <h2 className="text-xl font-black text-white italic uppercase tracking-tight">AI Knowledge Vault</h2>
              <p className="text-xs text-emerald-500/60 font-bold uppercase tracking-widest">สอน AI ด้วยข้อมูลมหาศาลจากลิ้งก์</p>
            </div>
          </div>
          <div className="flex bg-black/40 p-1 rounded-xl border border-slate-800 shrink-0">
            {[
              { id: 'text', label: 'Paste Text', icon: FileText },
              { id: 'remote_doc', label: 'Remote Doc', icon: Globe },
              { id: 'image', label: 'Upload Image', icon: Upload }
            ].map(mode => (
              <button key={mode.id} onClick={() => setInputMode(mode.id as KnowledgeSourceType)} className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase flex items-center gap-2 transition-all ${inputMode === mode.id ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                <mode.icon size={10} /> {mode.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleKnowledgeSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-2">
            {inputMode === 'text' && (
              <textarea value={textContext} onChange={(e) => setTextContext(e.target.value)} placeholder="แนะนำ: ใส่สรุปสั้นๆ ที่นี่ หรือใช้ 'Remote Doc' สำหรับเนื้อหาที่ยาวมากๆ" className="w-full h-[120px] bg-black/40 border border-slate-800 rounded-xl p-4 text-xs text-white focus:outline-none focus:border-emerald-500/50 resize-none" />
            )}
            {inputMode === 'remote_doc' && (
              <div className="space-y-3">
                <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-xl flex gap-3 items-start">
                  <Info size={14} className="text-blue-400 mt-0.5 shrink-0" />
                  <p className="text-[9px] text-blue-300 font-medium leading-relaxed">
                    วางลิ้งก์ <strong>Google Docs</strong> ที่แชร์เป็น Public AI จะไปดึงเนื้อหามาอ่านให้สดๆ ช่วยประหยัดพื้นที่ลิ้งก์แชร์ได้ 100%
                  </p>
                </div>
                <input type="url" value={remoteUrl} onChange={(e) => setRemoteUrl(e.target.value)} placeholder="https://docs.google.com/document/d/..." className="w-full bg-black/40 border border-slate-800 rounded-xl py-3 px-5 text-white text-xs focus:outline-none focus:border-emerald-500/50" />
              </div>
            )}
            {inputMode === 'image' && (
              <div onClick={() => !isProcessingImage && fileInputRef.current?.click()} className="w-full h-[120px] border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-slate-700 bg-black/20 transition-all">
                {imageContext ? <img src={imageContext} className="h-full w-auto object-contain p-2 rounded-xl" /> : <><Upload className="text-slate-700 mb-2" size={24} /><span className="text-[9px] text-slate-500 font-bold uppercase">Click to upload (Auto-scale)</span></>}
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
              </div>
            )}
          </div>
          <div className="flex flex-col justify-end">
            <button type="submit" disabled={sharingCapacity.isFull} className={`w-full font-black py-5 rounded-xl transition-all shadow-xl flex items-center justify-center gap-2 uppercase italic tracking-tighter ${sharingCapacity.isFull ? 'bg-slate-800 text-slate-600' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}>
              <Database size={18} /> Feed Brain
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {aiKnowledge.map((k) => (
            <div key={k.id} className="bg-black/20 border border-slate-800/50 rounded-xl p-3 flex gap-3 group relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${k.type === 'remote_doc' ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
              <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500 shrink-0 border border-slate-800">
                {k.type === 'remote_doc' ? <Globe size={14} /> : k.type === 'image' ? <ImageIcon size={14} /> : <FileText size={14} />}
              </div>
              <div className="flex-grow min-w-0">
                <p className="text-[9px] text-slate-400 line-clamp-1 italic font-medium">
                  {k.type === 'remote_doc' ? k.sourceUrl : k.textContext || 'Image Data'}
                </p>
                <div className="mt-1.5 flex justify-between items-center">
                  <span className="text-[7px] text-slate-700 font-black uppercase tracking-widest">{k.type.replace('_', ' ')}</span>
                  <button onClick={() => onDeleteKnowledge(k.id)} className="text-slate-800 hover:text-red-500 transition-colors"><Trash2 size={12} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminPanel;
