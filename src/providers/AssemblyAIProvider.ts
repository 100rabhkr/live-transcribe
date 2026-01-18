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

/** AssemblyAI authentication endpoint */
const ASSEMBLYAI_AUTH_URL = 'https://api.assemblyai.com/v2/realtime/token';

/** AssemblyAI WebSocket endpoint */
const ASSEMBLYAI_WS_URL = 'wss://api.assemblyai.com/v2/realtime/ws';

/** Required sample rate for AssemblyAI */
const SAMPLE_RATE = 16000;

/** Reconnect delay in milliseconds */
const RECONNECT_DELAY = 1000;

/**
 * AssemblyAI-specific configuration options
 */
export interface AssemblyAIOptions {
  /** Keywords to boost recognition */
  wordBoost?: string[];
  /** Boost parameter strength */
  boostParam?: 'low' | 'default' | 'high';
  /** Disable partial (interim) transcripts */
  disablePartialTranscripts?: boolean;
  /** Auto-format text */
  formatText?: boolean;
  /** Enable punctuation */
  punctuate?: boolean;
  /** Include disfluencies (um, uh) */
  disfluencies?: boolean;
  /** Enable multichannel processing */
  multichannel?: boolean;
  /** Enable dual channel processing */
  dualChannel?: boolean;
  /** Enable speaker labels */
  speakerLabels?: boolean;
  /** Expected number of speakers */
  speakersExpected?: number;
  /** Enable entity detection */
  entityDetection?: boolean;
  /** Enable sentiment analysis */
  sentimentAnalysis?: boolean;
  /** Enable auto highlights */
  autoHighlights?: boolean;
  /** Enable content safety detection */
  contentSafety?: boolean;
}

/**
 * AssemblyAI WebSocket message types
 */
interface AssemblyAIMessage {
  message_type: 'SessionBegins' | 'PartialTranscript' | 'FinalTranscript' | 'SessionTerminated' | 'error';
  session_id?: string;
  expires_at?: string;
  text?: string;
  confidence?: number;
  audio_start?: number;
  audio_end?: number;
  created?: string;
  words?: Array<{
    text: string;
    start: number;
    end: number;
    confidence: number;
    speaker?: string;
  }>;
  error?: string;
}

/**
 * Transcription provider using AssemblyAI's real-time WebSocket API
 * Provides high-accuracy transcription with advanced features
 */
export class AssemblyAIProvider extends BaseTranscriber {
  /** WebSocket connection */
  private socket: WebSocket | null = null;

  /** Media stream from microphone */
  private mediaStream: MediaStream | null = null;

  /** Audio context for processing */
  private audioContext: AudioContext | null = null;

  /** Audio processor node */
  private processor: ScriptProcessorNode | null = null;

  /** Session token for WebSocket authentication */
  private sessionToken: string | null = null;

  /** Connection attempt counter */
  private connectionAttempts: number = 0;

  /** Maximum reconnection attempts */
  private readonly maxRetries: number = 3;

  /** Reconnection timeout */
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

  /** Flag indicating if connection is ready */
  private isConnectionReady: boolean = false;

  /** Flag for intentional close */
  private isIntentionalClose: boolean = false;

  /** Session ID from AssemblyAI */
  private sessionId: string | null = null;

  /** Provider capabilities */
  public static readonly capabilities: ProviderCapabilities = {
    supportsInterim: true,
    supportsWordTimestamps: true,
    supportsSpeakerDiarization: true,
    supportsPunctuation: true,
    supportsLanguageDetection: false,
    supportedLanguages: ['en', 'en-US', 'en-GB', 'en-AU'],
  };

  /**
   * Create a new AssemblyAIProvider
   * @param config - Transcription configuration with API key
   */
  constructor(config: Omit<TranscriptionConfig, 'provider'> & { provider?: TranscriptionProvider }) {
    super({ ...config, provider: TranscriptionProvider.AssemblyAI });
  }

