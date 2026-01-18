/**
 * WebSpeechProvider Tests
 * Tests for the Web Speech API provider implementation
 */

import { WebSpeechProvider } from '../../../src/providers/WebSpeechProvider';
import { TranscriptionProvider, SessionState } from '../../../src/types';
import { nextTick } from '../../setup';

describe('WebSpeechProvider', () => {
  let provider: WebSpeechProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = new WebSpeechProvider({
      provider: TranscriptionProvider.WebSpeechAPI,
      language: 'en-US',
      interimResults: true,
    });
  });

  afterEach(async () => {
    try {
      await provider.stop();
      await provider.cleanup();
    } catch {
      // Ignore cleanup errors in tests
    }
    provider.removeAllListeners();
  });

  describe('isSupported', () => {
    it('should return true when SpeechRecognition is available', () => {
      expect(provider.isSupported()).toBe(true);
    });

    it('should return true for webkit prefixed version', () => {
      const originalSpeechRecognition = (global as any).SpeechRecognition;
      delete (global as any).SpeechRecognition;

      const newProvider = new WebSpeechProvider({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      expect(newProvider.isSupported()).toBe(true);

      (global as any).SpeechRecognition = originalSpeechRecognition;
    });
  });

  describe('initialize', () => {
    it('should create recognition instance', async () => {
      await provider.initialize();
      expect(provider['recognition']).toBeDefined();
    });

    it('should configure recognition settings', async () => {
      await provider.initialize();
      const recognition = provider['recognition'];

      expect(recognition.continuous).toBe(true);
      expect(recognition.interimResults).toBe(true);
      expect(recognition.lang).toBe('en-US');
    });

    it('should set state to INITIALIZING after initialization', async () => {
      await provider.initialize();
      // State is INITIALIZING until start() is called
      expect(provider.getState()).toBe(SessionState.INITIALIZING);
    });

    it('should handle different language settings', async () => {
      const spanishProvider = new WebSpeechProvider({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'es-ES',
      });

      await spanishProvider.initialize();
      expect(spanishProvider['recognition'].lang).toBe('es-ES');
    });
  });

  describe('start', () => {
    beforeEach(async () => {
      await provider.initialize();
    });

    it('should start recognition', async () => {
      await provider.start();
      expect(provider['recognition'].start).toHaveBeenCalled();
    });

    it('should set state to ACTIVE', async () => {
      await provider.start();
      await nextTick();
      expect(provider.getState()).toBe(SessionState.ACTIVE);
    });

    it('should emit start event', async () => {
      const startListener = jest.fn();
      provider.on('start', startListener);

      await provider.start();
      await nextTick();

      expect(startListener).toHaveBeenCalled();
    });
  });

  describe('stop', () => {
    beforeEach(async () => {
      await provider.initialize();
      await provider.start();
      await nextTick();
    });

    it('should stop recognition', async () => {
      await provider.stop();
      expect(provider['recognition'].stop).toHaveBeenCalled();
    });

    it('should set state to STOPPED', async () => {
      await provider.stop();
      await nextTick();
      expect(provider.getState()).toBe(SessionState.STOPPED);
    });

    it('should emit stop event', async () => {
      const stopListener = jest.fn();
      provider.on('stop', stopListener);

      await provider.stop();
      await nextTick();

      expect(stopListener).toHaveBeenCalled();
    });
  });

  describe('pause and resume', () => {
    beforeEach(async () => {
      await provider.initialize();
      await provider.start();
      await nextTick();
    });

    it('should pause recognition', () => {
      provider.pause();
      expect(provider.getState()).toBe(SessionState.PAUSED);
    });

    it('should emit pause event', () => {
      const pauseListener = jest.fn();
      provider.on('pause', pauseListener);

      provider.pause();

      expect(pauseListener).toHaveBeenCalled();
    });

    it('should resume recognition', async () => {
      provider.pause();
      provider.resume();

      await nextTick();
      expect(provider.getState()).toBe(SessionState.ACTIVE);
    });

    it('should emit resume event', async () => {
      const resumeListener = jest.fn();
      provider.on('resume', resumeListener);

      provider.pause();
      provider.resume();

      expect(resumeListener).toHaveBeenCalled();
    });
  });

  describe('transcript handling', () => {
    beforeEach(async () => {
      await provider.initialize();
      await provider.start();
      await nextTick();
    });

    it('should emit transcript for interim results', () => {
      const transcriptListener = jest.fn();
      provider.on('transcript', transcriptListener);

      provider['recognition'].simulateResult('Hello', false, 0.9);

      expect(transcriptListener).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Hello',
          isFinal: false,
        })
      );
    });

    it('should emit transcript for final results', () => {
      const transcriptListener = jest.fn();
      provider.on('transcript', transcriptListener);

      provider['recognition'].simulateResult('Hello world', true, 0.95);

      expect(transcriptListener).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Hello world',
          isFinal: true,
          confidence: 0.95,
        })
      );
    });
  });

  describe('error handling', () => {
    beforeEach(async () => {
      await provider.initialize();
    });

    it('should handle recognition errors', () => {
      const errorListener = jest.fn();
      provider.on('error', errorListener);

      provider['recognition'].onerror({
        type: 'error',
        error: 'network',
        message: 'Network error',
      });

      expect(errorListener).toHaveBeenCalled();
    });

    it('should set state to ERROR on error', () => {
      provider['recognition'].onerror({
        type: 'error',
        error: 'audio-capture',
        message: 'Audio capture error',
      });

      expect(provider.getState()).toBe(SessionState.ERROR);
    });
  });

  describe('cleanup', () => {
    it('should clean up resources', async () => {
      await provider.initialize();
      await provider.start();
      await nextTick();

      // Get reference to recognition before cleanup
      const recognition = provider['recognition'];
      expect(recognition).not.toBeNull();

      await provider.cleanup();

      // Verify cleanup occurred - recognition should be null
      expect(provider['recognition']).toBeNull();
      // And stop should have been called on the original recognition
      expect(recognition.stop).toHaveBeenCalled();
    });
  });
});
