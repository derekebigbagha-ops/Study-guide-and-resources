export interface UploadedFile {
  name: string;
  mimeType: string;
  data: string; // Base64 string
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface AnalysisResult {
  text: string;
  groundingChunks: GroundingChunk[];
  glossary: GlossaryItem[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
