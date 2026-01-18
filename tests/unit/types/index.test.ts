/**
 * Type Definition Tests
 * Tests for TypeScript enums and type exports
 */

import {
  TranscriptionProvider,
  SessionState,
  ErrorCode,
  AudioEncoding,
  DEFAULT_AUDIO_CONFIG,
  DEFAULT_TRANSCRIPTION_CONFIG,
  DEFAULT_SESSION_CONFIG,
} from '../../../src/types';

describe('Type Definitions', () => {
  describe('TranscriptionProvider', () => {
    it('should have all provider types', () => {
      expect(TranscriptionProvider.WebSpeechAPI).toBe('web-speech');
      expect(TranscriptionProvider.Deepgram).toBe('deepgram');
      expect(TranscriptionProvider.AssemblyAI).toBe('assemblyai');
      expect(TranscriptionProvider.Custom).toBe('custom');
    });

    it('should have correct number of providers', () => {
      const providers = Object.values(TranscriptionProvider);
      expect(providers).toHaveLength(4);
    });
  });

  describe('SessionState', () => {
    it('should have all state types', () => {
      expect(SessionState.IDLE).toBe('idle');
      expect(SessionState.INITIALIZING).toBe('initializing');
      expect(SessionState.ACTIVE).toBe('active');
      expect(SessionState.PAUSED).toBe('paused');
      expect(SessionState.STOPPING).toBe('stopping');
      expect(SessionState.STOPPED).toBe('stopped');
      expect(SessionState.ERROR).toBe('error');
    });

    it('should have correct number of states', () => {
      const states = Object.values(SessionState);
      expect(states).toHaveLength(7);
    });
  });

  describe('ErrorCode', () => {
    it('should have all error codes', () => {
      expect(ErrorCode.INITIALIZATION_FAILED).toBe('initialization_failed');
      expect(ErrorCode.AUTHENTICATION_FAILED).toBe('authentication_failed');
      expect(ErrorCode.NETWORK_ERROR).toBe('network_error');
      expect(ErrorCode.MICROPHONE_ACCESS_DENIED).toBe('microphone_access_denied');
      expect(ErrorCode.UNSUPPORTED_BROWSER).toBe('unsupported_browser');
      expect(ErrorCode.INVALID_CONFIG).toBe('invalid_config');
      expect(ErrorCode.PROVIDER_ERROR).toBe('provider_error');
      expect(ErrorCode.UNKNOWN_ERROR).toBe('unknown_error');
    });
  });

  describe('AudioEncoding', () => {
    it('should have all encoding types', () => {
      expect(AudioEncoding.LINEAR16).toBe('linear16');
      expect(AudioEncoding.MULAW).toBe('mulaw');
      expect(AudioEncoding.ALAW).toBe('alaw');
      expect(AudioEncoding.OPUS).toBe('opus');
    });
  });

  describe('Default Configs', () => {
    describe('DEFAULT_AUDIO_CONFIG', () => {
      it('should have correct default values', () => {
        expect(DEFAULT_AUDIO_CONFIG.sampleRate).toBe(16000);
        expect(DEFAULT_AUDIO_CONFIG.channels).toBe(1);
        expect(DEFAULT_AUDIO_CONFIG.encoding).toBe(AudioEncoding.LINEAR16);
        expect(DEFAULT_AUDIO_CONFIG.bitDepth).toBe(16);
      });
    });

    describe('DEFAULT_TRANSCRIPTION_CONFIG', () => {
      it('should have correct default values', () => {
        expect(DEFAULT_TRANSCRIPTION_CONFIG.language).toBe('en-US');
        expect(DEFAULT_TRANSCRIPTION_CONFIG.interimResults).toBe(true);
        expect(DEFAULT_TRANSCRIPTION_CONFIG.punctuation).toBe(true);
        expect(DEFAULT_TRANSCRIPTION_CONFIG.profanityFilter).toBe(false);
      });
    });

    describe('DEFAULT_SESSION_CONFIG', () => {
      it('should have correct default values', () => {
        expect(DEFAULT_SESSION_CONFIG.recordAudio).toBe(false);
        expect(DEFAULT_SESSION_CONFIG.maxDuration).toBe(0);
        expect(DEFAULT_SESSION_CONFIG.silenceTimeout).toBe(0);
        expect(DEFAULT_SESSION_CONFIG.enableVAD).toBe(false);
        expect(DEFAULT_SESSION_CONFIG.vadThreshold).toBe(0.5);
      });
    });
  });
});
