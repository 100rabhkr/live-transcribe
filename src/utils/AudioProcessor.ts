/**
 * Static utility class for audio processing operations
 * Provides conversion, resampling, and format utilities
 */
export class AudioProcessor {
  /**
   * Convert Float32 audio samples to Int16
   * @param buffer - Input Float32Array
   * @returns Int16Array of converted samples
   */
  static convertFloat32ToInt16(buffer: Float32Array): Int16Array {
    const int16 = new Int16Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      const s = Math.max(-1, Math.min(1, buffer[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16;
  }

  /**
   * Convert Int16 audio samples to Float32
   * @param buffer - Input Int16Array
   * @returns Float32Array of converted samples
   */
  static convertInt16ToFloat32(buffer: Int16Array): Float32Array {
    const float32 = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      float32[i] = buffer[i] / 32768.0;
    }
    return float32;
  }

  /**
   * Resample audio buffer to different sample rate
   * Uses linear interpolation
   * @param buffer - Input audio buffer
   * @param fromRate - Source sample rate
   * @param toRate - Target sample rate
   * @returns Resampled Float32Array
   */
  static resampleBuffer(buffer: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate === toRate) {
      return buffer;
    }

    const ratio = toRate / fromRate;
    const newLength = Math.round(buffer.length * ratio);
    const output = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const srcPosition = i / ratio;
      const srcIndex = Math.floor(srcPosition);
      const fraction = srcPosition - srcIndex;

      const sample1 = buffer[srcIndex] || 0;
      const sample2 = buffer[srcIndex + 1] || sample1;

      output[i] = sample1 + (sample2 - sample1) * fraction;
    }

    return output;
  }

  /**
   * Downsample audio buffer (optimized for reducing sample rate)
   * @param buffer - Input audio buffer
   * @param fromRate - Source sample rate
   * @param toRate - Target sample rate
   * @returns Downsampled Float32Array
   */
  static downsampleBuffer(buffer: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate <= toRate) {
      return buffer;
    }

    const ratio = fromRate / toRate;
    const newLength = Math.ceil(buffer.length / ratio);
    const output = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const startIdx = Math.floor(i * ratio);
      const endIdx = Math.min(Math.floor((i + 1) * ratio), buffer.length);

