import { BaseTranscriber } from '../core/BaseTranscriber';
import type {
  TranscriptionConfig,
  TranscriptionResult,
  Word,
  ProviderCapabilities,
} from '../types';
import {
  SessionState,
  TranscriptionError,
  ErrorCode,
  TranscriptionProvider,
} from '../types';

/** Deepgram WebSocket API endpoint */
const DEEPGRAM_WS_URL = 'wss://api.deepgram.com/v1/listen';

/** Keep-alive interval in milliseconds */
const KEEP_ALIVE_INTERVAL = 5000;

/** Initial reconnect delay in milliseconds */
const RECONNECT_DELAY = 1000;

/**
 * Deepgram-specific configuration options
 */
export interface DeepgramOptions {
  /** Deepgram model to use */
  model?: 'nova-2' | 'nova' | 'enhanced' | 'base';
  /** Model tier */
  tier?: 'nova' | 'enhanced' | 'base';
  /** Model version */
  version?: 'latest' | string;
  /** Enable punctuation */
  punctuate?: boolean;
  /** Enable speaker diarization */
  diarize?: boolean;
  /** Enable multichannel processing */
  multichannel?: boolean;
  /** Number of alternative transcripts */
  alternatives?: number;
  /** Convert numbers to numerals */
  numerals?: boolean;
  /** Search terms to boost */
  search?: string[];
  /** Words to replace */
  replace?: string[];
  /** Keywords to boost */
  keywords?: string[];
  /** Endpointing timeout in milliseconds */
  endpointing?: number;
  /** Enable smart formatting */
  smartFormat?: boolean;
}

/**
 * Deepgram WebSocket message types
 */
interface DeepgramMessage {
  type: string;
  channel?: {
    alternatives: Array<{
      transcript: string;
      confidence: number;
      words?: Array<{
        word: string;
        start: number;
        end: number;
        confidence: number;
        speaker?: number;
      }>;
    }>;
  };
  is_final?: boolean;
  speech_final?: boolean;
  metadata?: {
    request_id: string;
    model_info?: {
      name: string;
      version: string;
    };
  };
  error?: {
    message: string;
    code?: string;
  };
}

/**
 * Transcription provider using Deepgram's WebSocket streaming API
 * Provides high-accuracy transcription with word-level timestamps
 */
export class DeepgramProvider extends BaseTranscriber {
  /** WebSocket connection */
  private socket: WebSocket | null = null;

  /** Media stream from microphone */
  private mediaStream: MediaStream | null = null;

  /** Audio context for processing */
  private audioContext: AudioContext | null = null;

  /** Audio processor node */
  private processor: ScriptProcessorNode | null = null;

  /** Connection attempt counter */
  private connectionAttempts: number = 0;

  /** Maximum reconnection attempts */
  private readonly maxRetries: number = 3;

  /** Reconnection timeout */
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

  /** Keep-alive interval */
  private keepAliveInterval: ReturnType<typeof setInterval> | null = null;

  /** Flag indicating if connection is ready */
  private isConnectionReady: boolean = false;

  /** Flag for intentional close */
  private isIntentionalClose: boolean = false;

  /** Provider capabilities */
  public static readonly capabilities: ProviderCapabilities = {
    supportsInterim: true,
    supportsWordTimestamps: true,
    supportsSpeakerDiarization: true,
    supportsPunctuation: true,
    supportsLanguageDetection: true,
    supportedLanguages: [
      'en', 'en-US', 'en-GB', 'en-AU', 'en-IN',
      'es', 'es-ES', 'es-419',
      'fr', 'fr-FR', 'fr-CA',
      'de', 'de-DE',
      'it', 'it-IT',
      'pt', 'pt-BR', 'pt-PT',
      'nl', 'nl-NL',
      'ja', 'ja-JP',
      'ko', 'ko-KR',
      'zh', 'zh-CN', 'zh-TW',
      'ru', 'ru-RU',
      'uk', 'uk-UA',
      'hi', 'hi-IN',
      'tr', 'tr-TR',
      'pl', 'pl-PL',
      'sv', 'sv-SE',
      'da', 'da-DK',
      'no', 'no-NO',
      'fi', 'fi-FI',
    ],
  };

  /**
   * Create a new DeepgramProvider
   * @param config - Transcription configuration with API key
   */
  constructor(config: Omit<TranscriptionConfig, 'provider'> & { provider?: TranscriptionProvider }) {
    super({ ...config, provider: TranscriptionProvider.Deepgram });
  }

