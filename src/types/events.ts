import type { TranscriptionResult } from './transcription';
import type { SessionState } from './session';
import type { TranscriptionProvider } from './config';

/**
 * Error codes for transcription errors
 */
export enum ErrorCode {
  /** Failed to initialize the provider */
  INITIALIZATION_FAILED = 'initialization_failed',
  /** Failed to connect to the transcription service */
  CONNECTION_FAILED = 'connection_failed',
  /** API key invalid or authentication failed */
  AUTHENTICATION_FAILED = 'authentication_failed',
  /** Microphone access was denied by the user */
  MICROPHONE_ACCESS_DENIED = 'microphone_access_denied',
  /** Browser does not support required features */
  UNSUPPORTED_BROWSER = 'unsupported_browser',
  /** Network error during transcription */
  NETWORK_ERROR = 'network_error',
  /** Provider-specific error */
  PROVIDER_ERROR = 'provider_error',
  /** Invalid configuration provided */
  INVALID_CONFIG = 'invalid_config',
  /** Session has expired */
  SESSION_EXPIRED = 'session_expired',
  /** Unknown error occurred */
  UNKNOWN_ERROR = 'unknown_error',
}

/**
 * Custom error class for transcription errors
 */
export class TranscriptionError extends Error {
  /** Error code identifying the type of error */
  public readonly code: ErrorCode;
  /** Provider that generated the error */
  public readonly provider?: TranscriptionProvider;
  /** Additional error details */
  public readonly details?: unknown;

  constructor(
    message: string,
    code: ErrorCode,
    provider?: TranscriptionProvider,
    details?: unknown
  ) {
    super(message);
    this.name = 'TranscriptionError';
    this.code = code;
    this.provider = provider;
    this.details = details;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, TranscriptionError);
    }
  }
}

/**
 * Event map for transcription events
 * Used for type-safe event handling
 */
export interface TranscriptionEvents {
  /** Emitted for any transcription result (interim or final) */
  transcript: (result: TranscriptionResult) => void;
  /** Emitted for interim (non-final) transcription results */
  interim: (result: TranscriptionResult) => void;
  /** Emitted for final transcription results */
  final: (result: TranscriptionResult) => void;
  /** Emitted when transcription starts */
  start: () => void;
  /** Emitted when transcription stops */
  stop: () => void;
  /** Emitted when transcription is paused */
  pause: () => void;
  /** Emitted when transcription is resumed */
  resume: () => void;
  /** Emitted when an error occurs */
  error: (error: TranscriptionError) => void;
  /** Emitted when session state changes */
  stateChange: (state: SessionState) => void;
  /** Emitted with current audio level (0-1) */
  audioLevel: (level: number) => void;
  /** Emitted when silence is detected */
  silence: () => void;
  /** Emitted when speech is detected */
  speech: () => void;
  /** Emitted when language is changed */
  languageChange: (change: { from: string | undefined; to: string }) => void;
  /** Index signature for extensibility */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: (...args: any[]) => void;
}

/**
 * Type for event names
 */
export type TranscriptionEventName = keyof TranscriptionEvents;
