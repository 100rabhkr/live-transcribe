import type {
  ITranscriptionProvider,
  SessionConfig,
  SessionState,
  SessionMetadata,
  TranscriptionResult,
  SessionStatistics,
  ExportFormat,
  ExportResult,
} from '../types';
import { SessionState as SessionStateEnum, DEFAULT_SESSION_CONFIG } from '../types';
import { JSONExporter, TextExporter, SRTExporter, VTTExporter, CSVExporter } from '../utils/exporters';

/**
 * Session export data structure
 */
export interface SessionExport {
  /** Session metadata */
  metadata: SessionMetadata;
  /** All transcription results */
  transcripts: TranscriptionResult[];
  /** Concatenated final text */
  fullText: string;
  /** Recorded audio data if available */
  audioData?: ArrayBuffer;
}

/**
 * Manages a transcription session with support for recording and transcript management
 */
export class TranscriptionSession {
  /** Unique session identifier */
  public readonly id: string;

  /** Transcription provider instance */
  public readonly provider: ITranscriptionProvider;

  /** Session configuration */
  private config: Required<SessionConfig>;

  /** Collected transcription results */
  private transcripts: TranscriptionResult[] = [];

  /** Current session state */
  private state: SessionState = SessionStateEnum.IDLE;

  /** Max duration timer */
  private maxDurationTimer?: ReturnType<typeof setTimeout>;

  /** Silence timeout timer */
  private silenceTimer?: ReturnType<typeof setTimeout>;

  /** Session start timestamp */
  private startTime?: number;

  /**
   * Create a new TranscriptionSession
   * @param provider - Transcription provider to use
   * @param sessionConfig - Session configuration options
   */
  constructor(provider: ITranscriptionProvider, sessionConfig: SessionConfig = {}) {
    this.provider = provider;
    this.config = { ...DEFAULT_SESSION_CONFIG, ...sessionConfig };
    this.id = this.generateSessionId();
  }

  /**
   * Start the transcription session
   */
  async start(): Promise<void> {
    if (this.state !== SessionStateEnum.IDLE && this.state !== SessionStateEnum.STOPPED) {
      throw new Error(`Cannot start session in state: ${this.state}`);
    }

    this.state = SessionStateEnum.INITIALIZING;
    this.startTime = Date.now();

    try {
      await this.provider.start();
      this.state = SessionStateEnum.ACTIVE;
      this.setupTimers();
    } catch (error) {
      this.state = SessionStateEnum.ERROR;
      throw error;
    }
  }

  /**
   * Stop the transcription session
   */
  async stop(): Promise<void> {
    if (this.state === SessionStateEnum.STOPPED || this.state === SessionStateEnum.IDLE) {
      return;
    }

    this.state = SessionStateEnum.STOPPING;
    this.clearTimers();

    try {
      await this.provider.stop();
    } finally {
      this.state = SessionStateEnum.STOPPED;
    }
  }

  /**
   * Pause the transcription session
   */
  pause(): void {
    if (this.state !== SessionStateEnum.ACTIVE) {
      return;
    }

    this.provider.pause();
    this.state = SessionStateEnum.PAUSED;
    this.clearTimers();
  }

  /**
   * Resume the transcription session
   */
  resume(): void {
    if (this.state !== SessionStateEnum.PAUSED) {
      return;
    }

    this.provider.resume();
    this.state = SessionStateEnum.ACTIVE;
    this.setupTimers();
  }

  /**
   * Add a transcription result to the session
   * @param result - Transcription result to add
   */
  addTranscript(result: TranscriptionResult): void {
    this.transcripts.push(result);
    this.resetSilenceTimer();
  }

  /**
   * Get transcription results
   * @param finalOnly - If true, return only final results
   */
  getTranscripts(finalOnly: boolean = false): TranscriptionResult[] {
    if (finalOnly) {
      return this.transcripts.filter(t => t.isFinal);
    }
    return [...this.transcripts];
  }

  /**
   * Get concatenated text from all final transcripts
   */
  getFullText(): string {
    return this.transcripts
      .filter(t => t.isFinal)
      .map(t => t.text)
      .join(' ')
      .trim();
  }

  /**
   * Get the current session state
   */
  getState(): SessionState {
    return this.state;
  }

