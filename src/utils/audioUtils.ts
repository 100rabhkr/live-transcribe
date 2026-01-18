import type { AudioConfig } from '../types';

/**
 * Audio format information
 */
export interface AudioFormatInfo {
  /** Detected format */
  format: string;
  /** Sample rate in Hz */
  sampleRate?: number;
  /** Number of channels */
  channels?: number;
  /** Bit depth */
  bitDepth?: number;
  /** Duration in seconds */
  duration?: number;
}

/**
 * Calculate audio bitrate
 * @param sampleRate - Sample rate in Hz
 * @param bitDepth - Bits per sample
 * @param channels - Number of channels
 * @returns Bitrate in bits per second
 */
export function calculateBitrate(sampleRate: number, bitDepth: number, channels: number): number {
  return sampleRate * bitDepth * channels;
}

/**
 * Estimate audio file size
 * @param durationMs - Duration in milliseconds
 * @param config - Audio configuration
 * @returns Estimated size in bytes
 */
export function estimateAudioSize(durationMs: number, config: AudioConfig): number {
  const sampleRate = config.sampleRate || 16000;
  const bitDepth = config.bitDepth || 16;
  const channels = config.channels || 1;

  const durationSec = durationMs / 1000;
  const bytesPerSecond = (sampleRate * bitDepth * channels) / 8;

  return Math.ceil(durationSec * bytesPerSecond);
}

/**
 * Get optimal buffer size for sample rate
 * @param sampleRate - Sample rate in Hz
 * @returns Optimal buffer size (power of 2)
 */
export function getOptimalBufferSize(sampleRate: number): number {
  // Target ~20ms of audio per buffer for low latency
  const targetSamples = sampleRate * 0.02;

  // Round up to nearest power of 2
  let bufferSize = 256;
  while (bufferSize < targetSamples && bufferSize < 16384) {
    bufferSize *= 2;
  }

  // Ensure minimum of 256 for stability
  return Math.max(256, bufferSize);
}

/**
 * Validate and detect audio format from ArrayBuffer
 * @param data - Audio data
 * @returns Audio format information
 */
export function validateAudioFormat(data: ArrayBuffer): AudioFormatInfo {
  const view = new DataView(data);

  // Check for WAV format
  if (data.byteLength >= 44) {
    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));

    if (riff === 'RIFF' && wave === 'WAVE') {
      return parseWavHeader(view);
    }
  }

  // Check for raw PCM (heuristic)
  return {
    format: 'raw',
  };
}

/**
 * Parse WAV header
 * @param view - DataView of WAV file
 * @returns Audio format information
 */
function parseWavHeader(view: DataView): AudioFormatInfo {
  try {
    const channels = view.getUint16(22, true);
    const sampleRate = view.getUint32(24, true);
    const bitDepth = view.getUint16(34, true);
    const dataSize = view.getUint32(40, true);

    const duration = dataSize / (sampleRate * channels * (bitDepth / 8));

    return {
      format: 'wav',
      sampleRate,
      channels,
      bitDepth,
      duration,
    };
  } catch {
    return { format: 'wav' };
  }
}

/**
 * Calculate RMS (Root Mean Square) of audio buffer
 * @param buffer - Audio samples
 * @returns RMS value (0-1)
 */
export function calculateRMS(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

/**
 * Calculate peak amplitude of audio buffer
 * @param buffer - Audio samples
 * @returns Peak value (0-1)
 */
export function calculatePeak(buffer: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) {
    const abs = Math.abs(buffer[i]);
    if (abs > peak) peak = abs;
  }
  return peak;
}

/**
 * Convert decibels to linear amplitude
 * @param db - Value in decibels
 * @returns Linear amplitude
 */
export function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Convert linear amplitude to decibels
 * @param linear - Linear amplitude
 * @returns Value in decibels
 */
export function linearToDb(linear: number): number {
  if (linear <= 0) return -Infinity;
  return 20 * Math.log10(linear);
}

/**
 * Check if audio data contains silence
 * @param buffer - Audio samples
 * @param threshold - Silence threshold (default: 0.001)
 * @returns True if mostly silence
 */
export function isSilence(buffer: Float32Array, threshold: number = 0.001): boolean {
  const rms = calculateRMS(buffer);
  return rms < threshold;
}

/**
 * Get audio constraints for getUserMedia
 * @param config - Audio configuration
 * @returns MediaStreamConstraints for audio
 */
export function getAudioConstraints(config: AudioConfig = {}): MediaTrackConstraints {
  return {
    sampleRate: config.sampleRate || 16000,
    channelCount: config.channels || 1,
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
}

/**
 * Calculate audio duration from samples
 * @param samples - Number of samples
 * @param sampleRate - Sample rate in Hz
 * @returns Duration in milliseconds
 */
export function samplesToDuration(samples: number, sampleRate: number): number {
  return (samples / sampleRate) * 1000;
}

/**
 * Calculate samples from duration
 * @param durationMs - Duration in milliseconds
 * @param sampleRate - Sample rate in Hz
 * @returns Number of samples
 */
export function durationToSamples(durationMs: number, sampleRate: number): number {
  return Math.round((durationMs / 1000) * sampleRate);
}
