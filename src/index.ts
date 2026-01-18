/**
 * Live Transcribe - Professional live speech transcription library
 * @module live-transcribe
 */

// Core exports
export { EventEmitter } from './core/EventEmitter';
export { BaseTranscriber } from './core/BaseTranscriber';
export { TranscriptionSession, type SessionExport } from './core/TranscriptionSession';
export { SessionManager, type SessionManagerOptions } from './core/SessionManager';

// Provider exports
export { WebSpeechProvider } from './providers/WebSpeechProvider';
export { DeepgramProvider, type DeepgramOptions } from './providers/DeepgramProvider';
export { AssemblyAIProvider, type AssemblyAIOptions } from './providers/AssemblyAIProvider';

// Type exports
export * from './types';

// Utility exports
export * from './utils';

// Import types for factory functions
import type {
  TranscriptionConfig,
  SessionConfig,
  ITranscriptionProvider,
  TranscriptionResult,
} from './types';
import {
  TranscriptionProvider,
  TranscriptionError,
  ErrorCode,
} from './types';
import { WebSpeechProvider } from './providers/WebSpeechProvider';
import { DeepgramProvider } from './providers/DeepgramProvider';
import { AssemblyAIProvider } from './providers/AssemblyAIProvider';
import { TranscriptionSession } from './core/TranscriptionSession';
import { SessionManager } from './core/SessionManager';
import { BaseTranscriber } from './core/BaseTranscriber';

/**
 * Library version
 */
export const VERSION = '0.1.0';

/**
 * Library name
 */
export const LIBRARY_NAME = 'live-transcribe';

/**
 * Quick start options for simplified initialization
 */
export interface QuickStartOptions {
  /** Transcription provider (default: auto-detect) */
  provider?: TranscriptionProvider;
  /** API key for cloud providers */
  apiKey?: string;
  /** Language code (default: 'en-US') */
  language?: string;
  /** Callback for transcript events */
  onTranscript?: (result: TranscriptionResult) => void;
  /** Callback for error events */
  onError?: (error: TranscriptionError) => void;
  /** Callback when transcription starts */
  onStart?: () => void;
  /** Callback when transcription stops */
  onStop?: () => void;
  /** Enable interim results (default: true) */
  interimResults?: boolean;
  /** Enable audio recording */
  recordAudio?: boolean;
}

/**
 * Create a transcription provider instance
 * @param config - Transcription configuration
 * @returns Configured provider instance
 * @example
 * ```typescript
 * const provider = createTranscriber({
 *   provider: TranscriptionProvider.WebSpeechAPI,
 *   language: 'en-US'
 * });
 * ```
 */
export function createTranscriber(config: TranscriptionConfig): ITranscriptionProvider {
  switch (config.provider) {
    case TranscriptionProvider.WebSpeechAPI:
      return new WebSpeechProvider(config);

    case TranscriptionProvider.Deepgram:
      if (!config.apiKey) {
        throw new TranscriptionError(
          'API key is required for Deepgram provider',
          ErrorCode.INVALID_CONFIG,
          TranscriptionProvider.Deepgram
        );
      }
      return new DeepgramProvider(config);

    case TranscriptionProvider.AssemblyAI:
      if (!config.apiKey) {
        throw new TranscriptionError(
          'API key is required for AssemblyAI provider',
          ErrorCode.INVALID_CONFIG,
          TranscriptionProvider.AssemblyAI
        );
      }
      return new AssemblyAIProvider(config);

    case TranscriptionProvider.Custom:
      throw new TranscriptionError(
        'Custom provider requires manual implementation',
        ErrorCode.INVALID_CONFIG
      );

    default:
      throw new TranscriptionError(
        `Unsupported provider: ${config.provider}`,
        ErrorCode.INVALID_CONFIG
      );
  }
}

/**
 * Create a transcription session with a configured provider
 * @param config - Transcription configuration
 * @param sessionConfig - Optional session configuration
 * @returns Configured TranscriptionSession
 * @example
 * ```typescript
 * const session = createSession({
 *   provider: TranscriptionProvider.Deepgram,
 *   apiKey: 'your-api-key',
 *   language: 'en-US'
 * }, {
 *   recordAudio: true
 * });
 * ```
 */
