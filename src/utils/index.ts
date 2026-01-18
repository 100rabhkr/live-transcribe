// Audio processing utilities
export { AudioProcessor } from './AudioProcessor';
export { VoiceActivityDetector } from './VoiceActivityDetector';
export type { VADOptions } from './VoiceActivityDetector';
export { AudioLevelMonitor } from './AudioLevelMonitor';
export type { AudioLevelMonitorOptions } from './AudioLevelMonitor';
export { AudioBufferManager } from './AudioBufferManager';
export { AudioRecorder } from './AudioRecorder';
export type { AudioFormat } from './AudioRecorder';

// Storage adapters
export { LocalStorageAdapter, MemoryStorageAdapter } from './StorageAdapter';
export type { StorageAdapter } from './StorageAdapter';

// Exporters
export { JSONExporter, TextExporter, SRTExporter, VTTExporter, CSVExporter } from './exporters';

// Validators
export {
  validateTranscriptionConfig,
  validateAudioConfig,
  validateSessionConfig,
  validateLanguageCode,
  validateApiKey,
} from './validators';
export type { ValidationResult, ValidationError, ValidationWarning } from './validators';

// Browser compatibility
export {
  getBrowserInfo,
  checkWebSpeechAPISupport,
  checkWebSocketSupport,
  checkMediaDevicesSupport,
  checkAudioContextSupport,
  getFullCompatibilityReport,
} from './browserCheck';
export type { BrowserInfo, SupportCheck, CompatibilityReport } from './browserCheck';

// Timing utilities
export { debounce, throttle, sleep, timeout, retry, cancellableTimeout, setIntervalAsync } from './timing';
export type { RetryOptions } from './timing';

// Formatters
export {
  formatDuration,
  formatTimestamp,
  formatConfidence,
  formatFileSize,
  formatTranscriptForDisplay,
  formatAsPlainText,
  formatNumber,
  truncateText,
} from './formatters';
export type { TimestampFormat, DisplayOptions } from './formatters';

// Language utilities
export {
  getSupportedLanguages,
  normalizeLanguageCode,
  getLanguageName,
  getNativeLanguageName,
  detectBrowserLanguage,
  isLanguageSupported,
  getBestMatchingLanguage,
} from './languageUtils';
export type { LanguageInfo } from './languageUtils';

// Helper functions
export {
  generateId,
  deepClone,
  mergeDeep,
  isFunction,
  isObject,
  isEmpty,
  pick,
  omit,
  waitFor,
  groupBy,
  clamp,
  round,
} from './helpers';

// Audio utilities
export {
  calculateBitrate,
  estimateAudioSize,
  getOptimalBufferSize,
  validateAudioFormat,
  calculateRMS,
  calculatePeak,
  dbToLinear,
  linearToDb,
  isSilence,
  getAudioConstraints,
  samplesToDuration,
  durationToSamples,
} from './audioUtils';
export type { AudioFormatInfo } from './audioUtils';
