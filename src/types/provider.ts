import type { TranscriptionConfig } from './config';
import type { SessionState } from './session';

/**
 * Interface that all transcription providers must implement
 */
export interface ITranscriptionProvider {
  /**
   * Initialize the provider with configuration
   * @param config - Transcription configuration
   */
  initialize(config: TranscriptionConfig): Promise<void>;

  /**
   * Start transcription
   */
  start(): Promise<void>;

  /**
   * Stop transcription
   */
  stop(): Promise<void>;

  /**
   * Pause transcription
   */
  pause(): void;

  /**
   * Resume transcription after pause
   */
  resume(): void;

  /**
   * Send audio data to the provider
   * @param audioData - Raw audio data as ArrayBuffer
   */
  sendAudio(audioData: ArrayBuffer): void;

  /**
   * Get the current session state
   */
  getState(): SessionState;

  /**
   * Check if this provider is supported in the current environment
   */
  isSupported(): boolean;

  /**
   * Clean up resources and connections
   */
  cleanup(): Promise<void>;

  /**
   * Change the transcription language
   * Automatically handles stop/restart if currently active
   * @param language - New language code (e.g., 'en-US', 'es-ES')
   * @returns Promise that resolves when language change is complete
   */
  setLanguage(language: string): Promise<void>;

  /**
   * Get the current language
   * @returns Current language code
   */
  getLanguage(): string;
}

/**
 * Describes the capabilities of a transcription provider
 */
export interface ProviderCapabilities {
  /** Whether the provider supports interim (partial) results */
  supportsInterim: boolean;
  /** Whether the provider provides word-level timestamps */
  supportsWordTimestamps: boolean;
  /** Whether the provider supports speaker diarization */
  supportsSpeakerDiarization: boolean;
  /** Whether the provider supports automatic punctuation */
  supportsPunctuation: boolean;
  /** Whether the provider supports automatic language detection */
  supportsLanguageDetection: boolean;
  /** List of supported language codes */
  supportedLanguages: string[];
}

/**
 * Base provider information
 */
export interface ProviderInfo {
  /** Provider display name */
  name: string;
  /** Provider identifier */
  id: string;
  /** Provider capabilities */
  capabilities: ProviderCapabilities;
  /** Whether the provider requires an API key */
  requiresApiKey: boolean;
  /** Whether the provider works in browser environment */
  supportsBrowser: boolean;
  /** Whether the provider works in Node.js environment */
  supportsNode: boolean;
}
