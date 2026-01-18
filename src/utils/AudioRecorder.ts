import { AudioProcessor } from './AudioProcessor';

/**
 * Audio recording format
 */
export type AudioFormat = 'raw' | 'wav';

/**
 * Records audio chunks and exports to various formats
 */
export class AudioRecorder {
  /** Recorded audio chunks */
  private audioChunks: Float32Array[] = [];

  /** Sample rate */
  private sampleRate: number;

  /** Recording state */
  private isRecording: boolean = false;

  /** Recording start time */
  private startTime: number | null = null;

  /**
   * Create a new AudioRecorder
   * @param sampleRate - Sample rate for recording
   */
  constructor(sampleRate: number = 16000) {
    this.sampleRate = sampleRate;
  }

  /**
   * Start recording
   */
  start(): void {
    this.audioChunks = [];
    this.isRecording = true;
    this.startTime = Date.now();
  }

  /**
   * Record an audio chunk
   * @param audioData - Audio data to record
   */
  recordChunk(audioData: Float32Array): void {
    if (this.isRecording) {
      // Copy the data to prevent external modification
      this.audioChunks.push(new Float32Array(audioData));
    }
  }

  /**
   * Stop recording and return all recorded audio
   * @returns Complete audio as Float32Array
   */
  stop(): Float32Array {
    this.isRecording = false;
    return this.getCombinedAudio();
  }

  /**
   * Clear all recorded audio
   */
  clear(): void {
    this.audioChunks = [];
    this.startTime = null;
  }

  /**
   * Export recording to specified format
   * @param format - Output format ('raw' or 'wav')
   * @returns Audio data as ArrayBuffer
   */
  export(format: AudioFormat = 'wav'): ArrayBuffer {
    const audioData = this.getCombinedAudio();

    if (format === 'raw') {
      return audioData.buffer as ArrayBuffer;
    }

    // WAV format
    return AudioProcessor.float32ToWav(audioData, this.sampleRate);
  }

  /**
   * Get recording duration in seconds
   * @returns Duration in seconds
   */
  getDuration(): number {
    const totalSamples = this.audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);
    return totalSamples / this.sampleRate;
  }

  /**
   * Get number of recorded chunks
   * @returns Chunk count
   */
  getChunkCount(): number {
    return this.audioChunks.length;
  }

  /**
   * Check if currently recording
   * @returns Recording state
   */
  getIsRecording(): boolean {
    return this.isRecording;
  }

  /**
   * Get sample rate
   * @returns Sample rate
   */
  getSampleRate(): number {
    return this.sampleRate;
  }

  /**
   * Set sample rate (only effective before recording starts)
   * @param sampleRate - New sample rate
   */
  setSampleRate(sampleRate: number): void {
    if (!this.isRecording) {
      this.sampleRate = sampleRate;
    }
  }

  /**
   * Get total number of recorded samples
   * @returns Sample count
   */
  getTotalSamples(): number {
    return this.audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  }

  /**
   * Get recording start time
   * @returns Start timestamp or null
   */
  getStartTime(): number | null {
    return this.startTime;
  }

  /**
   * Get elapsed recording time in milliseconds
   * @returns Elapsed time in ms
   */
  getElapsedTime(): number {
    if (!this.startTime) return 0;
    return Date.now() - this.startTime;
  }

  /**
   * Get combined audio data
   * @returns Concatenated Float32Array
   */
  private getCombinedAudio(): Float32Array {
    if (this.audioChunks.length === 0) {
      return new Float32Array(0);
    }

    const totalLength = this.audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const combined = new Float32Array(totalLength);

    let offset = 0;
    for (const chunk of this.audioChunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    return combined;
  }

  /**
   * Create a Blob from the recording
   * @param format - Output format
   * @returns Blob with audio data
   */
  toBlob(format: AudioFormat = 'wav'): Blob {
    const buffer = this.export(format);
    const mimeType = format === 'wav' ? 'audio/wav' : 'application/octet-stream';
    return new Blob([buffer], { type: mimeType });
  }

  /**
   * Create a data URL from the recording
   * @param format - Output format
   * @returns Data URL string
   */
  toDataURL(format: AudioFormat = 'wav'): string {
    const blob = this.toBlob(format);
    return URL.createObjectURL(blob);
  }

  /**
   * Download the recording
   * @param filename - Output filename
   * @param format - Output format
   */
  download(filename: string = 'recording', format: AudioFormat = 'wav'): void {
    const url = this.toDataURL(format);
    const extension = format === 'wav' ? '.wav' : '.raw';

    const link = document.createElement('a');
    link.href = url;
    link.download = filename + extension;
    link.click();

    // Clean up
    URL.revokeObjectURL(url);
  }
}
