
import { SummaryType } from './types';

export const SUMMARY_TYPE_CONFIG: Record<SummaryType, { label: string; icon: string; color: string }> = {
  slide: { label: 'Slide (PDF)', icon: 'Presentation', color: 'bg-orange-500' },
  infographic: { label: 'Infographic (PNG)', icon: 'Image', color: 'bg-pink-500' },
  doc: { label: 'เอกสาร (Google Doc)', icon: 'FileText', color: 'bg-blue-500' },
  video: { label: 'Video (MP4)', icon: 'Video', color: 'bg-purple-500' },
  mindmap: { label: 'MindMap (PNG)', icon: 'Network', color: 'bg-emerald-500' },
  meeting_image: { label: 'ภาพการประชุม (URL)', icon: 'Camera', color: 'bg-cyan-600' },
};

export const INITIAL_SUMMARIES = [
  {
    id: '1',
    title: 'Future of AI 2025',
    url: 'https://docs.google.com/presentation/d/e/2PACX-1vT7vX_I8wM9E4Vl7Pj-S2Vv9O-R3wF3-I-S2Vv9O-R3wF3-I/embed',
    type: 'slide' as const,
    createdAt: Date.now()
  }
];
