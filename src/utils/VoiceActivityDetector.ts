/**
 * Voice Activity Detection options
 */
export interface VADOptions {
  /** Energy threshold for speech detection (0-1, default: 0.01) */
  threshold?: number;
  /** Minimum duration of speech in ms to trigger start (default: 300) */
  minSpeechDuration?: number;
  /** Minimum duration of silence in ms to trigger end (default: 500) */
  minSilenceDuration?: number;
  /** Size of energy history buffer (default: 10) */
  historySize?: number;
  /** Callback when speech starts */
  onSpeechStart?: () => void;
  /** Callback when speech ends */
  onSpeechEnd?: () => void;
  /** Callback for volume level changes */
  onVolumeChange?: (level: number) => void;
}

/**
 * Voice Activity Detector using energy-based detection
 * Detects speech and silence in audio streams
 */
export class VoiceActivityDetector {
  /** Energy threshold for speech detection */
  private threshold: number;

  /** Minimum speech duration in ms */
  private minSpeechDuration: number;

  /** Minimum silence duration in ms */
  private minSilenceDuration: number;

  /** Energy history buffer */
  private energyHistory: number[] = [];

  /** History buffer size */
  private historySize: number;

  /** Current speaking state */
  private isSpeaking: boolean = false;

  /** Speech start time */
  private speechStartTime: number | null = null;

  /** Silence start time */
  private silenceStartTime: number | null = null;

  /** Speech start callback */
  private onSpeechStart?: () => void;

  /** Speech end callback */
  private onSpeechEnd?: () => void;

  /** Volume change callback */
  private onVolumeChange?: (level: number) => void;

  /** Last processed timestamp */
  private lastProcessTime: number = 0;

  /**
   * Create a new VoiceActivityDetector
   * @param options - VAD configuration options
   */
  constructor(options: VADOptions = {}) {
    this.threshold = options.threshold ?? 0.01;
    this.minSpeechDuration = options.minSpeechDuration ?? 300;
    this.minSilenceDuration = options.minSilenceDuration ?? 500;
    this.historySize = options.historySize ?? 10;
    this.onSpeechStart = options.onSpeechStart;
    this.onSpeechEnd = options.onSpeechEnd;
    this.onVolumeChange = options.onVolumeChange;
  }

  /**
   * Process audio data and detect voice activity
   * @param audioData - Audio samples as Float32Array
   * @returns Current speaking state
   */
  processAudio(audioData: Float32Array): boolean {
    const currentTime = Date.now();
    const energy = this.calculateRMSEnergy(audioData);

    // Update energy history
    this.energyHistory.push(energy);
    if (this.energyHistory.length > this.historySize) {
      this.energyHistory.shift();
    }

    // Notify volume change
    if (this.onVolumeChange) {
      this.onVolumeChange(energy);
    }

    // Determine if speech or silence based on threshold
    const isAboveThreshold = energy > this.threshold;

    if (isAboveThreshold) {
      // Potential speech detected
      this.silenceStartTime = null;

      if (!this.isSpeaking) {
        if (this.speechStartTime === null) {
          this.speechStartTime = currentTime;
        } else if (currentTime - this.speechStartTime >= this.minSpeechDuration) {
          // Confirmed speech start
          this.isSpeaking = true;
          this.speechStartTime = null;
          if (this.onSpeechStart) {
            this.onSpeechStart();
          }
        }
      }
    } else {
      // Potential silence detected
      this.speechStartTime = null;

      if (this.isSpeaking) {
        if (this.silenceStartTime === null) {
          this.silenceStartTime = currentTime;
        } else if (currentTime - this.silenceStartTime >= this.minSilenceDuration) {
          // Confirmed speech end
          this.isSpeaking = false;
          this.silenceStartTime = null;
          if (this.onSpeechEnd) {
            this.onSpeechEnd();
          }
        }
      }
    }

    this.lastProcessTime = currentTime;
    return this.isSpeaking;
  }

  /**
   * Calculate RMS (Root Mean Square) energy of audio buffer
   * @param buffer - Audio samples
   * @returns RMS energy value (0-1)
   */
  calculateRMSEnergy(buffer: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    return Math.sqrt(sum / buffer.length);
  }

  /**
   * Calculate adaptive threshold based on energy history
   * @returns Adaptive threshold value
   */
  calculateAdaptiveThreshold(): number {
    if (this.energyHistory.length === 0) {
      return this.threshold;
    }

    const average = this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length;
    return average * 1.5 + 0.005; // Add small offset to avoid false positives
  }

  /**
   * Reset detector state
   */
  reset(): void {
    this.energyHistory = [];
    this.isSpeaking = false;
    this.speechStartTime = null;
    this.silenceStartTime = null;
    this.lastProcessTime = 0;
  }

  /**
   * Update threshold value
   * @param threshold - New threshold (0-1)
   */
  setThreshold(threshold: number): void {
    this.threshold = Math.max(0, Math.min(1, threshold));
  }

  /**
   * Get average energy from history
   * @returns Average energy value
   */
  getAverageEnergy(): number {
    if (this.energyHistory.length === 0) {
      return 0;
    }
    return this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length;
  }

  /**
   * Check if speech is currently detected
   * @returns Speaking state
   */
  isSpeechDetected(): boolean {
    return this.isSpeaking;
  }

  /**
   * Get current threshold
   * @returns Threshold value
   */
  getThreshold(): number {
    return this.threshold;
  }

  /**
   * Update callbacks
   * @param callbacks - New callback functions
   */
  setCallbacks(callbacks: {
    onSpeechStart?: () => void;
    onSpeechEnd?: () => void;
    onVolumeChange?: (level: number) => void;
  }): void {
    if (callbacks.onSpeechStart !== undefined) {
      this.onSpeechStart = callbacks.onSpeechStart;
    }
    if (callbacks.onSpeechEnd !== undefined) {
      this.onSpeechEnd = callbacks.onSpeechEnd;
    }
    if (callbacks.onVolumeChange !== undefined) {
      this.onVolumeChange = callbacks.onVolumeChange;
    }
  }
}
