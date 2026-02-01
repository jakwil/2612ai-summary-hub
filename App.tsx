
import React, { useState, useEffect } from 'react';
import { Settings, MessageSquare, Share2, Check, Layout, AlertTriangle, Calendar, Clock, Sparkles, Fingerprint, MousePointer2, Save, Download, RefreshCw } from 'lucide-react';
import { SummaryItem, AIKnowledgeItem, SummaryType, MeetingMetadata } from './types';
import Header from './components/Header';
import SummaryCard from './components/SummaryCard';
import AdminPanel from './components/AdminPanel';
import Viewer from './components/Viewer';
import AIChatbot from './components/AIChatbot';

const App: React.FC = () => {
  const [meetingInfo, setMeetingInfo] = useState<MeetingMetadata>({ name: '', date: '', startTime: '', endTime: '' });
  const [summaries, setSummaries] = useState<SummaryItem[]>([]);
  const [aiKnowledge, setAiKnowledge] = useState<AIKnowledgeItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeViewer, setActiveViewer] = useState<SummaryItem | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSharedMode, setIsSharedMode] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
  const [shareStatus, setShareStatus] = useState<'success' | 'warning' | null>(null);

  // Robust UTF-8 Base64 Encoding
  const safeBtoa = (str: string) => btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => String.fromCharCode(parseInt(p1, 16))));
  const safeAtob = (str: string) => decodeURIComponent(Array.prototype.map.call(atob(str), (c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));

  const loadContent = () => {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      try {
        const sharedData = JSON.parse(safeAtob(hash.substring(1)));
        if (sharedData.summaries) {
          setSummaries(sharedData.summaries);
          setAiKnowledge(sharedData.aiKnowledge || []);
          setMeetingInfo(sharedData.meetingInfo || { name: '', date: '', startTime: '', endTime: '' });
          setIsSharedMode(true); 
          return;
        }
      } catch (e) { console.error("Decode failed", e); }
    }
    
    // If no hash, load from local storage
    const savedSummaries = localStorage.getItem('summaries');
    const savedKnowledge = localStorage.getItem('aiKnowledge');
    const savedMeeting = localStorage.getItem('meetingInfo');
    if (savedSummaries) setSummaries(JSON.parse(savedSummaries));
    if (savedKnowledge) setAiKnowledge(JSON.parse(savedKnowledge));
    if (savedMeeting) setMeetingInfo(JSON.parse(savedMeeting));
    setIsSharedMode(false);
  };

  useEffect(() => {
    loadContent();
    window.addEventListener('hashchange', loadContent);
    return () => window.removeEventListener('hashchange', loadContent);
  }, []);

  const importSharedToLocal = () => {
    localStorage.setItem('summaries', JSON.stringify(summaries));
    localStorage.setItem('aiKnowledge', JSON.stringify(aiKnowledge));
    localStorage.setItem('meetingInfo', JSON.stringify(meetingInfo));
    window.location.hash = ''; 
    setIsSharedMode(false);
    alert("ดึงข้อมูลจากลิงก์นี้มาเป็น 'งานปัจจุบัน' เรียบร้อยแล้ว คุณสามารถแก้ไขและสร้างลิงก์ใหม่ได้ทันที");
  };

  const updateMeetingInfo = (info: MeetingMetadata) => {
    setMeetingInfo(info); 
    if (!isSharedMode) localStorage.setItem('meetingInfo', JSON.stringify(info));
  };

  const addSummary = (newSummary: Omit<SummaryItem, 'id' | 'createdAt'>) => {
    const item: SummaryItem = { ...newSummary, id: Math.random().toString(36).substr(2, 9), createdAt: Date.now() };
    const updated = [...summaries, item]; setSummaries(updated);
    if (!isSharedMode) localStorage.setItem('summaries', JSON.stringify(updated));
  };

  const deleteSummary = (id: string) => {
    const updated = summaries.filter(s => s.id !== id); setSummaries(updated);
    if (!isSharedMode) localStorage.setItem('summaries', JSON.stringify(updated));
  };

  const addKnowledge = (newKnowledge: Omit<AIKnowledgeItem, 'id' | 'createdAt'>) => {
    const item: AIKnowledgeItem = { ...newKnowledge, id: Math.random().toString(36).substr(2, 9), createdAt: Date.now() };
    const updated = [...aiKnowledge, item]; setAiKnowledge(updated);
    if (!isSharedMode) localStorage.setItem('aiKnowledge', JSON.stringify(updated));
  };

  const deleteKnowledge = (id: string) => {
    const updated = aiKnowledge.filter(k => k.id !== id); setAiKnowledge(updated);
    if (!isSharedMode) localStorage.setItem('aiKnowledge', JSON.stringify(updated));
  };

  const handleShare = () => {
    if (summaries.length === 0 && aiKnowledge.length === 0) return;
    try {
      const dataString = safeBtoa(JSON.stringify({ summaries, aiKnowledge, meetingInfo }));
      const shareUrl = `${window.location.origin}${window.location.pathname}#${dataString}`;
      if (shareUrl.length > 14000) { setShareStatus('warning'); } else { setShareStatus('success'); }
      navigator.clipboard.writeText(shareUrl).then(() => { setShowShareToast(true); setTimeout(() => setShowShareToast(false), 4000); });
    } catch (e) { alert("ข้อมูลมีขนาดใหญ่เกินไป ลองใช้ลิงก์ Google Docs แทนการพิมพ์ข้อความ"); }
  };

  const exitSharedMode = () => { window.location.hash = ''; loadContent(); };
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 selection:bg-indigo-500/30">
      <Header isAdmin={isAdmin} onToggleAdmin={() => setIsAdmin(!isAdmin)} isSharedMode={isSharedMode} onExitShared={exitSharedMode} />
      
      {!isAdmin && (
        <div className="relative pt-8 pb-8 border-b border-slate-900/50 overflow-hidden bg-slate-950/40 backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent"></div>
          <div className="container mx-auto px-6 max-w-7xl relative">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 flex-grow">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] font-black uppercase tracking-widest">
                    <Sparkles size={10} /> Presentation Hub
                  </div>
                  {isSharedMode && (
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-black uppercase tracking-widest">
                      Live View
                    </div>
                  )}
                </div>
                
                <h2 className="text-2xl md:text-4xl font-black text-white italic tracking-tighter uppercase leading-tight max-w-3xl">
                  {meetingInfo.name || 'Untitled Project'}
                </h2>
                
                <div className="flex flex-wrap items-center gap-3">
                  {meetingInfo.date && (
                    <div className="flex items-center gap-2 text-slate-400 text-[9px] font-black uppercase tracking-widest bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800 shadow-sm">
                      <Calendar size={11} className="text-indigo-500" />
                      {formatDate(meetingInfo.date)}
                    </div>
                  )}
                  {(meetingInfo.startTime || meetingInfo.endTime) && (
                    <div className="flex items-center gap-2 text-slate-400 text-[9px] font-black uppercase tracking-widest bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800 shadow-sm">
                      <Clock size={11} className="text-indigo-500" />
                      {meetingInfo.startTime || '--:--'} - {meetingInfo.endTime || '--:--'}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <button 
                  onClick={() => setIsChatOpen(true)} 
                  className="flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-3 rounded-xl shadow-xl transition-all active:scale-95 group"
                >
                  <MessageSquare size={14} className="group-hover:rotate-12 transition-transform" />
                  <span className="font-black text-[9px] uppercase tracking-widest">AI KNOWLEDGE</span>
                </button>
                {summaries.length > 0 && (
                  <button 
                    onClick={handleShare} 
                    className="flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-xl border border-slate-800 transition-all active:scale-95"
                  >
                    <Share2 size={14} />
                    <span className="font-black text-[9px] uppercase tracking-widest">Share Link</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-grow container mx-auto px-6 pt-8 pb-24 max-w-7xl">
        {isAdmin ? (
          <div className="space-y-12">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
               <div className="flex items-center gap-4">
                 <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg"><Settings className="text-white" size={20} /></div>
                 <div>
                   <h2 className="text-xl font-black text-white italic uppercase leading-none">Admin Workspace</h2>
                   <p className="text-[8px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                     {isSharedMode ? '📍 Editing Shared Content' : '🏠 Local Storage Workspace'}
                   </p>
                 </div>
               </div>
               
               {isSharedMode && (
                 <button 
                  onClick={importSharedToLocal}
                  className="flex items-center gap-3 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl shadow-lg transition-all active:scale-95 border border-emerald-400/20"
                 >
                   <Download size={14} />
                   <div className="text-left">
                     <div className="text-[9px] font-black uppercase leading-none">Import to Device</div>
                     <div className="text-[7px] font-medium opacity-80 mt-0.5">Use as current workspace</div>
                   </div>
                 </button>
               )}
             </div>
            <AdminPanel 
              meetingInfo={meetingInfo} 
              onUpdateMeeting={updateMeetingInfo} 
              summaries={summaries} 
              aiKnowledge={aiKnowledge} 
              onAddSummary={addSummary} 
              onDeleteSummary={deleteSummary} 
              onAddKnowledge={addKnowledge} 
              onDeleteKnowledge={deleteKnowledge} 
              onPreview={(item) => setActiveViewer(item)} 
            />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
               <div className="w-1 h-5 bg-indigo-500 rounded-full"></div>
               <h3 className="text-sm font-black text-white italic uppercase tracking-tighter">Resources & Summaries</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
              {summaries.map((s) => <SummaryCard key={s.id} summary={s} onOpen={() => setActiveViewer(s)} />)}
              {summaries.length === 0 && (
                <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-900 rounded-[2.5rem] bg-slate-900/5 flex flex-col items-center">
                  <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center mb-4 border border-slate-800">
                    <Fingerprint className="text-indigo-500 animate-pulse" size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white uppercase italic">Ready to Start?</h3>
                  <p className="text-slate-500 mt-2 font-bold uppercase text-[9px] tracking-[0.2em] max-w-xs leading-loose">
                    Hold Fingerprint icon for 2 seconds to login.<br/>
                    <span className="text-indigo-400">Pass: 1234qweasZz</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {activeViewer && <Viewer summary={activeViewer} onClose={() => setActiveViewer(null)} />}
      {isChatOpen && <AIChatbot aiKnowledge={aiKnowledge} onClose={() => setIsChatOpen(false)} />}
      
      {showShareToast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-8 duration-500 w-full max-w-sm px-4">
          <div className={`backdrop-blur-xl border px-6 py-4 rounded-[2rem] flex items-center gap-4 ${shareStatus === 'success' ? 'bg-slate-900/95 border-indigo-500/30 shadow-2xl' : 'bg-amber-950/95 border-amber-500/30'}`}>
            <div className={`p-2 rounded-xl ${shareStatus === 'success' ? 'bg-indigo-500' : 'bg-amber-500'}`}>{shareStatus === 'success' ? <Check size={18} className="text-white" /> : <AlertTriangle size={18} className="text-white" />}</div>
            <div className="flex flex-col">
              <span className="font-black text-xs text-white uppercase italic">{shareStatus === 'success' ? 'Link Copied!' : 'Too Much Data!'}</span>
              <span className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">{shareStatus === 'success' ? 'ส่งลิงก์ให้ผู้ร่วมงานได้เลย' : 'ลองใช้ Remote Doc แทนการพิมพ์'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
