/**
 * AudioProcessor Tests
 * Tests for audio processing utilities
 */

import { AudioProcessor } from '../../../src/utils/AudioProcessor';
import { createMockAudioData, createSilenceData } from '../../setup';

describe('AudioProcessor', () => {
  describe('convertFloat32ToInt16', () => {
    it('should convert Float32 to Int16', () => {
      const input = new Float32Array([0, 0.5, -0.5, 1, -1]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result).toBeInstanceOf(Int16Array);
      expect(result.length).toBe(input.length);
      expect(result[0]).toBe(0);
      expect(result[3]).toBe(32767);  // 1.0 maps to 0x7fff
      expect(result[4]).toBe(-32768); // -1.0 maps to -0x8000
    });

    it('should handle zero values', () => {
      const input = new Float32Array([0, 0, 0]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result[0]).toBe(0);
      expect(result[1]).toBe(0);
      expect(result[2]).toBe(0);
    });

    it('should clamp values outside [-1, 1]', () => {
      const input = new Float32Array([1.5, -1.5, 2, -2]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result[0]).toBe(32767);  // Clamped to 1.0
      expect(result[1]).toBe(-32768); // Clamped to -1.0
      expect(result[2]).toBe(32767);
      expect(result[3]).toBe(-32768);
    });

    it('should handle positive values', () => {
      const input = new Float32Array([0.25, 0.5, 0.75]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result[0]).toBeCloseTo(8192, -1);
      expect(result[1]).toBeCloseTo(16384, -1);
      expect(result[2]).toBeCloseTo(24576, -1);
    });

    it('should handle negative values', () => {
      const input = new Float32Array([-0.25, -0.5, -0.75]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result[0]).toBeCloseTo(-8192, -1);
      expect(result[1]).toBeCloseTo(-16384, -1);
      expect(result[2]).toBeCloseTo(-24576, -1);
    });

    it('should handle empty array', () => {
      const input = new Float32Array([]);
      const result = AudioProcessor.convertFloat32ToInt16(input);

      expect(result).toBeInstanceOf(Int16Array);
      expect(result.length).toBe(0);
    });
  });

  describe('convertInt16ToFloat32', () => {
    it('should convert Int16 to Float32', () => {
      const input = new Int16Array([0, 16384, -16384, 32767, -32768]);
      const result = AudioProcessor.convertInt16ToFloat32(input);

      expect(result).toBeInstanceOf(Float32Array);
      expect(result.length).toBe(input.length);
      expect(result[0]).toBeCloseTo(0, 5);
      expect(result[1]).toBeCloseTo(0.5, 1);
      expect(result[2]).toBeCloseTo(-0.5, 1);
      expect(result[3]).toBeCloseTo(1, 1);
      expect(result[4]).toBeCloseTo(-1, 1);
    });

    it('should handle empty array', () => {
      const input = new Int16Array([]);
      const result = AudioProcessor.convertInt16ToFloat32(input);

      expect(result).toBeInstanceOf(Float32Array);
      expect(result.length).toBe(0);
    });
  });

  describe('resampleBuffer', () => {
    it('should return same buffer if rates match', () => {
      const input = createMockAudioData(100);
      const result = AudioProcessor.resampleBuffer(input, 16000, 16000);
      expect(result).toBe(input);
    });

    it('should downsample correctly', () => {
      const input = createMockAudioData(1000);
      const result = AudioProcessor.resampleBuffer(input, 48000, 16000);

      // 16000 / 48000 = 1/3, so output should be ~1/3 of input
      expect(result.length).toBeCloseTo(333, 0);
    });

    it('should upsample correctly', () => {
      const input = createMockAudioData(100);
      const result = AudioProcessor.resampleBuffer(input, 16000, 48000);

      // 48000 / 16000 = 3, so output should be ~3x of input
      expect(result.length).toBeCloseTo(300, 0);
    });

    it('should handle 2:1 downsampling', () => {
      const input = createMockAudioData(200);
      const result = AudioProcessor.resampleBuffer(input, 44100, 22050);

      expect(result.length).toBeCloseTo(100, 0);
    });
  });

  describe('normalizeBuffer', () => {
    it('should normalize to [-1, 1]', () => {
      const input = new Float32Array([0, 2, -2, 1, -1]);
      const result = AudioProcessor.normalizeBuffer(input);

      const max = Math.max(...Array.from(result).map(Math.abs));
      expect(max).toBeCloseTo(1, 5);
    });

    it('should handle already normalized buffer', () => {
      const input = new Float32Array([0, 0.5, -0.5, 1, -1]);
      const result = AudioProcessor.normalizeBuffer(input);

      expect(result[3]).toBeCloseTo(1, 5);
      expect(result[4]).toBeCloseTo(-1, 5);
    });

    it('should handle silence (zeros)', () => {
      const input = createSilenceData(100);
      const result = AudioProcessor.normalizeBuffer(input);

      // Should not throw and should return zeros
      expect(result.every(v => v === 0)).toBe(true);
    });

    it('should preserve relative amplitudes', () => {
      const input = new Float32Array([0.5, 1, 0.25, 0.75]);
      const result = AudioProcessor.normalizeBuffer(input);

      // The ratios should be preserved
      expect(result[0] / result[1]).toBeCloseTo(0.5, 2);
      expect(result[2] / result[1]).toBeCloseTo(0.25, 2);
      expect(result[3] / result[1]).toBeCloseTo(0.75, 2);
    });
  });

  describe('mixBuffers', () => {
    it('should mix two buffers with equal weights', () => {
      const buffer1 = new Float32Array([1, 0, 0.5]);
      const buffer2 = new Float32Array([0, 1, 0.5]);
      const result = AudioProcessor.mixBuffers(buffer1, buffer2, 0.5);

      expect(result[0]).toBeCloseTo(0.5, 5);
      expect(result[1]).toBeCloseTo(0.5, 5);
      expect(result[2]).toBeCloseTo(0.5, 5);
    });

    it('should handle buffers of different lengths', () => {
      const buffer1 = new Float32Array([1, 1, 1, 1]);
      const buffer2 = new Float32Array([0, 0]);
      const result = AudioProcessor.mixBuffers(buffer1, buffer2, 0.5);

      // Result should be length of longer buffer (uses max)
      expect(result.length).toBe(4);
    });

    it('should apply custom ratio', () => {
      const buffer1 = new Float32Array([1, 1]);
      const buffer2 = new Float32Array([0, 0]);
      // ratio=0.25 means 75% buffer1, 25% buffer2
      const result = AudioProcessor.mixBuffers(buffer1, buffer2, 0.25);

      expect(result[0]).toBeCloseTo(0.75, 5);
      expect(result[1]).toBeCloseTo(0.75, 5);
    });
  });

  describe('downsampleBuffer', () => {
    it('should downsample correctly', () => {
      const input = createMockAudioData(1000);
      const result = AudioProcessor.downsampleBuffer(input, 48000, 16000);

      expect(result.length).toBeCloseTo(334, 0);
    });

    it('should return same buffer if target rate is higher', () => {
      const input = createMockAudioData(100);
      const result = AudioProcessor.downsampleBuffer(input, 16000, 48000);
      expect(result).toBe(input);
    });
  });

  describe('applyGain', () => {
    it('should apply gain multiplier', () => {
      const input = new Float32Array([0.5, 0.25, -0.5]);
      const result = AudioProcessor.applyGain(input, 2);

      expect(result[0]).toBeCloseTo(1, 5);
      expect(result[1]).toBeCloseTo(0.5, 5);
      expect(result[2]).toBeCloseTo(-1, 5);
    });

    it('should clamp output to [-1, 1]', () => {
      const input = new Float32Array([1, 0.5]);
      const result = AudioProcessor.applyGain(input, 2);

      expect(result[0]).toBe(1);
      expect(result[1]).toBeCloseTo(1, 5);
    });
  });
});
