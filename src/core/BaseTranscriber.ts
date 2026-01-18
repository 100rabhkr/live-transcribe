import { EventEmitter } from './EventEmitter';
import type {
  TranscriptionConfig,
  TranscriptionResult,
  SessionState,
  SessionMetadata,
  TranscriptionEvents,
  ITranscriptionProvider,
  TranscriptionProvider,
} from '../types';
import {
  SessionState as SessionStateEnum,
  TranscriptionError,
  ErrorCode,
  DEFAULT_TRANSCRIPTION_CONFIG,
} from '../types';

/**
 * Abstract base class for all transcription providers
 * Provides common functionality including event handling, session management,
 * and audio recording capabilities
 */
export abstract class BaseTranscriber
  extends EventEmitter<TranscriptionEvents>
  implements ITranscriptionProvider
{
  /** Transcription configuration */
  protected config: TranscriptionConfig;

  /** Current session state */
  protected state: SessionState = SessionStateEnum.IDLE;

  /** Session metadata */
  protected sessionMetadata: SessionMetadata;

  /** Recorded audio chunks */
  protected audioRecording: ArrayBuffer[] = [];

  /** Session start timestamp */
  protected startTime?: number;

  /** Word count in current session */
  protected wordCount: number = 0;

  /**
   * Create a new BaseTranscriber instance
   * @param config - Transcription configuration
   */
  constructor(config: TranscriptionConfig) {
    super();
    this.config = { ...DEFAULT_TRANSCRIPTION_CONFIG, ...config };
    this.sessionMetadata = this.initializeMetadata();
    this.validateConfig();
  }

  // ==================== Abstract Methods ====================

  /**
   * Initialize the provider with configuration
   * Must be implemented by concrete providers
   */
  abstract initialize(): Promise<void>;

  /**
   * Start transcription
   * Must be implemented by concrete providers
   */
  abstract start(): Promise<void>;

  /**
   * Stop transcription
   * Must be implemented by concrete providers
   */
  abstract stop(): Promise<void>;

  /**
   * Pause transcription
   * Must be implemented by concrete providers
   */
  abstract pause(): void;

  /**
   * Resume transcription after pause
   * Must be implemented by concrete providers
   */
  abstract resume(): void;

  /**
   * Send audio data to the provider
   * Must be implemented by concrete providers
   * @param audioData - Raw audio data
   */
  abstract sendAudio(audioData: ArrayBuffer): void;

  /**
   * Check if provider is supported in current environment
   * Must be implemented by concrete providers
   */
  abstract isSupported(): boolean;

  /**
   * Clean up resources and connections
   * Must be implemented by concrete providers
   */
  abstract cleanup(): Promise<void>;

  // ==================== Public Helper Methods ====================

  /**
   * Get the current session state
   */
  getState(): SessionState {
    return this.state;
  }

  /**
   * Get session metadata
   */
  getMetadata(): SessionMetadata {
    return {
      ...this.sessionMetadata,
      duration: this.calculateDuration(),
      wordCount: this.wordCount,
    };
  }

  /**
   * Get the current language
   * @returns Current language code
   */
  getLanguage(): string {
    return this.config.language || 'en-US';
  }

  /**
   * Change the transcription language
   * Automatically handles stop/restart if currently active
   * @param language - New language code (e.g., 'en-US', 'es-ES')
   */
  async setLanguage(language: string): Promise<void> {
    const previousLanguage = this.config.language;

    // Update config
    this.config.language = language;

    // Emit language change event
    this.emit('languageChange', { from: previousLanguage, to: language });

    // If currently active, restart with new language
    if (this.state === SessionStateEnum.ACTIVE) {
      await this.restartWithNewLanguage();
    } else if (this.state === SessionStateEnum.PAUSED) {
      // If paused, just update - will apply on resume
      await this.applyLanguageChange();
    }
  }

  /**
   * Restart transcription with new language (called internally)
   * Override in providers if needed
   */
  protected async restartWithNewLanguage(): Promise<void> {
    // Default implementation: stop, reinitialize, start
    await this.stop();
    await this.initialize();
    await this.start();
  }

  /**
   * Apply language change without restarting
   * Override in providers to update language settings
   */
  protected async applyLanguageChange(): Promise<void> {
    // Default: do nothing, providers override as needed
  }

  /**
   * Get recorded audio data
   * @returns Combined audio data or null if not recording
   */
  getRecording(): ArrayBuffer | null {
    if (this.audioRecording.length === 0) {
      return null;
    }

    const totalLength = this.audioRecording.reduce((acc, chunk) => acc + chunk.byteLength, 0);
    const combined = new ArrayBuffer(totalLength);
    const view = new Uint8Array(combined);
    let offset = 0;

    for (const chunk of this.audioRecording) {
      view.set(new Uint8Array(chunk), offset);
      offset += chunk.byteLength;
    }

    return combined;
  }

  // ==================== Protected Helper Methods ====================

  /**
   * Update session state and emit state change event
   * @param newState - New session state
   */
  protected setState(newState: SessionState): void {
    const previousState = this.state;
    this.state = newState;

    if (newState === SessionStateEnum.ACTIVE && !this.startTime) {
      this.startTime = Date.now();
      this.sessionMetadata.startTime = this.startTime;
    }

    if (newState === SessionStateEnum.STOPPED || newState === SessionStateEnum.ERROR) {
      this.sessionMetadata.endTime = Date.now();
      this.sessionMetadata.duration = this.calculateDuration();
    }

    if (previousState !== newState) {
      this.emit('stateChange', newState);
    }
  }

  /**
   * Handle incoming transcription result
   * @param result - Transcription result from provider
   */
  protected handleTranscript(result: TranscriptionResult): void {
    // Update word count from final results
    if (result.isFinal && result.text) {
      const words = result.text.trim().split(/\s+/).filter(w => w.length > 0);
      this.wordCount += words.length;
    }

    // Emit events
    this.emit('transcript', result);

    if (result.isFinal) {
      this.emit('final', result);
    } else {
      this.emit('interim', result);
    }
  }

  /**
   * Handle errors and emit error event
   * @param error - Error to handle
   */
  protected handleError(error: Error | TranscriptionError): void {
    let transcriptionError: TranscriptionError;

    if (error instanceof TranscriptionError) {
      transcriptionError = error;
    } else {
      transcriptionError = new TranscriptionError(
        error.message,
        ErrorCode.UNKNOWN_ERROR,
        this.config.provider,
        error
      );
    }

    this.setState(SessionStateEnum.ERROR);
    this.emit('error', transcriptionError);
  }

  /**
   * Validate configuration
   * @throws TranscriptionError if configuration is invalid
   */
  protected validateConfig(): void {
    if (!this.config.provider) {
      throw new TranscriptionError(
        'Provider must be specified in configuration',
        ErrorCode.INVALID_CONFIG
      );
    }

    // Cloud providers require API key
    const cloudProviders: TranscriptionProvider[] = ['deepgram', 'assemblyai'] as TranscriptionProvider[];
    if (cloudProviders.includes(this.config.provider) && !this.config.apiKey) {
      throw new TranscriptionError(
        `API key is required for ${this.config.provider} provider`,
        ErrorCode.INVALID_CONFIG,
        this.config.provider
      );
    }
  }

  /**
   * Record audio data if recording is enabled
   * @param data - Audio data to record
   */
  protected recordAudioData(data: ArrayBuffer): void {
    this.audioRecording.push(data.slice(0));
  }

  /**
   * Calculate session duration
   * @returns Duration in milliseconds
   */
  protected calculateDuration(): number {
    if (!this.startTime) {
      return 0;
    }
    const endTime = this.sessionMetadata.endTime || Date.now();
    return endTime - this.startTime;
  }

  /**
   * Clear recording data
   */
  protected clearRecording(): void {
    this.audioRecording = [];
  }

  /**
   * Reset session state for new session
   */
  protected resetSession(): void {
    this.state = SessionStateEnum.IDLE;
    this.startTime = undefined;
    this.wordCount = 0;
    this.audioRecording = [];
    this.sessionMetadata = this.initializeMetadata();
  }

  // ==================== Private Helper Methods ====================

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    // Generate UUID v4
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Initialize session metadata
   */
  private initializeMetadata(): SessionMetadata {
    return {
      id: this.generateSessionId(),
      startTime: 0,
      wordCount: 0,
      provider: this.config.provider,
    };
  }
}
