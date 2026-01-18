// Transcription types
export type { TranscriptionResult, TranscriptionSegment, Word } from './transcription';

// Configuration types
export {
  TranscriptionProvider,
  AudioEncoding,
  DEFAULT_AUDIO_CONFIG,
  DEFAULT_TRANSCRIPTION_CONFIG,
} from './config';
export type { AudioConfig, TranscriptionConfig } from './config';

// Session types
export { SessionState, DEFAULT_SESSION_CONFIG } from './session';
export type {
  SessionConfig,
  SessionMetadata,
  SessionStats,
  SessionStatistics,
  MergeOptions,
  ExportFormat,
  ExportResult,
  SessionImport,
  SessionExportData,
  TextExportOptions,
  CSVExportOptions,
} from './session';

// Event types
export { ErrorCode, TranscriptionError } from './events';
export type { TranscriptionEvents, TranscriptionEventName } from './events';

// Provider types
export type {
  ITranscriptionProvider,
  ProviderCapabilities,
  ProviderInfo,
} from './provider';
