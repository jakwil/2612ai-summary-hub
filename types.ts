
export type SummaryType = 'slide' | 'infographic' | 'doc' | 'video' | 'mindmap' | 'meeting_image';

export interface MeetingMetadata {
  name: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface SummaryItem {
  id: string;
  title: string;
  url: string;
  type: SummaryType;
  createdAt: number;
}

export type KnowledgeSourceType = 'text' | 'image' | 'remote_doc' | 'remote_image';

export interface AIKnowledgeItem {
  id: string;
  type: KnowledgeSourceType;
  textContext?: string;
  imageContext?: string; // base64 (Internal)
  sourceUrl?: string;    // External URL (Google Docs, Public URL)
  createdAt: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