  /**
   * Check if AssemblyAI provider is supported
   */
  isSupported(): boolean {
    if (typeof window === 'undefined') {
      return typeof WebSocket !== 'undefined' && typeof fetch !== 'undefined';
    }
    return !!(
      typeof WebSocket !== 'undefined' &&
      typeof fetch !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)
    );
  }

  /**
   * Initialize the AssemblyAI provider
   */
  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new TranscriptionError(
        'AssemblyAI API key is required',
        ErrorCode.INVALID_CONFIG,
        TranscriptionProvider.AssemblyAI
      );
    }

    if (!this.isSupported()) {
      throw new TranscriptionError(
        'AssemblyAI provider is not supported in this environment',
        ErrorCode.UNSUPPORTED_BROWSER,
        TranscriptionProvider.AssemblyAI
      );
    }

    this.setState(SessionState.INITIALIZING);
    this.isConnectionReady = false;
    this.isIntentionalClose = false;

    try {
      // Get temporary session token
      this.sessionToken = await this.getSessionToken();

      // Set up WebSocket connection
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

    // Send terminate message
    this.sendTerminateMessage();

    // Wait briefly for final results
    await new Promise(resolve => setTimeout(resolve, 500));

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
      const base64Audio = this.encodeAudioToBase64(audioData);
      this.sendAudioMessage(base64Audio);
      this.recordAudioData(audioData);
    }
  }

  /**
   * Clean up all resources
   */
  async cleanup(): Promise<void> {
    this.isIntentionalClose = true;

    // Clear timeouts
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
    this.sessionToken = null;
    this.sessionId = null;
    this.connectionAttempts = 0;
    this.isConnectionReady = false;

    // Remove all listeners
    this.removeAllListeners();
  }

  /**
   * Get provider capabilities
   */
  getCapabilities(): ProviderCapabilities {
    return AssemblyAIProvider.capabilities;
  }

  // ==================== Private Methods ====================

  /**
   * Get temporary session token from AssemblyAI
   */
  private async getSessionToken(): Promise<string> {
    try {
      const response = await fetch(ASSEMBLYAI_AUTH_URL, {
        method: 'POST',
        headers: {
          'authorization': this.config.apiKey!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expires_in: 3600 }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new TranscriptionError(
            'Invalid AssemblyAI API key',
            ErrorCode.AUTHENTICATION_FAILED,
            TranscriptionProvider.AssemblyAI
          );
        }
        throw new TranscriptionError(
          `Failed to get session token: ${response.statusText}`,
          ErrorCode.PROVIDER_ERROR,
          TranscriptionProvider.AssemblyAI
        );
      }

      const data = await response.json() as { token: string };
      return data.token;
    } catch (error) {
      if (error instanceof TranscriptionError) {
        throw error;
      }
      throw new TranscriptionError(
        'Failed to authenticate with AssemblyAI',
        ErrorCode.NETWORK_ERROR,
        TranscriptionProvider.AssemblyAI,
        error
      );
    }
  }

  /**
   * Set up WebSocket connection
   */
  private async setupWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = `${ASSEMBLYAI_WS_URL}?sample_rate=${SAMPLE_RATE}&token=${this.sessionToken}`;

      this.socket = new WebSocket(url);

      const connectionTimeout = setTimeout(() => {
        reject(new TranscriptionError(
          'WebSocket connection timeout',
          ErrorCode.CONNECTION_FAILED,
          TranscriptionProvider.AssemblyAI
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
          TranscriptionProvider.AssemblyAI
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
    this.connectionAttempts = 0;
    // AssemblyAI will send SessionBegins message
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleWebSocketMessage(event: MessageEvent): void {
    try {
      const message: AssemblyAIMessage = JSON.parse(event.data as string);

      switch (message.message_type) {
        case 'SessionBegins':
          this.handleSessionBegins(message);
          break;

        case 'PartialTranscript':
          this.handlePartialTranscript(message);
          break;

        case 'FinalTranscript':
          this.handleFinalTranscript(message);
          break;

        case 'SessionTerminated':
          this.handleSessionTerminated();
          break;

        case 'error':
          this.handleAssemblyAIError(message);
          break;
      }
    } catch (error) {
      console.error('Failed to parse AssemblyAI message:', error);
    }
  }

  /**
   * Handle SessionBegins message
   */
  private handleSessionBegins(message: AssemblyAIMessage): void {
    this.sessionId = message.session_id || null;
    this.isConnectionReady = true;
  }

  /**
   * Handle partial (interim) transcript
   */
  private handlePartialTranscript(message: AssemblyAIMessage): void {
    if (!message.text) return;

    const result: TranscriptionResult = {
      text: message.text,
      isFinal: false,
      confidence: message.confidence,
      timestamp: Date.now(),
      language: this.config.language,
    };

    this.handleTranscript(result);
  }

  /**
   * Handle final transcript
   */
  private handleFinalTranscript(message: AssemblyAIMessage): void {
    if (!message.text) return;

    // Extract words with timing
    const words: Word[] | undefined = message.words?.map(w => ({
      text: w.text,
      start: w.start,
      end: w.end,
      confidence: w.confidence,
    }));

    const result: TranscriptionResult = {
      text: message.text,
      isFinal: true,
      confidence: message.confidence,
      timestamp: Date.now(),
      words,
      language: this.config.language,
    };

    this.handleTranscript(result);
  }

  /**
   * Handle session terminated message
   */
  private handleSessionTerminated(): void {
    this.isConnectionReady = false;

    if (!this.isIntentionalClose) {
      this.setState(SessionState.STOPPED);
      this.emit('stop');
    }
  }

  /**
   * Handle AssemblyAI-specific errors
   */
  private handleAssemblyAIError(message: AssemblyAIMessage): void {
    let errorCode = ErrorCode.PROVIDER_ERROR;
    const errorMessage = message.error || 'Unknown AssemblyAI error';

    if (errorMessage.toLowerCase().includes('unauthorized') ||
        errorMessage.toLowerCase().includes('invalid token')) {
      errorCode = ErrorCode.AUTHENTICATION_FAILED;
    } else if (errorMessage.toLowerCase().includes('insufficient credits')) {
      errorCode = ErrorCode.PROVIDER_ERROR;
    } else if (errorMessage.toLowerCase().includes('session expired')) {
      errorCode = ErrorCode.SESSION_EXPIRED;
    }

    const error = new TranscriptionError(
      errorMessage,
      errorCode,
      TranscriptionProvider.AssemblyAI,
      message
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
        TranscriptionProvider.AssemblyAI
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
      if (this.connectionAttempts < this.maxRetries) {
        this.reconnect();
      } else {
        const error = new TranscriptionError(
          `WebSocket closed unexpectedly: ${event.code} ${event.reason}`,
          ErrorCode.CONNECTION_FAILED,
          TranscriptionProvider.AssemblyAI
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
        // Get new token and reconnect
        this.sessionToken = await this.getSessionToken();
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
   * Request microphone access
   */
  private async getMicrophoneAccess(): Promise<void> {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: SAMPLE_RATE,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (error) {
      throw new TranscriptionError(
        'Microphone access denied',
        ErrorCode.MICROPHONE_ACCESS_DENIED,
        TranscriptionProvider.AssemblyAI,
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

    this.audioContext = new AudioContextClass({ sampleRate: SAMPLE_RATE });

    const source = this.audioContext.createMediaStreamSource(this.mediaStream);

    // Use ScriptProcessorNode for audio processing
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (event: AudioProcessingEvent): void => {
      if (this.state !== SessionState.ACTIVE) return;

      const inputData = event.inputBuffer.getChannelData(0);
      const pcmData = this.convertFloat32ToPCM16(inputData);
      this.sendAudio(pcmData);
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
   * Convert Float32 audio samples to PCM16 (Int16)
   */
  private convertFloat32ToPCM16(float32Array: Float32Array): ArrayBuffer {
    const int16 = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      // Clamp value between -1 and 1
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      // Convert to 16-bit signed integer
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16.buffer as ArrayBuffer;
  }

  /**
   * Encode ArrayBuffer to base64
   */
  private encodeAudioToBase64(arrayBuffer: ArrayBuffer): string {
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Send audio data message
   */
  private sendAudioMessage(base64Audio: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ audio_data: base64Audio }));
    }
  }

  /**
   * Send terminate session message
   */
  private sendTerminateMessage(): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ terminate_session: true }));
    }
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
