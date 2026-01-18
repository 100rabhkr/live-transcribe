/**
 * JSONExporter Tests
 * Tests for JSON export functionality
 */

import { JSONExporter } from '../../../src/utils/exporters/JSONExporter';
import { createMockTranscriptionResult, createMockSessionMetadata } from '../../setup';

describe('JSONExporter', () => {
  describe('export', () => {
    it('should export session data as JSON', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [
          createMockTranscriptionResult({ text: 'Hello', isFinal: true }),
          createMockTranscriptionResult({ text: 'World', isFinal: true }),
        ],
      };

      const result = JSONExporter.export(sessionData);
      expect(typeof result).toBe('string');

      const parsed = JSON.parse(result);
      expect(parsed.version).toBe('1.0.0');
      expect(parsed.session).toBeDefined();
      expect(parsed.session.transcripts).toHaveLength(2);
    });

    it('should include export timestamp', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [],
      };

      const result = JSONExporter.export(sessionData);
      const parsed = JSON.parse(result);

      expect(parsed.exportedAt).toBeDefined();
      expect(typeof parsed.exportedAt).toBe('number');
    });

    it('should produce minified JSON', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [],
      };

      const result = JSONExporter.export(sessionData);
      expect(result.includes('\n')).toBe(false);
    });

    it('should preserve transcript data', () => {
      const transcript = createMockTranscriptionResult({
        text: 'Test transcript',
        confidence: 0.98,
        speaker: 'Speaker 1',
      });
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [transcript],
      };

      const result = JSONExporter.export(sessionData);
      const parsed = JSON.parse(result);

      expect(parsed.session.transcripts[0].text).toBe('Test transcript');
      expect(parsed.session.transcripts[0].confidence).toBe(0.98);
      expect(parsed.session.transcripts[0].speaker).toBe('Speaker 1');
    });
  });

  describe('exportPretty', () => {
    it('should export formatted JSON', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [],
      };

      const result = JSONExporter.exportPretty(sessionData);
      expect(result.includes('\n')).toBe(true);
    });

    it('should use default indent of 2', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [],
      };

      const result = JSONExporter.exportPretty(sessionData);
      expect(result.includes('  ')).toBe(true);
    });

    it('should accept custom indent', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [],
      };

      const result = JSONExporter.exportPretty(sessionData, 4);
      expect(result.includes('    ')).toBe(true);
    });
  });

  describe('parse', () => {
    it('should parse valid JSON export', () => {
      const sessionData = {
        metadata: createMockSessionMetadata(),
        transcripts: [createMockTranscriptionResult()],
      };
      const exported = JSONExporter.export(sessionData);
      const parsed = JSONExporter.parse(exported);

      expect(parsed.version).toBe('1.0.0');
      expect(parsed.session).toBeDefined();
    });

    it('should throw on invalid JSON', () => {
      expect(() => JSONExporter.parse('invalid json')).toThrow();
    });

    it('should throw on missing version', () => {
      const invalidExport = JSON.stringify({ session: {} });
      expect(() => JSONExporter.parse(invalidExport)).toThrow('Invalid session export format');
    });

    it('should throw on missing session', () => {
      const invalidExport = JSON.stringify({ version: '1.0.0' });
      expect(() => JSONExporter.parse(invalidExport)).toThrow('Invalid session export format');
    });
  });
});
