
export enum AppMode {
  HOME = 'HOME',
  PROTOCOL = 'PROTOCOL',
  ENCODING = 'ENCODING',
  DECODING = 'DECODING',
  RESULT = 'RESULT',
  ABOUT = 'ABOUT'
}

export interface AudioMetadata {
  name: string;
  duration: number;
  size: number;
  type: string;
}

export interface NeuralZone {
  band: string;
  securityScore: number;
  reasoning: string;
}

export interface NeuralInsights {
  complexityScore: number;
  capacityScore: number;
  genreDetection: string;
  spectralFeatures: string[];
  recommendation: string;
}

export interface ProcessingState {
  status: 'idle' | 'analyzing' | 'embedding' | 'completed' | 'error';
  message?: string;
}
