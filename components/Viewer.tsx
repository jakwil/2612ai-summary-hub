
import React from 'react';
import { X, ExternalLink, Image as ImageIcon, Layout } from 'lucide-react';
import { SummaryItem } from '../types';

interface ViewerProps {
  summary: SummaryItem;
  onClose: () => void;
}

const Viewer: React.FC<ViewerProps> = ({ summary, onClose }) => {
  const isPhotoLink = summary.url.includes('photos.app.goo.gl') || summary.url.includes('photos.google.com');

  const getEmbeddableUrl = (url: string) => {
    // 1. Google Drive Folders (CRITICAL FIX)
    if (url.includes('drive.google.com') && url.includes('/folders/')) {
      const folderIdMatch = url.match(/\/folders\/([a-zA-Z0-9-_]+)/);
      if (folderIdMatch && folderIdMatch[1]) {
        // We use 'embeddedfolderview' to allow rendering inside iframe
        return `https://drive.google.com/embeddedfolderview?id=${folderIdMatch[1]}#list`;
      }
    }

    // 2. Google Drive Files (Slides/Docs/PDF)
    if (url.includes('drive.google.com')) {
      if (url.includes('/view')) return url.replace('/view', '/preview');
      if (url.includes('/edit')) return url.split('/edit')[0] + '/preview';
      return url;
    }

    // 3. YouTube
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    
    return url;
  };

  const embedUrl = getEmbeddableUrl(summary.url);

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/98 flex flex-col animate-in fade-in duration-300 backdrop-blur-xl">
      <div className="bg-slate-900 border-b border-slate-800 px-8 py-5 flex justify-between items-center shadow-2xl relative z-10">
        <h2 className="text-lg font-black text-white italic uppercase tracking-tighter truncate flex items-center gap-3">
          <span className="px-2 py-0.5 bg-indigo-500 rounded-md text-[10px] not-italic text-white">{summary.type.toUpperCase()}</span> 
          <span className="truncate">{summary.title}</span>
        </h2>
        <button onClick={onClose} className="w-12 h-12 flex items-center justify-center bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl transition-all shadow-lg active:scale-90"><X size={24} /></button>
      </div>

      <div className="flex-grow relative flex items-center justify-center p-6 md:p-12">
        {!isPhotoLink ? (
          <div className="w-full h-full max-w-6xl mx-auto bg-black rounded-[2.5rem] overflow-hidden border border-slate-800 shadow-2xl relative group">
            <iframe src={embedUrl} className="w-full h-full border-0 bg-white" allow="autoplay; fullscreen" title={summary.title} />
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
               <a href={summary.url} target="_blank" rel="noopener noreferrer" className="p-3 bg-white/10 backdrop-blur-md rounded-xl text-white hover:bg-white/20"><ExternalLink size={20} /></a>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center space-y-10 animate-in zoom-in-95 duration-500">
            <div className="w-40 h-40 rounded-[4rem] bg-gradient-to-tr from-orange-500 to-pink-500 flex items-center justify-center shadow-2xl border border-white/20">
              <ImageIcon size={80} className="text-white" />
            </div>
            <div className="space-y-4">
              <h3 className="text-4xl font-black text-white italic uppercase tracking-tighter">Open Gallery</h3>
              <p className="text-slate-500 text-sm font-bold uppercase tracking-[0.2em] max-w-md mx-auto">กรุณาเปิดดูภาพผ่านลิงก์โดยตรงเพื่อความละเอียดสูงสุด</p>
            </div>
            <a href={summary.url} target="_blank" rel="noopener noreferrer" className="w-full max-w-md py-6 rounded-[2.5rem] bg-indigo-600 text-white font-black text-lg uppercase italic tracking-widest shadow-2xl flex items-center justify-center gap-4 transition-all active:scale-95">Go to Photos <ExternalLink size={24} /></a>
          </div>
        )}
      </div>

      {!isPhotoLink && (
        <div className="p-6 border-t border-slate-900 bg-slate-950 flex justify-center">
          <a href={summary.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-slate-400 hover:text-white rounded-2xl border border-slate-800 transition-all font-black text-[10px] uppercase tracking-widest"><ExternalLink size={16} /> Open original source</a>
        </div>
      )}
    </div>
  );
};

export default Viewer;
