
import React from 'react';
import { Presentation, Image as ImageIcon, FileText, Video, Network, Camera, ChevronRight, ArrowUpRight } from 'lucide-react';
import { SummaryItem } from '../types';
import { SUMMARY_TYPE_CONFIG } from '../constants';

const icons = {
  slide: Presentation,
  infographic: ImageIcon,
  doc: FileText,
  video: Video,
  mindmap: Network,
  meeting_image: Camera,
};

interface SummaryCardProps {
  summary: SummaryItem;
  onOpen: () => void;
}

const SummaryCard: React.FC<SummaryCardProps> = ({ summary, onOpen }) => {
  const Icon = icons[summary.type];
  const config = SUMMARY_TYPE_CONFIG[summary.type];

  return (
    <div 
      onClick={onOpen}
      className="group relative bg-slate-900/30 border border-slate-800/80 rounded-[1.5rem] overflow-hidden hover:border-indigo-500/40 hover:bg-slate-900 transition-all duration-500 cursor-pointer flex flex-col shadow-lg hover:shadow-indigo-500/10 h-44"
    >
      {/* Glow Effect */}
      <div className={`absolute -top-4 -right-4 w-16 h-16 blur-[40px] opacity-0 group-hover:opacity-20 transition-opacity duration-700 ${config.color}`}></div>

      <div className="p-4 flex flex-col h-full relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-9 h-9 ${config.color} bg-opacity-10 border border-white/5 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-500`}>
            <Icon size={16} className="text-white" />
          </div>
          <div className="w-6 h-6 rounded-full bg-slate-800/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-y-1 group-hover:translate-y-0 transition-all">
            <ArrowUpRight size={12} className="text-white" />
          </div>
        </div>
        
        <h3 className="text-sm font-black text-slate-100 group-hover:text-white transition-colors line-clamp-2 leading-tight uppercase italic tracking-tighter">
          {summary.title}
        </h3>
        
        <div className="mt-auto pt-3 flex flex-col gap-1 border-t border-slate-800/50">
           <div className="flex items-center gap-1.5">
              <span className={`w-1 h-1 rounded-full ${config.color}`}></span>
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.15em]">{config.label}</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryCard;
