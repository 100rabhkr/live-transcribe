/**
 * Audio level monitor options
 */
export interface AudioLevelMonitorOptions {
  /** Smoothing factor for level calculation (0-1, default: 0.8) */
  smoothingFactor?: number;
  /** Callback for level changes */
  onLevelChange?: (level: number) => void;
}

/**
 * Monitors and reports audio levels with smoothing
 */
export class AudioLevelMonitor {
  /** Smoothing factor (0-1, higher = smoother) */
  private smoothingFactor: number;

  /** Current smoothed level */
  private currentLevel: number = 0;

  /** Peak level since last reset */
  private peakLevel: number = 0;

  /** Level change callback */
  private onLevelChange?: (level: number) => void;

  /**
   * Create a new AudioLevelMonitor
   * @param options - Monitor configuration
   */
  constructor(options: AudioLevelMonitorOptions = {}) {
    this.smoothingFactor = options.smoothingFactor ?? 0.8;
    this.onLevelChange = options.onLevelChange;
  }

  /**
   * Process audio data and update levels
   * @param audioData - Audio samples as Float32Array
   * @returns Current smoothed level
   */
  processAudio(audioData: Float32Array): number {
    const instantLevel = this.calculateLevel(audioData);

    // Apply exponential smoothing
    this.currentLevel = this.smoothingFactor * this.currentLevel + (1 - this.smoothingFactor) * instantLevel;

    // Update peak
    if (this.currentLevel > this.peakLevel) {
      this.peakLevel = this.currentLevel;
    }

    // Notify listener
    if (this.onLevelChange) {
      this.onLevelChange(this.currentLevel);
    }

    return this.currentLevel;
  }

  /**
   * Calculate RMS level of audio buffer
   * @param buffer - Audio samples
   * @returns Level value (0-1)
   */
  calculateLevel(buffer: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    return Math.sqrt(sum / buffer.length);
  }

  /**
   * Get current smoothed level
   * @returns Current level (0-1)
   */
  getCurrentLevel(): number {
    return this.currentLevel;
  }

  /**
   * Get peak level since last reset
   * @returns Peak level (0-1)
   */
  getPeakLevel(): number {
    return this.peakLevel;
  }

  /**
   * Reset current and peak levels
   */
  reset(): void {
    this.currentLevel = 0;
    this.peakLevel = 0;
  }

  /**
   * Reset only the peak level
   */
  resetPeak(): void {
    this.peakLevel = 0;
  }

  /**
   * Convert current level to decibels
   * @returns Level in dB (typically -60 to 0)
   */
  getDecibels(): number {
    if (this.currentLevel <= 0) {
      return -Infinity;
    }
    return 20 * Math.log10(this.currentLevel);
  }

  /**
   * Convert specific level to decibels
   * @param level - Level value (0-1)
   * @returns Level in dB
   */
  static toDecibels(level: number): number {
    if (level <= 0) {
      return -Infinity;
    }
    return 20 * Math.log10(level);
  }

  /**
   * Convert decibels to linear level
   * @param db - Level in decibels
   * @returns Linear level (0-1)
   */
  static fromDecibels(db: number): number {
    return Math.pow(10, db / 20);
  }

  /**
   * Set smoothing factor
   * @param factor - Smoothing factor (0-1)
   */
  setSmoothingFactor(factor: number): void {
    this.smoothingFactor = Math.max(0, Math.min(1, factor));
  }

  /**
   * Get current smoothing factor
   * @returns Smoothing factor
   */
  getSmoothingFactor(): number {
    return this.smoothingFactor;
  }

  /**
   * Set level change callback
   * @param callback - Callback function
   */
  setOnLevelChange(callback: ((level: number) => void) | undefined): void {
    this.onLevelChange = callback;
  }

  /**
   * Get level as percentage (0-100)
   * @returns Level percentage
   */
  getLevelPercentage(): number {
    return Math.min(100, this.currentLevel * 100);
  }
}
