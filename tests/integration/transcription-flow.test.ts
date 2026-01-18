/**
 * Integration Tests - Transcription Flow
 * Tests for complete transcription workflow
 */

import {
  createSession,
  createTranscriber,
  TranscriptionProvider,
  SessionState,
  BaseTranscriber,
} from '../../src';
import { nextTick, wait } from '../setup';

describe('Transcription Flow Integration', () => {
  describe('Basic Workflow', () => {
    it('should complete full transcription lifecycle', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      const events: string[] = [];
      const provider = session.provider as BaseTranscriber;

      provider.on('start', () => events.push('start'));
      provider.on('stop', () => events.push('stop'));

      await session.start();
      await nextTick();
      await session.stop();
      await nextTick();

      expect(events).toContain('start');
      expect(events).toContain('stop');
    });

    it('should track state changes', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      const states: SessionState[] = [];
      const provider = session.provider as BaseTranscriber;

      provider.on('stateChange', (state) => states.push(state));

      await session.start();
      await nextTick();

      expect(states).toContain(SessionState.ACTIVE);

      await session.stop();
      await nextTick();

      expect(states).toContain(SessionState.STOPPED);
    });

    it('should support pause and resume', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      await session.start();
      await nextTick();

      session.pause();
      expect(session.getState()).toBe(SessionState.PAUSED);

      session.resume();
      await nextTick();
      expect(session.getState()).toBe(SessionState.ACTIVE);

      await session.stop();
    });
  });

  describe('Session Management', () => {
    it('should generate unique session IDs', () => {
      const session1 = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      const session2 = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      expect(session1.id).not.toBe(session2.id);
    });

    it('should store transcripts', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      await session.start();
      await nextTick();

      // Manually add a transcript for testing
      session.addTranscript({
        text: 'Hello world',
        isFinal: true,
        timestamp: Date.now(),
      });

      const transcripts = session.getTranscripts(true);
      expect(transcripts).toHaveLength(1);
      expect(transcripts[0].text).toBe('Hello world');

      await session.stop();
    });

    it('should export session data', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      session.addTranscript({
        text: 'Test transcript',
        isFinal: true,
        timestamp: Date.now(),
      });

      const exported = session.export('json');

      expect(exported.format).toBe('json');
      expect(exported.data).toContain('Test transcript');
      expect(exported.filename).toContain('.json');
    });

    it('should get full text from transcripts', () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      session.addTranscript({ text: 'Hello', isFinal: true, timestamp: Date.now() });
      session.addTranscript({ text: 'world', isFinal: true, timestamp: Date.now() });

      const fullText = session.getFullText();
      expect(fullText).toBe('Hello world');
    });

    it('should get session statistics', async () => {
      const session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      session.addTranscript({
        text: 'Hello world',
        isFinal: true,
        confidence: 0.95,
        timestamp: Date.now(),
      });

      const stats = session.getStatistics();

      expect(stats.wordCount).toBe(2);
      expect(stats.transcriptCount).toBe(1);
      expect(stats.averageConfidence).toBe(0.95);
    });
  });

  describe('Export Formats', () => {
    let session: any;

    beforeEach(() => {
      session = createSession({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      });

      session.addTranscript({
        text: 'First transcript',
        isFinal: true,
        timestamp: Date.now(),
      });

      session.addTranscript({
        text: 'Second transcript',
        isFinal: true,
        timestamp: Date.now() + 1000,
      });
    });

    it('should export to JSON', () => {
      const exported = session.export('json');
      expect(exported.format).toBe('json');
      expect(exported.mimeType).toBe('application/json');
      expect(() => JSON.parse(exported.data as string)).not.toThrow();
    });

    it('should export to text', () => {
      const exported = session.export('text');
      expect(exported.format).toBe('text');
      expect(exported.mimeType).toBe('text/plain');
      expect(exported.data).toContain('First transcript');
    });

    it('should export to SRT', () => {
      const exported = session.export('srt');
      expect(exported.format).toBe('srt');
      expect(exported.data).toMatch(/\d+ --> \d+/);
    });

    it('should export to VTT', () => {
      const exported = session.export('vtt');
      expect(exported.format).toBe('vtt');
      expect(exported.data).toContain('WEBVTT');
    });

    it('should export to CSV', () => {
      const exported = session.export('csv');
      expect(exported.format).toBe('csv');
      expect(exported.mimeType).toBe('text/csv');
    });
  });

  describe('Error Handling', () => {
    it('should emit error events', async () => {
      const transcriber = createTranscriber({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      }) as BaseTranscriber;

      const errors: any[] = [];
      transcriber.on('error', (error) => errors.push(error));

      // Trigger an error by calling protected method
      (transcriber as any).handleError(new Error('Test error'));

      expect(errors.length).toBeGreaterThan(0);
    });

    it('should set state to ERROR on error', async () => {
      const transcriber = createTranscriber({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
      }) as BaseTranscriber;

      (transcriber as any).handleError(new Error('Test error'));

      expect(transcriber.getState()).toBe(SessionState.ERROR);
    });
  });

  describe('Provider Configuration', () => {
    it('should accept Web Speech API configuration', () => {
      const transcriber = createTranscriber({
        provider: TranscriptionProvider.WebSpeechAPI,
        language: 'en-US',
        interimResults: true,
      });

      expect(transcriber.isSupported()).toBe(true);
    });

    it('should throw for missing API key on cloud providers', () => {
      expect(() => {
        createTranscriber({
          provider: TranscriptionProvider.Deepgram,
          language: 'en-US',
        });
      }).toThrow('API key is required');
    });

    it('should accept Deepgram configuration with API key', () => {
      const transcriber = createTranscriber({
        provider: TranscriptionProvider.Deepgram,
        apiKey: 'test-api-key',
        language: 'en-US',
      });

      expect(transcriber).toBeDefined();
    });

    it('should accept AssemblyAI configuration with API key', () => {
      const transcriber = createTranscriber({
        provider: TranscriptionProvider.AssemblyAI,
        apiKey: 'test-api-key',
        language: 'en-US',
      });

      expect(transcriber).toBeDefined();
    });
  });
});
