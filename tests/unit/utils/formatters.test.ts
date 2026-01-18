/**
 * Formatters Tests
 * Tests for text and data formatting utilities
 */

import {
  formatDuration,
  formatTimestamp,
  formatConfidence,
  formatFileSize,
  formatTranscriptForDisplay,
  formatAsPlainText,
  formatNumber,
  truncateText,
} from '../../../src/utils/formatters';
import { createMockTranscriptionResult } from '../../setup';

describe('Formatters', () => {
  describe('formatDuration', () => {
    it('should format milliseconds to readable format', () => {
      expect(formatDuration(0)).toBe('0s');
      expect(formatDuration(1000)).toBe('1s');
      expect(formatDuration(60000)).toBe('1m 0s');
      expect(formatDuration(61000)).toBe('1m 1s');
    });

    it('should handle hours', () => {
      expect(formatDuration(3661000)).toBe('1h 1m');
      expect(formatDuration(7200000)).toBe('2h 0m');
    });

    it('should format correctly', () => {
      expect(formatDuration(5000)).toBe('5s');
      expect(formatDuration(65000)).toBe('1m 5s');
    });

    it('should handle fractional milliseconds', () => {
      expect(formatDuration(1500)).toBe('1s');
      expect(formatDuration(1999)).toBe('1s');
    });

    it('should handle negative values', () => {
      expect(formatDuration(-1000)).toBe('0s');
    });
  });

  describe('formatTimestamp', () => {
    it('should format timestamp in default format', () => {
      const result = formatTimestamp(61000, 'readable');
      expect(result).toBe('1:01');
    });

    it('should support SRT format', () => {
      const result = formatTimestamp(3661500, 'srt');
      expect(result).toBe('01:01:01,500');
    });

    it('should support VTT format', () => {
      const result = formatTimestamp(3661500, 'vtt');
      expect(result).toBe('01:01:01.500');
    });

    it('should support ms format', () => {
      const result = formatTimestamp(3661000, 'ms');
      expect(result).toBe('3661000');
    });

    it('should support readable format with hours', () => {
      const result = formatTimestamp(3661000, 'readable');
      expect(result).toBe('1:01:01');
    });

    it('should handle negative values', () => {
      const result = formatTimestamp(-1000, 'readable');
      expect(result).toBe('0:00');
    });
  });

  describe('formatConfidence', () => {
    it('should format confidence as percentage', () => {
      expect(formatConfidence(0.95)).toBe('95%');
      expect(formatConfidence(1)).toBe('100%');
      expect(formatConfidence(0)).toBe('0%');
    });

    it('should handle decimal places', () => {
      expect(formatConfidence(0.956)).toBe('96%');
      expect(formatConfidence(0.5)).toBe('50%');
    });

    it('should return N/A for values outside [0, 1]', () => {
      expect(formatConfidence(1.5)).toBe('N/A');
      expect(formatConfidence(-0.5)).toBe('N/A');
    });
  });

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(formatFileSize(0)).toBe('0 B');
      expect(formatFileSize(512)).toBe('512 B');
      expect(formatFileSize(1023)).toBe('1023 B');
    });

    it('should format kilobytes correctly', () => {
      expect(formatFileSize(1024)).toBe('1.0 KB');
      expect(formatFileSize(1536)).toBe('1.5 KB');
      expect(formatFileSize(10240)).toBe('10.0 KB');
    });

    it('should format megabytes correctly', () => {
      expect(formatFileSize(1048576)).toBe('1.0 MB');
      expect(formatFileSize(1572864)).toBe('1.5 MB');
    });

    it('should format gigabytes correctly', () => {
      expect(formatFileSize(1073741824)).toBe('1.0 GB');
    });

    it('should handle negative values', () => {
      expect(formatFileSize(-100)).toBe('0 B');
    });
  });

  describe('formatTranscriptForDisplay', () => {
    it('should format basic transcript', () => {
      const results = [createMockTranscriptionResult({ text: 'Hello world', isFinal: true })];
      const formatted = formatTranscriptForDisplay(results);
      expect(formatted).toBe('Hello world');
    });

    it('should include confidence when option enabled', () => {
      const results = [createMockTranscriptionResult({ text: 'Hello', isFinal: true, confidence: 0.95 })];
      const formatted = formatTranscriptForDisplay(results, { showConfidence: true });
      expect(formatted).toContain('95%');
    });

    it('should include speaker when available', () => {
      const results = [createMockTranscriptionResult({ text: 'Hello', isFinal: true, speaker: 'Speaker 1' })];
      const formatted = formatTranscriptForDisplay(results);
      expect(formatted).toContain('Speaker 1:');
    });

    it('should include timestamp when option enabled', () => {
      const results = [createMockTranscriptionResult({ text: 'Hello', isFinal: true, timestamp: 61000 })];
      const formatted = formatTranscriptForDisplay(results, { showTimestamps: true });
      expect(formatted).toContain('[1:01]');
    });

    it('should highlight interim results when option enabled', () => {
      const results = [createMockTranscriptionResult({ text: 'Hello', isFinal: false })];
      const formatted = formatTranscriptForDisplay(results, { highlightInterim: true });
      expect(formatted).toBe('*Hello*');
    });

    it('should truncate long output', () => {
      const results = [createMockTranscriptionResult({ text: 'This is a very long transcript that should be truncated', isFinal: true })];
      const formatted = formatTranscriptForDisplay(results, { maxLength: 20 });
      expect(formatted.length).toBe(20);
      expect(formatted.endsWith('...')).toBe(true);
    });
  });

  describe('formatAsPlainText', () => {
    it('should join transcripts with spaces', () => {
      const results = [
        createMockTranscriptionResult({ text: 'Hello', isFinal: true }),
        createMockTranscriptionResult({ text: 'world', isFinal: true }),
      ];
      expect(formatAsPlainText(results)).toBe('Hello world');
    });

    it('should filter out interim results', () => {
      const results = [
        createMockTranscriptionResult({ text: 'Final', isFinal: true }),
        createMockTranscriptionResult({ text: 'Interim', isFinal: false }),
      ];
      expect(formatAsPlainText(results)).toBe('Final');
    });

    it('should handle empty array', () => {
      expect(formatAsPlainText([])).toBe('');
    });

    it('should trim whitespace', () => {
      const results = [
        createMockTranscriptionResult({ text: '  Hello  ', isFinal: true }),
      ];
      expect(formatAsPlainText(results)).toBe('Hello');
    });
  });

  describe('formatNumber', () => {
    it('should format numbers with locale', () => {
      const result = formatNumber(1000);
      expect(result).toBeTruthy();
    });

    it('should format large numbers', () => {
      const result = formatNumber(1000000);
      expect(result).toBeTruthy();
    });

    it('should handle zero', () => {
      expect(formatNumber(0)).toBe('0');
    });

    it('should handle negative numbers', () => {
      const result = formatNumber(-1000);
      expect(result).toContain('-');
    });
  });

  describe('truncateText', () => {
    it('should not truncate short text', () => {
      expect(truncateText('Hello', 10)).toBe('Hello');
    });

    it('should truncate long text', () => {
      const result = truncateText('Hello world this is a test', 15);
      expect(result.length).toBe(15);
      expect(result.endsWith('...')).toBe(true);
    });

    it('should handle exact length', () => {
      expect(truncateText('Hello', 5)).toBe('Hello');
    });

    it('should handle empty string', () => {
      expect(truncateText('', 10)).toBe('');
    });

    it('should handle very short maxLength', () => {
      const result = truncateText('Hello', 3);
      expect(result).toBe('...');
    });
  });
});
