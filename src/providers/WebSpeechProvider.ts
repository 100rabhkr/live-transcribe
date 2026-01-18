import { BaseTranscriber } from '../core/BaseTranscriber';
import type { TranscriptionConfig, TranscriptionResult, ProviderCapabilities } from '../types';
import {
  SessionState,
  TranscriptionError,
  ErrorCode,
  TranscriptionProvider,
} from '../types';

/**
 * Web Speech API type declarations
 */
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

/**
 * SpeechRecognition interfaces for TypeScript
 */
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  grammars: unknown;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onspeechstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onspeechend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onaudiostart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onaudioend: ((this: SpeechRecognition, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare let SpeechRecognition: {
  prototype: SpeechRecognition;
  new (): SpeechRecognition;
};

/**
 * Transcription provider using browser's native Web Speech API
 * Works in Chrome, Edge, and Safari without requiring API keys
 */
export class WebSpeechProvider extends BaseTranscriber {
  /** Speech recognition instance */
  private recognition: SpeechRecognition | null = null;

  /** Media stream from microphone */
  private mediaStream: MediaStream | null = null;

  /** Audio context for analysis */
  private audioContext: AudioContext | null = null;

  /** Audio analyser for VAD */
  private analyser: AnalyserNode | null = null;

  /** Script processor for audio level monitoring */
  private audioLevelInterval: ReturnType<typeof setInterval> | null = null;

  /** Whether recognition is being restarted automatically */
  private isRestarting: boolean = false;

  /** Retry count for auto-restart */
  private retryCount: number = 0;

  /** Maximum retry attempts */
  private readonly maxRetries: number = 3;

  /** Provider capabilities */
  public static readonly capabilities: ProviderCapabilities = {
    supportsInterim: true,
    supportsWordTimestamps: false,
    supportsSpeakerDiarization: false,
    supportsPunctuation: false,
    supportsLanguageDetection: false,
    supportedLanguages: [
      'en-US', 'en-GB', 'en-AU', 'en-CA', 'en-IN',
      'es-ES', 'es-MX', 'fr-FR', 'de-DE', 'it-IT',
      'pt-BR', 'pt-PT', 'ja-JP', 'ko-KR', 'zh-CN',
      'zh-TW', 'ru-RU', 'ar-SA', 'hi-IN', 'nl-NL',
    ],
  };

  /**
   * Create a new WebSpeechProvider
   * @param config - Transcription configuration
   */
  constructor(config: Omit<TranscriptionConfig, 'provider'> & { provider?: TranscriptionProvider }) {
    super({ ...config, provider: TranscriptionProvider.WebSpeechAPI });
  }

  /**
   * Check if Web Speech API is supported in the current environment
   */
  isSupported(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  /**
   * Initialize the Web Speech API provider
   */
  async initialize(): Promise<void> {
    if (!this.isSupported()) {
      throw new TranscriptionError(
        'Web Speech API is not supported in this browser',
        ErrorCode.UNSUPPORTED_BROWSER,
        TranscriptionProvider.WebSpeechAPI
      );
    }

    this.setState(SessionState.INITIALIZING);

    try {
      // Request microphone access first
      await this.getMicrophoneAccess();

      // Create speech recognition instance
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognitionClass();

      // Configure recognition
      this.recognition.continuous = true;
      this.recognition.interimResults = this.config.interimResults ?? true;
      this.recognition.lang = this.config.language || 'en-US';
      this.recognition.maxAlternatives = 1;

      // Set up event handlers
      this.setupEventHandlers();

      // Set up audio level monitoring if VAD is enabled
      if (this.config.providerOptions?.enableVAD) {
        this.setupAudioLevelMonitoring();
      }
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Start transcription
   */
  async start(): Promise<void> {
    if (!this.recognition) {
      await this.initialize();
    }

    if (this.state === SessionState.ACTIVE) {
      return;
    }

    try {
      this.recognition!.start();
      this.retryCount = 0;
    } catch (error) {
      // Recognition might already be started
      if ((error as Error).message?.includes('already started')) {
        return;
      }
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Stop transcription
   */
  async stop(): Promise<void> {
    if (this.state === SessionState.STOPPED || this.state === SessionState.IDLE) {
      return;
    }

    this.setState(SessionState.STOPPING);
    this.isRestarting = false;

    try {
      if (this.recognition) {
        this.recognition.stop();
      }

      this.stopAudioLevelMonitoring();
      this.stopMediaStream();

      this.setState(SessionState.STOPPED);
      this.emit('stop');
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Pause transcription
   */
  pause(): void {
    if (this.state !== SessionState.ACTIVE) {
      return;
    }

    this.isRestarting = false;

    try {
      if (this.recognition) {
        this.recognition.stop();
      }
      this.setState(SessionState.PAUSED);
      this.emit('pause');
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Resume transcription
   */
  resume(): void {
    if (this.state !== SessionState.PAUSED) {
      return;
    }

    try {
      if (this.recognition) {
        this.recognition.start();
      }
      this.setState(SessionState.ACTIVE);
      this.emit('resume');
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Send audio data - not supported by Web Speech API
   * @param _audioData - Audio data (unused)
   */
  sendAudio(_audioData: ArrayBuffer): void {
    console.warn('WebSpeechProvider does not support external audio input. Audio data is captured directly from the microphone.');
  }

  /**
   * Clean up all resources
   */
  async cleanup(): Promise<void> {
    this.isRestarting = false;

    // Stop recognition
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore errors during cleanup
      }
      this.recognition.onstart = null;
      this.recognition.onend = null;
      this.recognition.onerror = null;
      this.recognition.onresult = null;
      this.recognition.onspeechstart = null;
      this.recognition.onspeechend = null;
      this.recognition = null;
    }

    // Stop audio monitoring
    this.stopAudioLevelMonitoring();

    // Close audio context
    if (this.audioContext) {
      try {
        await this.audioContext.close();
      } catch {
        // Ignore errors
      }
      this.audioContext = null;
      this.analyser = null;
    }

    // Stop media stream
    this.stopMediaStream();

    // Remove all event listeners
    this.removeAllListeners();
  }

  /**
   * Get provider capabilities
   */
  getCapabilities(): ProviderCapabilities {
    return WebSpeechProvider.capabilities;
  }

  // ==================== Language Switching ====================

  /**
   * Restart with new language - optimized for Web Speech API
   * Performs a quick stop/start cycle to apply new language
   */
  protected async restartWithNewLanguage(): Promise<void> {
    if (!this.recognition) {
      return;
    }

    // Remember we're doing a language switch restart
    const wasActive = this.state === SessionState.ACTIVE;
    this.isRestarting = true;

    try {
      // Stop current recognition
      this.recognition.stop();

      // Wait for stop to complete
      await new Promise<void>(resolve => setTimeout(resolve, 50));

      // Update language setting
      this.recognition.lang = this.config.language || 'en-US';

      // Restart if was active
      if (wasActive) {
        this.recognition.start();
      }
    } catch (error) {
      this.handleError(error as Error);
    } finally {
      this.isRestarting = false;
    }
  }

  /**
   * Apply language change when paused
   */
  protected async applyLanguageChange(): Promise<void> {
    if (this.recognition) {
      this.recognition.lang = this.config.language || 'en-US';
    }
  }

  // ==================== Private Methods ====================

  /**
   * Set up event handlers for speech recognition
   */
  private setupEventHandlers(): void {
    if (!this.recognition) return;

    this.recognition.onstart = (): void => {
      this.setState(SessionState.ACTIVE);
      this.emit('start');
    };

    this.recognition.onend = (): void => {
      this.handleRecognitionEnd();
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent): void => {
      this.handleRecognitionError(event);
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent): void => {
      this.processRecognitionResult(event);
    };

    this.recognition.onspeechstart = (): void => {
      this.emit('speech');
    };

    this.recognition.onspeechend = (): void => {
      this.emit('silence');
    };
  }

  /**
   * Process speech recognition results
   */
  private processRecognitionResult(event: SpeechRecognitionEvent): void {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const alternative = result[0];

      if (!alternative) continue;

      const transcriptionResult: TranscriptionResult = {
        text: alternative.transcript,
        isFinal: result.isFinal,
        confidence: alternative.confidence,
        timestamp: Date.now(),
        language: this.config.language,
      };

      this.handleTranscript(transcriptionResult);
    }
  }

  /**
   * Handle recognition end event
   */
  private handleRecognitionEnd(): void {
    // Don't restart if we're intentionally stopping or paused
    if (
      this.state === SessionState.STOPPING ||
      this.state === SessionState.STOPPED ||
      this.state === SessionState.PAUSED ||
      this.state === SessionState.ERROR
    ) {
      return;
    }

    // Auto-restart for continuous mode
    if (this.state === SessionState.ACTIVE && !this.isRestarting) {
      this.isRestarting = true;

      if (this.retryCount < this.maxRetries) {
        this.retryCount++;
        setTimeout(() => {
          if (this.recognition && this.state === SessionState.ACTIVE) {
            try {
              this.recognition.start();
            } catch (error) {
              this.handleError(error as Error);
            }
          }
          this.isRestarting = false;
        }, 100);
      } else {
        // Max retries exceeded
        this.setState(SessionState.STOPPED);
        this.emit('stop');
      }
    }
  }

  /**
   * Handle recognition errors
   */
  private handleRecognitionError(event: SpeechRecognitionErrorEvent): void {
    let errorCode: ErrorCode;
    let shouldStop = false;

    switch (event.error) {
      case 'no-speech':
        // Not a critical error, just log it
        console.warn('No speech detected');
        return;

      case 'audio-capture':
      case 'not-allowed':
        errorCode = ErrorCode.MICROPHONE_ACCESS_DENIED;
        shouldStop = true;
        break;

      case 'network':
        errorCode = ErrorCode.NETWORK_ERROR;
        break;

      case 'aborted':
        // User aborted, not an error
        return;

      case 'service-not-allowed':
        errorCode = ErrorCode.UNSUPPORTED_BROWSER;
        shouldStop = true;
        break;

      default:
        errorCode = ErrorCode.PROVIDER_ERROR;
    }

    const error = new TranscriptionError(
      event.message || `Speech recognition error: ${event.error}`,
      errorCode,
      TranscriptionProvider.WebSpeechAPI,
      { originalError: event.error }
    );

    if (shouldStop) {
      this.handleError(error);
    } else {
      // Emit error but continue
      this.emit('error', error);
    }
  }

  /**
   * Request microphone access
   */
  private async getMicrophoneAccess(): Promise<void> {
    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: this.config.audioConfig?.sampleRate || 16000,
        },
      };

      this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      const err = error as Error;
      throw new TranscriptionError(
        err.message || 'Microphone access denied',
        ErrorCode.MICROPHONE_ACCESS_DENIED,
        TranscriptionProvider.WebSpeechAPI,
        error
      );
    }
  }

  /**
   * Stop media stream tracks
   */
  private stopMediaStream(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
  }

  /**
   * Set up audio level monitoring for VAD
   */
  private setupAudioLevelMonitoring(): void {
    if (!this.mediaStream) return;

    try {
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      this.audioLevelInterval = setInterval(() => {
        if (this.analyser && this.state === SessionState.ACTIVE) {
          this.analyser.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
          const normalizedLevel = average / 255;
          this.emit('audioLevel', normalizedLevel);
        }
      }, 100);
    } catch (error) {
      console.warn('Failed to set up audio level monitoring:', error);
    }
  }

  /**
   * Stop audio level monitoring
   */
  private stopAudioLevelMonitoring(): void {
    if (this.audioLevelInterval) {
      clearInterval(this.audioLevelInterval);
      this.audioLevelInterval = null;
    }
  }
}