  /**
   * Export session data in raw format
   */
  exportRaw(): SessionExport {
    const metadata: SessionMetadata = {
      id: this.id,
      startTime: this.startTime || 0,
      endTime: this.state === SessionStateEnum.STOPPED ? Date.now() : undefined,
      duration: this.startTime ? Date.now() - this.startTime : 0,
      wordCount: this.getWordCount(),
      provider: this.provider.getState() as unknown as import('../types').TranscriptionProvider,
    };

    return {
      metadata,
      transcripts: this.getTranscripts(),
      fullText: this.getFullText(),
    };
  }

  /**
   * Export session data in specified format
   * @param format - Export format (json, text, srt, vtt, csv)
   */
  export(format: ExportFormat = 'json'): ExportResult {
    const transcripts = this.getTranscripts(true);
    const sessionData = { transcripts };
    const rawExport = this.exportRaw();

    let data: string;
    let mimeType: string;
    let extension: string;

    switch (format) {
      case 'json':
        data = JSONExporter.export({ metadata: rawExport.metadata, transcripts });
        mimeType = 'application/json';
        extension = 'json';
        break;
      case 'text':
        data = TextExporter.export(sessionData, {});
        mimeType = 'text/plain';
        extension = 'txt';
        break;
      case 'srt':
        data = SRTExporter.export(sessionData);
        mimeType = 'text/plain';
        extension = 'srt';
        break;
      case 'vtt':
        data = VTTExporter.export(sessionData);
        mimeType = 'text/vtt';
        extension = 'vtt';
        break;
      case 'csv':
        data = CSVExporter.export(sessionData, {});
        mimeType = 'text/csv';
        extension = 'csv';
        break;
      default:
        data = JSONExporter.export({ metadata: rawExport.metadata, transcripts });
        mimeType = 'application/json';
        extension = 'json';
    }

    return {
      format,
      data,
      filename: `transcript-${this.id}.${extension}`,
      mimeType,
    };
  }

  /**
   * Get session statistics
   */
  getStatistics(): SessionStatistics {
    const transcripts = this.getTranscripts(true);
    const wordCount = this.getWordCount();
    const durationMs = this.startTime ? Date.now() - this.startTime : 0;

    // Calculate average confidence
    let totalConfidence = 0;
    let confCount = 0;
    for (const t of transcripts) {
      if (t.confidence !== undefined) {
        totalConfidence += t.confidence;
        confCount++;
      }
    }
    const averageConfidence = confCount > 0 ? totalConfidence / confCount : 0;

    // Calculate speaking rate (words per minute)
    const durationMinutes = durationMs / 60000;
    const speakingRate = durationMinutes > 0 ? wordCount / durationMinutes : 0;

    return {
      wordCount,
      averageConfidence,
      speakingRate,
      silencePeriods: 0, // Would require VAD tracking
      durationMs,
      transcriptCount: transcripts.length,
    };
  }

  /**
   * Clear all transcripts
   */
  clear(): void {
    this.transcripts = [];
  }

  /**
   * Change the transcription language
   * Automatically handles stop/restart if session is active
   * @param language - New language code (e.g., 'en-US', 'es-ES')
   */
  async setLanguage(language: string): Promise<void> {
    await this.provider.setLanguage(language);
  }

  /**
   * Get the current transcription language
   * @returns Current language code
   */
  getLanguage(): string {
    return this.provider.getLanguage();
  }

  /**
   * Get the total word count from final transcripts
   */
  private getWordCount(): number {
    return this.transcripts
      .filter(t => t.isFinal)
      .reduce((count, t) => {
        const words = t.text.trim().split(/\s+/).filter(w => w.length > 0);
        return count + words.length;
      }, 0);
  }

  /**
   * Set up session timers (max duration, silence timeout)
   */
  private setupTimers(): void {
    // Max duration timer
    if (this.config.maxDuration > 0) {
      this.maxDurationTimer = setTimeout(() => {
        void this.stop();
      }, this.config.maxDuration);
    }

    // Silence timeout timer
    this.resetSilenceTimer();
  }

  /**
   * Reset the silence timeout timer
   */
  private resetSilenceTimer(): void {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
    }

    if (this.config.silenceTimeout > 0 && this.state === SessionStateEnum.ACTIVE) {
      this.silenceTimer = setTimeout(() => {
        void this.stop();
      }, this.config.silenceTimeout);
    }
  }

  /**
   * Clear all timers
   */
  private clearTimers(): void {
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = undefined;
    }
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = undefined;
    }
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return 'session-' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
