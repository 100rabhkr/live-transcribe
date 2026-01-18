/**
 * Validators Tests
 * Tests for configuration validation utilities
 */

import {
  validateTranscriptionConfig,
  validateAudioConfig,
  validateSessionConfig,
  validateLanguageCode,
  validateApiKey,
} from '../../../src/utils/validators';
import { TranscriptionProvider, AudioEncoding } from '../../../src/types';

describe('Validators', () => {
  describe('validateTranscriptionConfig', () => {
    it('should validate correct config', () => {
      const config = {
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      };
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate config with all options', () => {
      const config = {
        provider: TranscriptionProvider.Deepgram,
        apiKey: 'test-api-key-that-is-long-enough',
        language: 'en-US',
        interimResults: true,
        punctuation: true,
        profanityFilter: false,
      };
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should catch missing provider', () => {
      const config = { language: 'en-US' } as any;
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].field).toBe('provider');
    });

    it('should catch invalid provider', () => {
      const config = {
        provider: 'invalid-provider' as any,
        language: 'en-US',
      };
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.field === 'provider')).toBe(true);
    });

    it('should catch missing API key for cloud providers', () => {
      const config = {
        provider: TranscriptionProvider.Deepgram,
        language: 'en-US',
      };
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.field === 'apiKey')).toBe(true);
    });

    it('should not require API key for WebSpeechAPI', () => {
      const config = {
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      };
      const result = validateTranscriptionConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should warn for short API keys', () => {
      const config = {
        provider: TranscriptionProvider.Deepgram,
        apiKey: 'short',
        language: 'en-US',
      };
      const result = validateTranscriptionConfig(config);
      expect(result.warnings).toBeDefined();
      expect(result.warnings!.length).toBeGreaterThan(0);
    });
  });

  describe('validateAudioConfig', () => {
    it('should validate correct audio config', () => {
      const config = {
        sampleRate: 16000,
        channels: 1,
        encoding: AudioEncoding.LINEAR16,
        bitDepth: 16,
      };
      const result = validateAudioConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should accept valid sample rates', () => {
      const validRates = [8000, 16000, 22050, 44100, 48000];
      for (const sampleRate of validRates) {
        const result = validateAudioConfig({ sampleRate });
        expect(result.valid).toBe(true);
      }
    });

    it('should reject sample rates outside valid range', () => {
      const resultLow = validateAudioConfig({ sampleRate: 4000 });
      const resultHigh = validateAudioConfig({ sampleRate: 96000 });
      expect(resultLow.valid).toBe(false);
      expect(resultHigh.valid).toBe(false);
    });

    it('should warn for non-standard sample rates', () => {
      const result = validateAudioConfig({ sampleRate: 22050 });
      expect(result.valid).toBe(true);
      expect(result.warnings).toBeDefined();
      expect(result.warnings!.length).toBeGreaterThan(0);
    });

    it('should accept valid channel counts', () => {
      const result1 = validateAudioConfig({ channels: 1 });
      const result2 = validateAudioConfig({ channels: 2 });
      expect(result1.valid).toBe(true);
      expect(result2.valid).toBe(true);
    });

    it('should reject invalid channel counts', () => {
      const result = validateAudioConfig({ channels: 5 });
      expect(result.valid).toBe(false);
    });

    it('should accept valid bit depths', () => {
      const validDepths = [8, 16, 24];
      for (const bitDepth of validDepths) {
        const result = validateAudioConfig({ bitDepth });
        expect(result.valid).toBe(true);
      }
    });

    it('should reject invalid bit depths', () => {
      const result = validateAudioConfig({ bitDepth: 12 });
      expect(result.valid).toBe(false);
    });

    it('should reject bit depth 32', () => {
      const result = validateAudioConfig({ bitDepth: 32 });
      expect(result.valid).toBe(false);
    });
  });

  describe('validateSessionConfig', () => {
    it('should validate correct session config', () => {
      const config = {
        recordAudio: true,
        maxDuration: 60000,
        silenceTimeout: 5000,
        enableVAD: true,
        vadThreshold: 0.5,
      };
      const result = validateSessionConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should validate empty config (all defaults)', () => {
      const result = validateSessionConfig({});
      expect(result.valid).toBe(true);
    });

    it('should reject negative maxDuration', () => {
      const result = validateSessionConfig({ maxDuration: -1000 });
      expect(result.valid).toBe(false);
    });

    it('should reject negative silenceTimeout', () => {
      const result = validateSessionConfig({ silenceTimeout: -500 });
      expect(result.valid).toBe(false);
    });

    it('should reject invalid vadThreshold', () => {
      const result1 = validateSessionConfig({ vadThreshold: -0.1 });
      const result2 = validateSessionConfig({ vadThreshold: 1.5 });
      expect(result1.valid).toBe(false);
      expect(result2.valid).toBe(false);
    });

    it('should accept valid vadThreshold', () => {
      const result = validateSessionConfig({ vadThreshold: 0.5 });
      expect(result.valid).toBe(true);
    });
  });

  describe('validateLanguageCode', () => {
    it('should validate correct language codes', () => {
      expect(validateLanguageCode('en-US')).toBe(true);
      expect(validateLanguageCode('es-ES')).toBe(true);
      expect(validateLanguageCode('zh-CN')).toBe(true);
      expect(validateLanguageCode('fr-FR')).toBe(true);
      expect(validateLanguageCode('de-DE')).toBe(true);
    });

    it('should validate language-only codes', () => {
      expect(validateLanguageCode('en')).toBe(true);
      expect(validateLanguageCode('es')).toBe(true);
      expect(validateLanguageCode('zh')).toBe(true);
    });

    it('should reject invalid codes', () => {
      expect(validateLanguageCode('')).toBe(false);
      expect(validateLanguageCode('x')).toBe(false);
      expect(validateLanguageCode('invalid-code-format')).toBe(false);
    });

    it('should handle case variations', () => {
      expect(validateLanguageCode('EN-US')).toBe(true);
      expect(validateLanguageCode('en-us')).toBe(true);
    });
  });

  describe('validateApiKey', () => {
    it('should validate that WebSpeechAPI does not need API key', () => {
      const result = validateApiKey(TranscriptionProvider.WebSpeechAPI);
      expect(result.valid).toBe(true);
    });

    it('should require API key for cloud providers', () => {
      const result = validateApiKey(TranscriptionProvider.Deepgram);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.code === 'MISSING_API_KEY')).toBe(true);
    });

    it('should validate valid API key for Deepgram', () => {
      const result = validateApiKey(TranscriptionProvider.Deepgram, 'valid-api-key-that-is-long-enough');
      expect(result.valid).toBe(true);
    });

    it('should validate valid API key for AssemblyAI', () => {
      const result = validateApiKey(TranscriptionProvider.AssemblyAI, 'valid-api-key-that-is-long-enough');
      expect(result.valid).toBe(true);
    });

    it('should warn for short API keys', () => {
      const result = validateApiKey(TranscriptionProvider.Deepgram, 'short');
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_API_KEY_FORMAT')).toBe(true);
    });
  });
});
