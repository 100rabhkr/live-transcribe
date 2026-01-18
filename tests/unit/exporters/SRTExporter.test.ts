/**
 * SRTExporter Tests
 * Tests for SRT subtitle export functionality
 */

import { SRTExporter } from '../../../src/utils/exporters/SRTExporter';
import { createMockTranscriptionResult } from '../../setup';

describe('SRTExporter', () => {
  describe('export', () => {
    it('should export transcripts as SRT format', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: 'Hello world', isFinal: true }),
          createMockTranscriptionResult({ text: 'How are you', isFinal: true }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      expect(result).toContain('1\n');
      expect(result).toContain('Hello world');
      expect(result).toContain('2\n');
      expect(result).toContain('How are you');
    });

    it('should include sequence numbers', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: 'First', isFinal: true }),
          createMockTranscriptionResult({ text: 'Second', isFinal: true }),
          createMockTranscriptionResult({ text: 'Third', isFinal: true }),
        ],
      };

      const result = SRTExporter.export(sessionData);
      const lines = result.split('\n');

      expect(lines[0]).toBe('1');
      expect(lines.indexOf('2')).toBeGreaterThan(0);
      expect(lines.indexOf('3')).toBeGreaterThan(0);
    });

    it('should format timestamps correctly', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: 'Test', isFinal: true }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      // SRT format: HH:MM:SS,mmm --> HH:MM:SS,mmm
      expect(result).toMatch(/\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}/);
    });

    it('should filter out interim results', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: 'Final', isFinal: true }),
          createMockTranscriptionResult({ text: 'Interim', isFinal: false }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      expect(result).toContain('Final');
      expect(result).not.toContain('Interim');
    });

    it('should skip empty text', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: '   ', isFinal: true }),
          createMockTranscriptionResult({ text: 'Valid', isFinal: true }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      expect(result).toContain('Valid');
      expect(result).not.toMatch(/1\n\d{2}:\d{2}:\d{2},\d{3}.*\n\s*\n/);
    });

    it('should use word timing when available', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({
            text: 'Hello world',
            isFinal: true,
            words: [
              { text: 'Hello', start: 1000, end: 1500 },
              { text: 'world', start: 1500, end: 2000 },
            ],
          }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      // Should use word timing (start: 1000ms = 00:00:01,000)
      expect(result).toContain('00:00:01,000');
    });

    it('should handle empty transcripts', () => {
      const sessionData = { transcripts: [] };
      const result = SRTExporter.export(sessionData);
      expect(result).toBe('');
    });

    it('should add blank line between entries', () => {
      const sessionData = {
        transcripts: [
          createMockTranscriptionResult({ text: 'First', isFinal: true }),
          createMockTranscriptionResult({ text: 'Second', isFinal: true }),
        ],
      };

      const result = SRTExporter.export(sessionData);

      // Should have blank line between entries
      expect(result).toMatch(/First\n\n2\n/);
    });
  });
});
