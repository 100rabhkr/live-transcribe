/**
 * BaseTranscriber Tests
 * Tests for the abstract base transcriber class
 */

import { BaseTranscriber } from '../../../src/core/BaseTranscriber';
import { SessionState, TranscriptionConfig, TranscriptionProvider } from '../../../src/types';
import { nextTick } from '../../setup';

// Create a concrete test implementation
class TestTranscriber extends BaseTranscriber {
  isSupported = jest.fn(() => true);
  initialize = jest.fn(() => Promise.resolve());
  start = jest.fn(async () => {
    this.setState(SessionState.ACTIVE);
    this.emit('start');
  });
  stop = jest.fn(async () => {
    this.setState(SessionState.STOPPED);
    this.emit('stop');
  });
  pause = jest.fn(() => {
    this.setState(SessionState.PAUSED);
    this.emit('pause');
  });
  resume = jest.fn(() => {
    this.setState(SessionState.ACTIVE);
    this.emit('resume');
  });
  sendAudio = jest.fn();
  cleanup = jest.fn(() => Promise.resolve());

  // Expose protected methods for testing
  public testSetState(state: SessionState): void {
    this.setState(state);
  }

  public testHandleError(error: Error): void {
    this.handleError(error);
  }

  public testEmitTranscript(text: string, isFinal: boolean = false): void {
    this.emit('transcript', {
      text,
      isFinal,
      confidence: 0.95,
      timestamp: Date.now(),
    });
  }
}

