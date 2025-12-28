export enum AppMode {
  SUPER_BRAIN = 'super_brain', // Chat
  IMAGE_STUDIO = 'image_studio', // Gen & Edit
  VIDEO_STUDIO = 'video_studio', // Veo
  LIVE_DECK = 'live_deck', // Live API
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // Base64 or URL
  timestamp: number;
  isThinking?: boolean;
  groundingMetadata?: GroundingMetadata;
}

export interface GroundingMetadata {
  searchChunks?: { web: { uri: string; title: string } }[];
  mapChunks?: { maps: { uri: string; title: string } }[];
}

export interface ImageGenerationConfig {
  aspectRatio: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  imageSize: '1K' | '2K' | '4K';
}

export interface VideoGenerationConfig {
  aspectRatio: '16:9' | '9:16';
  resolution: '720p' | '1080p';
}

// Augment window for Veo key selection
declare global {
  interface Window {
    // aistudio is assumed to be defined by the environment/SDK
    webkitAudioContext: typeof AudioContext;
  }
}