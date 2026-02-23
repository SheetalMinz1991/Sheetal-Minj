
export type JarvisVoice = 'Charon' | 'Puck' | 'Kore' | 'Fenrir' | 'Zephyr';
export type JarvisMood = 'Neutral' | 'Cheerful' | 'Sarcastic' | 'Professional' | 'Urgent';
export type ProcessingMode = 'Lite' | 'Flash' | 'Stark';

export interface VoiceProfile {
  id: JarvisVoice;
  name: string;
  description: string;
  characteristic: string;
}

export interface WeatherData {
  temp: number;
  condition: string;
  humidity: string;
  windSpeed: string;
}

export interface SystemConfig {
  themeColor: string;
  terminalSpeed: 'Standard' | 'High' | 'Ludicrous';
  personalityBias: number;
  securityLevel: 'Alpha' | 'Beta' | 'Omega';
  activeModules: string[];
  voice?: JarvisVoice;
  missionLocation?: {
    name: string;
    coordinates: string;
    weather?: WeatherData;
  };
}

export interface YoutubeMetadata {
  title: string;
  description: string;
  tags: string[];
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  groundingUrls?: GroundingUrl[];
  imageUrl?: string;
  generatedVideoUrl?: string;
  isImageResponse?: boolean;
  videoData?: ActiveVideo;
  suggestedActions?: string[];
  modeUsed?: ProcessingMode;
  youtubeMetadata?: YoutubeMetadata; // New field for structured YouTube content
}

export interface GroundingUrl {
  uri: string;
  title: string;
}

export interface SystemStatus {
  label: string;
  value: string;
  color: string;
}

export interface ActiveVideo {
  id: string;
  title: string;
  thumbnail?: string;
  isShort?: boolean;
}

export interface HistoryItem {
  id: string;
  query: string;
  response: string;
  timestamp: Date;
  type: 'chat' | 'search' | 'research' | 'video' | 'youtube' | 'update';
  groundingUrls?: GroundingUrl[];
}
