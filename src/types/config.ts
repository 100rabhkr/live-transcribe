/**
 * Supported transcription providers
 */
export enum TranscriptionProvider {
  /** Browser-native Web Speech API */
  WebSpeechAPI = 'web-speech',
  /** Deepgram real-time transcription */
  Deepgram = 'deepgram',
  /** AssemblyAI real-time transcription */
  AssemblyAI = 'assemblyai',
  /** Custom provider implementation */
  Custom = 'custom',
}

/**
 * Audio encoding formats
 */
export enum AudioEncoding {
  /** 16-bit signed little-endian linear PCM */
  LINEAR16 = 'linear16',
  /** G.711 mu-law */
  MULAW = 'mulaw',
  /** G.711 A-law */
  ALAW = 'alaw',
  /** Opus encoding */
  OPUS = 'opus',
}

/**
 * Audio configuration options
 */
export interface AudioConfig {
  /** Sample rate in Hz (default: 16000) */
  sampleRate?: number;
  /** Number of audio channels (default: 1) */
  channels?: number;
  /** Bit depth (default: 16) */
  bitDepth?: number;
  /** Audio encoding format */
  encoding?: AudioEncoding;
}

/**
 * Main configuration for transcription
 */
export interface TranscriptionConfig {
  /** The transcription provider to use */
  provider: TranscriptionProvider;
  /** API key for cloud providers (Deepgram, AssemblyAI) */
  apiKey?: string;
  /** Language code (default: 'en-US') */
  language?: string;
  /** Whether to return interim results (default: true) */
  interimResults?: boolean;
  /** Enable profanity filter (default: false) */
  profanityFilter?: boolean;
  /** Enable automatic punctuation (default: true) */
  punctuation?: boolean;
  /** Audio configuration options */
  audioConfig?: AudioConfig;
  /** Provider-specific options */
  providerOptions?: Record<string, unknown>;
}

/**
 * Default audio configuration values
 */
export const DEFAULT_AUDIO_CONFIG: Required<AudioConfig> = {
  sampleRate: 16000,
  channels: 1,
  bitDepth: 16,
  encoding: AudioEncoding.LINEAR16,
};

/**
 * Default transcription configuration values
 */
export const DEFAULT_TRANSCRIPTION_CONFIG: Partial<TranscriptionConfig> = {
  language: 'en-US',
  interimResults: true,
  profanityFilter: false,
  punctuation: true,
};