      let sum = 0;
      const count = endIdx - startIdx;
      for (let j = startIdx; j < endIdx; j++) {
        sum += buffer[j];
      }
      output[i] = count > 0 ? sum / count : 0;
    }

    return output;
  }

  /**
   * Upsample audio buffer (optimized for increasing sample rate)
   * @param buffer - Input audio buffer
   * @param fromRate - Source sample rate
   * @param toRate - Target sample rate
   * @returns Upsampled Float32Array
   */
  static upsampleBuffer(buffer: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate >= toRate) {
      return buffer;
    }

    return this.resampleBuffer(buffer, fromRate, toRate);
  }

  /**
   * Normalize audio buffer to peak amplitude of 1.0
   * @param buffer - Input audio buffer
   * @returns Normalized Float32Array
   */
  static normalizeBuffer(buffer: Float32Array): Float32Array {
    let peak = 0;
    for (let i = 0; i < buffer.length; i++) {
      const abs = Math.abs(buffer[i]);
      if (abs > peak) peak = abs;
    }

    if (peak === 0) {
      return buffer;
    }

    const output = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      output[i] = buffer[i] / peak;
    }
    return output;
  }

  /**
   * Apply gain to audio buffer
   * @param buffer - Input audio buffer
   * @param gain - Gain multiplier
   * @returns Processed Float32Array
   */
  static applyGain(buffer: Float32Array, gain: number): Float32Array {
    const output = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      output[i] = Math.max(-1, Math.min(1, buffer[i] * gain));
    }
    return output;
  }

  /**
   * Mix two audio buffers together
   * @param buffer1 - First audio buffer
   * @param buffer2 - Second audio buffer
   * @param ratio - Mix ratio (0-1, where 0.5 is equal mix)
   * @returns Mixed Float32Array
   */
  static mixBuffers(buffer1: Float32Array, buffer2: Float32Array, ratio: number = 0.5): Float32Array {
    const length = Math.max(buffer1.length, buffer2.length);
    const output = new Float32Array(length);

    for (let i = 0; i < length; i++) {
      const s1 = i < buffer1.length ? buffer1[i] : 0;
      const s2 = i < buffer2.length ? buffer2[i] : 0;
      output[i] = Math.max(-1, Math.min(1, s1 * (1 - ratio) + s2 * ratio));
    }

    return output;
  }

  /**
   * Convert AudioBuffer to WAV format
   * @param audioBuffer - Web Audio API AudioBuffer
   * @param sampleRate - Output sample rate (defaults to buffer's sample rate)
   * @returns WAV file as ArrayBuffer
   */
  static bufferToWav(audioBuffer: AudioBuffer, sampleRate?: number): ArrayBuffer {
    const outputRate = sampleRate || audioBuffer.sampleRate;
    const channels = audioBuffer.numberOfChannels;
    const bitDepth = 16;

    // Get channel data
    const sourceData = audioBuffer.getChannelData(0);

    // Resample if needed
    const channelData = outputRate !== audioBuffer.sampleRate
      ? this.resampleBuffer(sourceData, audioBuffer.sampleRate, outputRate)
      : new Float32Array(sourceData);

    // Convert to Int16
    const int16Data = this.convertFloat32ToInt16(channelData);

    // Create WAV file
    const dataLength = int16Data.length * (bitDepth / 8);
    const header = this.createWavHeader(dataLength, outputRate, channels, bitDepth);

    // Combine header and data
    const wav = new ArrayBuffer(44 + dataLength);
    const view = new DataView(wav);

    // Copy header
    const headerView = new DataView(header);
    for (let i = 0; i < 44; i++) {
      view.setUint8(i, headerView.getUint8(i));
    }

    // Copy audio data
    for (let i = 0; i < int16Data.length; i++) {
      view.setInt16(44 + i * 2, int16Data[i], true);
    }

    return wav;
  }

  /**
   * Create WAV file header
   * @param dataLength - Length of audio data in bytes
   * @param sampleRate - Sample rate
   * @param channels - Number of channels
   * @param bitDepth - Bits per sample
   * @returns WAV header as ArrayBuffer
   */
  static createWavHeader(dataLength: number, sampleRate: number, channels: number, bitDepth: number): ArrayBuffer {
    const header = new ArrayBuffer(44);
    const view = new DataView(header);

    const byteRate = sampleRate * channels * (bitDepth / 8);
    const blockAlign = channels * (bitDepth / 8);

    // RIFF chunk descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    this.writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);

    // data sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);

    return header;
  }

  /**
   * Write string to DataView
   * @param view - DataView to write to
   * @param offset - Byte offset
   * @param string - String to write
   */
  private static writeString(view: DataView, offset: number, string: string): void {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  /**
   * Convert raw PCM Float32 array to WAV ArrayBuffer
   * @param samples - Float32Array of audio samples
   * @param sampleRate - Sample rate
   * @returns WAV file as ArrayBuffer
   */
  static float32ToWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
    const int16Data = this.convertFloat32ToInt16(samples);
    const dataLength = int16Data.length * 2;
    const header = this.createWavHeader(dataLength, sampleRate, 1, 16);

    const wav = new ArrayBuffer(44 + dataLength);
    const view = new DataView(wav);

    // Copy header
    const headerView = new DataView(header);
    for (let i = 0; i < 44; i++) {
      view.setUint8(i, headerView.getUint8(i));
    }

    // Copy audio data
    for (let i = 0; i < int16Data.length; i++) {
      view.setInt16(44 + i * 2, int16Data[i], true);
    }

    return wav;
  }
}