  /**
   * Check if Deepgram provider is supported
   */
  isSupported(): boolean {
    if (typeof window === 'undefined') {
      // Node.js environment - check for WebSocket
      return typeof WebSocket !== 'undefined';
    }
    return !!(
      typeof WebSocket !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)
    );
  }

  /**
   * Initialize the Deepgram provider
   */
  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new TranscriptionError(
        'Deepgram API key is required',
        ErrorCode.INVALID_CONFIG,
        TranscriptionProvider.Deepgram
      );
    }

    if (!this.isSupported()) {
      throw new TranscriptionError(
        'Deepgram provider is not supported in this environment',
        ErrorCode.UNSUPPORTED_BROWSER,
        TranscriptionProvider.Deepgram
      );
    }

    this.setState(SessionState.INITIALIZING);
    this.isConnectionReady = false;
    this.isIntentionalClose = false;

    try {
      await this.setupWebSocket();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Start transcription
   */
  async start(): Promise<void> {
    if (!this.socket || !this.isConnectionReady) {
      await this.initialize();
    }

    if (this.state === SessionState.ACTIVE) {
      return;
    }

    try {
      await this.getMicrophoneAccess();
      this.setupAudioProcessing();
      this.setState(SessionState.ACTIVE);
      this.emit('start');
    } catch (error) {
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
    this.isIntentionalClose = true;

    // Clear keep-alive
    this.stopKeepAlive();

    // Send close message to Deepgram
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify({ type: 'CloseStream' }));
        // Wait briefly for final results
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch {
        // Ignore send errors during close
      }
    }

    // Close WebSocket
    this.closeWebSocket();

    // Stop audio processing
    this.stopAudioProcessing();

    // Release microphone
    this.stopMediaStream();

    this.setState(SessionState.STOPPED);
    this.emit('stop');
  }

  /**
   * Pause transcription
   */
  pause(): void {
    if (this.state !== SessionState.ACTIVE) {
      return;
    }

    this.stopAudioProcessing();
    this.setState(SessionState.PAUSED);
    this.emit('pause');
  }

  /**
   * Resume transcription
   */
  resume(): void {
    if (this.state !== SessionState.PAUSED) {
      return;
    }

    if (this.mediaStream && this.audioContext) {
      this.setupAudioProcessing();
    }

    this.setState(SessionState.ACTIVE);
    this.emit('resume');
  }

  /**
   * Send audio data through WebSocket
   * @param audioData - Raw audio data as ArrayBuffer
   */
  sendAudio(audioData: ArrayBuffer): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN && this.state === SessionState.ACTIVE) {
      this.socket.send(audioData);
      this.recordAudioData(audioData);
    }
  }

  /**
   * Clean up all resources
   */
  async cleanup(): Promise<void> {
    this.isIntentionalClose = true;

    // Clear timeouts and intervals
    this.stopKeepAlive();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    // Close WebSocket
    this.closeWebSocket();

    // Stop audio processing
    this.stopAudioProcessing();

    // Close audio context
    if (this.audioContext) {
      try {
        await this.audioContext.close();
      } catch {
        // Ignore errors
      }
      this.audioContext = null;
    }

    // Stop media stream
    this.stopMediaStream();

    // Reset state
    this.connectionAttempts = 0;
    this.isConnectionReady = false;

    // Remove all listeners
    this.removeAllListeners();
  }

  /**
   * Get provider capabilities
   */
  getCapabilities(): ProviderCapabilities {
    return DeepgramProvider.capabilities;
  }

  // ==================== Private Methods ====================

  /**
   * Build WebSocket URL with query parameters
   */
  private buildWebSocketUrl(): string {
    const params = new URLSearchParams();
    const options = (this.config.providerOptions || {}) as DeepgramOptions;

    // Model configuration
    params.set('model', options.model || 'nova-2');
    if (options.version) params.set('version', options.version);
    if (options.tier) params.set('tier', options.tier);

    // Language
    if (this.config.language) {
      params.set('language', this.config.language);
    }

    // Features
    params.set('punctuate', String(this.config.punctuation ?? options.punctuate ?? true));
    params.set('interim_results', String(this.config.interimResults ?? true));

    if (options.diarize) params.set('diarize', 'true');
    if (options.multichannel) params.set('multichannel', 'true');
    if (options.alternatives) params.set('alternatives', String(options.alternatives));
    if (options.numerals) params.set('numerals', 'true');
    if (options.smartFormat) params.set('smart_format', 'true');
    if (options.endpointing !== undefined) params.set('endpointing', String(options.endpointing));

    // Keywords and search
    if (options.keywords?.length) {
      options.keywords.forEach(k => params.append('keywords', k));
    }
    if (options.search?.length) {
      options.search.forEach(s => params.append('search', s));
    }

    // Audio format
    params.set('encoding', 'linear16');
    params.set('sample_rate', String(this.config.audioConfig?.sampleRate || 16000));
    params.set('channels', String(this.config.audioConfig?.channels || 1));

    return `${DEEPGRAM_WS_URL}?${params.toString()}`;
  }

  /**
   * Set up WebSocket connection
   */
  private async setupWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = this.buildWebSocketUrl();

      this.socket = new WebSocket(url, ['token', this.config.apiKey!]);
      this.socket.binaryType = 'arraybuffer';

      const connectionTimeout = setTimeout(() => {
        reject(new TranscriptionError(
          'WebSocket connection timeout',
          ErrorCode.CONNECTION_FAILED,
          TranscriptionProvider.Deepgram
        ));
      }, 10000);

      this.socket.onopen = (): void => {
        clearTimeout(connectionTimeout);
        this.handleWebSocketOpen();
        resolve();
      };

      this.socket.onmessage = (event: MessageEvent): void => {
        this.handleWebSocketMessage(event);
      };

      this.socket.onerror = (event: Event): void => {
        clearTimeout(connectionTimeout);
        this.handleWebSocketError(event);
        reject(new TranscriptionError(
          'WebSocket connection error',
          ErrorCode.CONNECTION_FAILED,
          TranscriptionProvider.Deepgram
        ));
      };

      this.socket.onclose = (event: CloseEvent): void => {
        clearTimeout(connectionTimeout);
        this.handleWebSocketClose(event);
      };
    });
  }

  /**
   * Handle WebSocket open event
   */
  private handleWebSocketOpen(): void {
    this.isConnectionReady = true;
    this.connectionAttempts = 0;
    this.startKeepAlive();
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleWebSocketMessage(event: MessageEvent): void {
    try {
      const message: DeepgramMessage = JSON.parse(event.data as string);

      switch (message.type) {
        case 'Results':
          this.processTranscriptionResult(message);
          break;

        case 'Metadata':
          // Store metadata if needed
          break;

        case 'SpeechStarted':
          this.emit('speech');
          break;

        case 'UtteranceEnd':
          this.emit('silence');
          break;

        case 'Error':
          this.handleDeepgramError(message);
          break;
      }
    } catch (error) {
      console.error('Failed to parse Deepgram message:', error);
    }
  }

  /**
   * Process transcription result from Deepgram
   */
  private processTranscriptionResult(message: DeepgramMessage): void {
    if (!message.channel?.alternatives?.length) {
      return;
    }

    const alternative = message.channel.alternatives[0];
    const isFinal = message.is_final ?? message.speech_final ?? false;

    // Skip empty results
    if (!alternative.transcript && !isFinal) {
      return;
    }

    // Extract words with timing
    const words: Word[] | undefined = alternative.words?.map(w => ({
      text: w.word,
      start: Math.round(w.start * 1000), // Convert to milliseconds
      end: Math.round(w.end * 1000),
      confidence: w.confidence,
    }));

    const result: TranscriptionResult = {
      text: alternative.transcript,
      isFinal,
      confidence: alternative.confidence,
      timestamp: Date.now(),
      words,
      language: this.config.language,
    };

    this.handleTranscript(result);
  }

  /**
   * Handle Deepgram-specific errors
   */
  private handleDeepgramError(message: DeepgramMessage): void {
    let errorCode = ErrorCode.PROVIDER_ERROR;
    const errorMessage = message.error?.message || 'Unknown Deepgram error';

    if (errorMessage.toLowerCase().includes('unauthorized') ||
        errorMessage.toLowerCase().includes('invalid api key')) {
      errorCode = ErrorCode.AUTHENTICATION_FAILED;
    } else if (errorMessage.toLowerCase().includes('rate limit')) {
      errorCode = ErrorCode.PROVIDER_ERROR;
    }

    const error = new TranscriptionError(
      errorMessage,
      errorCode,
      TranscriptionProvider.Deepgram,
      message.error
    );

    this.emit('error', error);
  }

  /**
   * Handle WebSocket error
   */
  private handleWebSocketError(_event: Event): void {
    if (!this.isIntentionalClose && this.connectionAttempts < this.maxRetries) {
      this.reconnect();
    } else {
      const error = new TranscriptionError(
        'WebSocket connection error',
        ErrorCode.CONNECTION_FAILED,
        TranscriptionProvider.Deepgram
      );
      this.handleError(error);
    }
  }

  /**
   * Handle WebSocket close
   */
  private handleWebSocketClose(event: CloseEvent): void {
    this.isConnectionReady = false;

    if (!this.isIntentionalClose && this.state === SessionState.ACTIVE) {
      // Unexpected close, attempt reconnection
      if (this.connectionAttempts < this.maxRetries) {
        this.reconnect();
      } else {
        const error = new TranscriptionError(
          `WebSocket closed unexpectedly: ${event.code} ${event.reason}`,
          ErrorCode.CONNECTION_FAILED,
          TranscriptionProvider.Deepgram
        );
        this.handleError(error);
      }
    }
  }

  /**
   * Attempt to reconnect
   */
  private reconnect(): void {
    this.connectionAttempts++;
    const delay = RECONNECT_DELAY * Math.pow(2, this.connectionAttempts - 1);

    this.reconnectTimeout = setTimeout(async () => {
      try {
        await this.setupWebSocket();
        if (this.mediaStream) {
          this.setupAudioProcessing();
        }
      } catch (error) {
        if (this.connectionAttempts < this.maxRetries) {
          this.reconnect();
        } else {
          this.handleError(error as Error);
        }
      }
    }, delay);
  }

  /**
   * Start keep-alive interval
   */
  private startKeepAlive(): void {
    this.keepAliveInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'KeepAlive' }));
      }
    }, KEEP_ALIVE_INTERVAL);
  }

  /**
   * Stop keep-alive interval
   */
  private stopKeepAlive(): void {
    if (this.keepAliveInterval) {
      clearInterval(this.keepAliveInterval);
      this.keepAliveInterval = null;
    }
  }

  /**
   * Request microphone access
   */
  private async getMicrophoneAccess(): Promise<void> {
    try {
      const sampleRate = this.config.audioConfig?.sampleRate || 16000;

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate,
          channelCount: this.config.audioConfig?.channels || 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (error) {
      throw new TranscriptionError(
        'Microphone access denied',
        ErrorCode.MICROPHONE_ACCESS_DENIED,
        TranscriptionProvider.Deepgram,
        error
      );
    }
  }

  /**
   * Set up audio processing pipeline
   */
  private setupAudioProcessing(): void {
    if (!this.mediaStream) return;

    const AudioContextClass = window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    this.audioContext = new AudioContextClass({
      sampleRate: this.config.audioConfig?.sampleRate || 16000,
    });

    const source = this.audioContext.createMediaStreamSource(this.mediaStream);

    // Use ScriptProcessorNode (deprecated but widely supported)
    // Buffer size of 4096 provides good balance between latency and efficiency
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (event: AudioProcessingEvent): void => {
      if (this.state !== SessionState.ACTIVE) return;

      const inputData = event.inputBuffer.getChannelData(0);
      const int16Data = this.convertFloat32ToInt16(inputData);
      this.sendAudio(int16Data.buffer as ArrayBuffer);
    };

    source.connect(this.processor);
    this.processor.connect(this.audioContext.destination);
  }

  /**
   * Stop audio processing
   */
  private stopAudioProcessing(): void {
    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
  }

  /**
   * Convert Float32 audio samples to Int16
   */
  private convertFloat32ToInt16(buffer: Float32Array): Int16Array {
    const int16 = new Int16Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      // Clamp value between -1 and 1
      const s = Math.max(-1, Math.min(1, buffer[i]));
      // Convert to 16-bit signed integer
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16;
  }

  /**
   * Close WebSocket connection
   */
  private closeWebSocket(): void {
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;

      if (this.socket.readyState === WebSocket.OPEN ||
          this.socket.readyState === WebSocket.CONNECTING) {
        this.socket.close();
      }
      this.socket = null;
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
}
