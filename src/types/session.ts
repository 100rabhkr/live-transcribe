import type { TranscriptionProvider } from './config';

/**
 * Possible states of a transcription session
 */
export enum SessionState {
  /** Session has not started */
  IDLE = 'idle',
  /** Session is initializing (connecting to provider, requesting mic access) */
  INITIALIZING = 'initializing',
  /** Session is actively transcribing */
  ACTIVE = 'active',
  /** Session is paused */
  PAUSED = 'paused',
  /** Session is stopping */
  STOPPING = 'stopping',
  /** Session has stopped */
  STOPPED = 'stopped',
  /** Session encountered an error */
  ERROR = 'error',
}

/**
 * Configuration options for a transcription session
 */
export interface SessionConfig {
  /** Whether to record audio during the session (default: false) */
  recordAudio?: boolean;
  /** Maximum session duration in milliseconds */
  maxDuration?: number;
  /** Auto-stop after silence duration in milliseconds */
  silenceTimeout?: number;
  /** Enable Voice Activity Detection (default: false) */
  enableVAD?: boolean;
  /** VAD sensitivity threshold (0-1, default: 0.5) */
  vadThreshold?: number;
}

/**
 * Metadata about a transcription session
 */
export interface SessionMetadata {
  /** Unique session identifier */
  id: string;
  /** Session start time (Unix timestamp) */
  startTime: number;
  /** Session end time (Unix timestamp) */
  endTime?: number;
  /** Session duration in milliseconds */
  duration?: number;
  /** Total word count in the session */
  wordCount: number;
  /** Provider used for the session */
  provider: TranscriptionProvider;
}

/**
 * Default session configuration values
 */
export const DEFAULT_SESSION_CONFIG: Required<SessionConfig> = {
  recordAudio: false,
  maxDuration: 0, // 0 means no limit
  silenceTimeout: 0, // 0 means no auto-stop
  enableVAD: false,
  vadThreshold: 0.5,
};

/**
 * Statistics for all managed sessions
 */
export interface SessionStats {
  /** Total number of sessions */
  totalSessions: number;
  /** Number of currently active sessions */
  activeSessions: number;
  /** Total number of transcripts across all sessions */
  totalTranscripts: number;
  /** Total duration across all sessions in ms */
  totalDuration: number;
  /** Average confidence score */
  averageConfidence: number;
}

/**
 * Statistics for a single session
 */
export interface SessionStatistics {
  /** Total word count */
  wordCount: number;
  /** Average confidence score */
  averageConfidence: number;
  /** Speaking rate in words per minute */
  speakingRate: number;
  /** Number of silence periods */
  silencePeriods: number;
  /** Total duration in milliseconds */
  durationMs: number;
  /** Number of transcripts */
  transcriptCount: number;
}

/**
 * Options for merging transcripts
 */
export interface MergeOptions {
  /** Separator between transcripts */
  separator?: string;
  /** Include timestamps */
  includeTimestamps?: boolean;
  /** Include speaker labels */
  includeSpeakers?: boolean;
  /** Only include final transcripts */
  finalOnly?: boolean;
}

/**
 * Supported export formats
 */
export type ExportFormat = 'json' | 'text' | 'srt' | 'vtt' | 'csv';

/**
 * Result of exporting a session
 */
export interface ExportResult {
  /** Export format used */
  format: ExportFormat;
  /** Exported data */
  data: string | ArrayBuffer;
  /** Suggested filename */
  filename: string;
  /** MIME type */
  mimeType: string;
}

/**
 * Data structure for importing a session
 */
export interface SessionImport {
  /** Session metadata */
  metadata: SessionMetadata;
  /** Transcript results */
  transcripts: import('./transcription').TranscriptionResult[];
  /** Session configuration */
  config: SessionConfig;
}

/**
 * Full session export data
 */
export interface SessionExportData {
  /** Export version */
  version: string;
  /** Session data */
  session: SessionImport;
  /** Export timestamp */
  exportedAt: number;
}

/**
 * Options for text export
 */
export interface TextExportOptions {
  /** Include timestamps */
  includeTimestamps?: boolean;
  /** Include speaker labels */
  includeSpeakers?: boolean;
  /** Include confidence scores */
  includeConfidence?: boolean;
  /** Add paragraph breaks */
  paragraphBreaks?: boolean;
}

/**
 * Options for CSV export
 */
export interface CSVExportOptions {
  /** Column delimiter */
  delimiter?: string;
  /** Include header row */
  includeHeaders?: boolean;
  /** Columns to include */
  columns?: string[];
}