export function createSession(
  config: TranscriptionConfig,
  sessionConfig?: SessionConfig
): TranscriptionSession {
  const provider = createTranscriber(config);
  return new TranscriptionSession(provider, sessionConfig);
}

/**
 * Quick start transcription with minimal configuration
 * Auto-detects the best available provider and handles initialization
 * @param options - Quick start options
 * @returns Ready-to-use TranscriptionSession
 * @example
 * ```typescript
 * const session = await quickStart({
 *   language: 'en-US',
 *   onTranscript: (result) => console.log(result.text),
 *   onError: (error) => console.error(error)
 * });
 *
 * // Session is already started and transcribing
 * // Stop when done:
 * await session.stop();
 * ```
 */
export async function quickStart(options: QuickStartOptions = {}): Promise<TranscriptionSession> {
  const {
    provider: requestedProvider,
    apiKey,
    language = 'en-US',
    onTranscript,
    onError,
    onStart,
    onStop,
    interimResults = true,
    recordAudio = false,
  } = options;

  // Auto-detect provider if not specified
  let provider = requestedProvider;
  if (!provider) {
    if (apiKey) {
      // If API key provided, default to Deepgram
      provider = TranscriptionProvider.Deepgram;
    } else if (typeof window !== 'undefined') {
      // Browser without API key: use Web Speech API
      const hasWebSpeech = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
      if (hasWebSpeech) {
        provider = TranscriptionProvider.WebSpeechAPI;
      } else {
        throw new TranscriptionError(
          'No speech recognition available. Provide an API key for Deepgram or AssemblyAI.',
          ErrorCode.UNSUPPORTED_BROWSER
        );
      }
    } else {
      throw new TranscriptionError(
        'Provider must be specified in Node.js environment',
        ErrorCode.INVALID_CONFIG
      );
    }
  }

  // Create configuration
  const transcriptionConfig: TranscriptionConfig = {
    provider,
    apiKey,
    language,
    interimResults,
  };

  const sessionConfig: SessionConfig = {
    recordAudio,
  };

  // Create provider and session
  const transcriber = createTranscriber(transcriptionConfig) as BaseTranscriber;
  const session = new TranscriptionSession(transcriber, sessionConfig);

  // Set up event handlers
  if (onTranscript) {
    transcriber.on('transcript', onTranscript);
  }
  if (onError) {
    transcriber.on('error', onError);
  }
  if (onStart) {
    transcriber.on('start', onStart);
  }
  if (onStop) {
    transcriber.on('stop', onStop);
  }

  // Initialize and start
  try {
    await transcriber.initialize();
    await session.start();
  } catch (error) {
    if (onError && error instanceof TranscriptionError) {
      onError(error);
    }
    throw error;
  }

  return session;
}

/**
 * Check if a specific provider is supported in the current environment
 * @param provider - Provider to check
 * @returns True if provider is supported
 */
export function isProviderSupported(provider: TranscriptionProvider): boolean {
  switch (provider) {
    case TranscriptionProvider.WebSpeechAPI:
      return new WebSpeechProvider({ provider }).isSupported();
    case TranscriptionProvider.Deepgram:
      return new DeepgramProvider({ provider, apiKey: 'test' }).isSupported();
    case TranscriptionProvider.AssemblyAI:
      return new AssemblyAIProvider({ provider, apiKey: 'test' }).isSupported();
    default:
      return false;
  }
}

/**
 * Get list of supported providers in current environment
 * @returns Array of supported providers
 */
export function getSupportedProviders(): TranscriptionProvider[] {
  const providers: TranscriptionProvider[] = [];

  if (isProviderSupported(TranscriptionProvider.WebSpeechAPI)) {
    providers.push(TranscriptionProvider.WebSpeechAPI);
  }
  if (isProviderSupported(TranscriptionProvider.Deepgram)) {
    providers.push(TranscriptionProvider.Deepgram);
  }
  if (isProviderSupported(TranscriptionProvider.AssemblyAI)) {
    providers.push(TranscriptionProvider.AssemblyAI);
  }

  return providers;
}

// Default export for convenience
export default {
  VERSION,
  LIBRARY_NAME,
  createTranscriber,
  createSession,
  quickStart,
  isProviderSupported,
  getSupportedProviders,
  TranscriptionProvider,
  WebSpeechProvider,
  DeepgramProvider,
  AssemblyAIProvider,
  TranscriptionSession,
  SessionManager,
};