describe('BaseTranscriber', () => {
  let transcriber: TestTranscriber;
  let config: TranscriptionConfig;

  beforeEach(() => {
    config = {
      provider: TranscriptionProvider.Custom,
      language: 'en-US',
      interimResults: true,
    };
    transcriber = new TestTranscriber(config);
  });

  afterEach(() => {
    transcriber.removeAllListeners();
  });

  describe('constructor', () => {
    it('should initialize with IDLE state', () => {
      expect(transcriber.getState()).toBe(SessionState.IDLE);
    });

    it('should store config merged with defaults', () => {
      // Config is merged with DEFAULT_TRANSCRIPTION_CONFIG
      expect(transcriber['config']).toMatchObject({
        provider: TranscriptionProvider.Custom,
        language: 'en-US',
        interimResults: true,
      });
    });

    it('should generate unique session ID in metadata', () => {
      const transcriber2 = new TestTranscriber(config);
      // Session ID is stored in sessionMetadata.id
      expect(transcriber.getMetadata().id).toBeDefined();
      expect(transcriber2.getMetadata().id).toBeDefined();
      expect(transcriber.getMetadata().id).not.toBe(transcriber2.getMetadata().id);
    });
  });

  describe('getState', () => {
    it('should return current state', () => {
      expect(transcriber.getState()).toBe(SessionState.IDLE);
      transcriber.testSetState(SessionState.ACTIVE);
      expect(transcriber.getState()).toBe(SessionState.ACTIVE);
    });
  });

  describe('getMetadata', () => {
    it('should return session metadata', () => {
      const metadata = transcriber.getMetadata();
      expect(metadata).toHaveProperty('id');
      expect(metadata).toHaveProperty('startTime');
      expect(metadata.wordCount).toBe(0);
    });
  });

  describe('state management', () => {
    it('should emit stateChange event on state change', () => {
      const stateChangeListener = jest.fn();
      transcriber.on('stateChange', stateChangeListener);

      transcriber.testSetState(SessionState.ACTIVE);

      expect(stateChangeListener).toHaveBeenCalledWith(SessionState.ACTIVE);
    });

    it('should not emit if state unchanged', () => {
      transcriber.testSetState(SessionState.IDLE);
      const stateChangeListener = jest.fn();
      transcriber.on('stateChange', stateChangeListener);

      transcriber.testSetState(SessionState.IDLE);

      expect(stateChangeListener).not.toHaveBeenCalled();
    });

    it('should track all state transitions', async () => {
      const states: SessionState[] = [];
      transcriber.on('stateChange', (state) => states.push(state));

      await transcriber.start();
      transcriber.pause();
      transcriber.resume();
      await transcriber.stop();

      expect(states).toEqual([
        SessionState.ACTIVE,
        SessionState.PAUSED,
        SessionState.ACTIVE,
        SessionState.STOPPED,
      ]);
    });
  });

  describe('event handling', () => {
    it('should emit transcript events', () => {
      const transcriptListener = jest.fn();
      transcriber.on('transcript', transcriptListener);

      transcriber.testEmitTranscript('Hello world', true);

      expect(transcriptListener).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Hello world',
          isFinal: true,
          confidence: 0.95,
        })
      );
    });

    it('should emit start event', async () => {
      const startListener = jest.fn();
      transcriber.on('start', startListener);

      await transcriber.start();

      expect(startListener).toHaveBeenCalled();
    });

    it('should emit stop event', async () => {
      const stopListener = jest.fn();
      transcriber.on('stop', stopListener);

      await transcriber.start();
      await transcriber.stop();

      expect(stopListener).toHaveBeenCalled();
    });

    it('should emit pause event', async () => {
      const pauseListener = jest.fn();
      transcriber.on('pause', pauseListener);

      await transcriber.start();
      transcriber.pause();

      expect(pauseListener).toHaveBeenCalled();
    });

    it('should emit resume event', async () => {
      const resumeListener = jest.fn();
      transcriber.on('resume', resumeListener);

      await transcriber.start();
      transcriber.pause();
      transcriber.resume();

      expect(resumeListener).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should emit error event and set state to ERROR', () => {
      const errorListener = jest.fn();
      transcriber.on('error', errorListener);

      const error = new Error('Test error');
      transcriber.testHandleError(error);

      expect(errorListener).toHaveBeenCalled();
      expect(transcriber.getState()).toBe(SessionState.ERROR);
    });

    it('should include error details in event', () => {
      const errorListener = jest.fn();
      transcriber.on('error', errorListener);

      const error = new Error('Specific error message');
      transcriber.testHandleError(error);

      expect(errorListener).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Specific error message'),
        })
      );
    });
  });

  describe('lifecycle methods', () => {
    it('should call initialize', async () => {
      await transcriber.initialize();
      expect(transcriber.initialize).toHaveBeenCalled();
    });

    it('should call start', async () => {
      await transcriber.start();
      expect(transcriber.start).toHaveBeenCalled();
    });

    it('should call stop', async () => {
      await transcriber.stop();
      expect(transcriber.stop).toHaveBeenCalled();
    });

    it('should call pause', () => {
      transcriber.pause();
      expect(transcriber.pause).toHaveBeenCalled();
    });

    it('should call resume', () => {
      transcriber.resume();
      expect(transcriber.resume).toHaveBeenCalled();
    });

    it('should call cleanup', async () => {
      await transcriber.cleanup();
      expect(transcriber.cleanup).toHaveBeenCalled();
    });
  });

  describe('isSupported', () => {
    it('should check provider support', () => {
      expect(transcriber.isSupported()).toBe(true);
      expect(transcriber.isSupported).toHaveBeenCalled();
    });
  });

  describe('language switching', () => {
    it('should return current language with getLanguage', () => {
      expect(transcriber.getLanguage()).toBe('en-US');
    });

    it('should update language with setLanguage', async () => {
      await transcriber.setLanguage('es-ES');
      expect(transcriber.getLanguage()).toBe('es-ES');
    });

    it('should emit languageChange event', async () => {
      const languageChangeListener = jest.fn();
      transcriber.on('languageChange', languageChangeListener);

      await transcriber.setLanguage('fr-FR');

      expect(languageChangeListener).toHaveBeenCalledWith({
        from: 'en-US',
        to: 'fr-FR',
      });
    });

    it('should restart when active and language changes', async () => {
      await transcriber.start();
      expect(transcriber.getState()).toBe(SessionState.ACTIVE);

      // Reset mocks to track new calls
      transcriber.stop.mockClear();
      transcriber.initialize.mockClear();
      transcriber.start.mockClear();

      await transcriber.setLanguage('de-DE');

      // Should have stopped, reinitialized, and started again
      expect(transcriber.stop).toHaveBeenCalled();
      expect(transcriber.initialize).toHaveBeenCalled();
      expect(transcriber.start).toHaveBeenCalled();
    });

    it('should not restart when idle and language changes', async () => {
      transcriber.stop.mockClear();
      transcriber.initialize.mockClear();
      transcriber.start.mockClear();

      await transcriber.setLanguage('ja-JP');

      expect(transcriber.stop).not.toHaveBeenCalled();
      expect(transcriber.initialize).not.toHaveBeenCalled();
      expect(transcriber.start).not.toHaveBeenCalled();
      expect(transcriber.getLanguage()).toBe('ja-JP');
    });

    it('should handle multiple language changes', async () => {
      const languages: string[] = [];
      transcriber.on('languageChange', (change) => languages.push(change.to));

      await transcriber.setLanguage('es-ES');
      await transcriber.setLanguage('fr-FR');
      await transcriber.setLanguage('de-DE');

      expect(languages).toEqual(['es-ES', 'fr-FR', 'de-DE']);
      expect(transcriber.getLanguage()).toBe('de-DE');
    });
  });
});
