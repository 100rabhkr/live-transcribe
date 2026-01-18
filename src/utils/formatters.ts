import type { TranscriptionResult } from '../types';

/**
 * Timestamp format options
 */
export type TimestampFormat = 'srt' | 'vtt' | 'readable' | 'iso' | 'ms';

/**
 * Display options for transcript formatting
 */
export interface DisplayOptions {
  /** Show timestamps */
  showTimestamps?: boolean;
  /** Show confidence scores */
  showConfidence?: boolean;
  /** Highlight interim results */
  highlightInterim?: boolean;
  /** Maximum text length */
  maxLength?: number;
}

/**
 * Format duration in milliseconds to readable string
 * @param ms - Duration in milliseconds
 * @returns Formatted string (e.g., "2m 30s")
 */
export function formatDuration(ms: number): string {
  if (ms < 0) return '0s';

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}

/**
 * Format timestamp to specified format
 * @param ms - Time in milliseconds
 * @param format - Output format
 * @returns Formatted timestamp
 */
export function formatTimestamp(ms: number, format: TimestampFormat = 'readable'): string {
  if (ms < 0) ms = 0;

  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.floor(ms % 1000);

  const pad = (n: number, length: number = 2): string => String(n).padStart(length, '0');

  switch (format) {
    case 'srt':
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milliseconds, 3)}`;

    case 'vtt':
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(milliseconds, 3)}`;

    case 'readable':
      if (hours > 0) {
        return `${hours}:${pad(minutes)}:${pad(seconds)}`;
      }
      return `${minutes}:${pad(seconds)}`;

    case 'iso':
      return new Date(ms).toISOString();

    case 'ms':
      return String(ms);

    default:
      return String(ms);
  }
}

/**
 * Format confidence score as percentage
 * @param confidence - Confidence value (0-1)
 * @returns Formatted percentage string
 */
export function formatConfidence(confidence: number): string {
  if (confidence < 0 || confidence > 1) {
    return 'N/A';
  }
  return `${Math.round(confidence * 100)}%`;
}

/**
 * Format file size in bytes to human-readable string
 * @param bytes - Size in bytes
 * @returns Formatted size string
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let unitIndex = 0;
  let size = bytes;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}

/**
 * Format transcripts for display
 * @param results - Transcription results
 * @param options - Display options
 * @returns Formatted string
 */
export function formatTranscriptForDisplay(
  results: TranscriptionResult[],
  options: DisplayOptions = {}
): string {
  const {
    showTimestamps = false,
    showConfidence = false,
    highlightInterim = false,
    maxLength,
  } = options;

  const parts: string[] = [];

  for (const result of results) {
    let text = result.text;

    // Add prefix markers
    const prefix: string[] = [];

    if (showTimestamps && result.timestamp) {
      const time = formatTimestamp(result.timestamp, 'readable');
      prefix.push(`[${time}]`);
    }

    if (result.speaker) {
      prefix.push(`${result.speaker}:`);
    }

    if (showConfidence && result.confidence !== undefined) {
      prefix.push(`(${formatConfidence(result.confidence)})`);
    }

    // Format text
    if (highlightInterim && !result.isFinal) {
      text = `*${text}*`;
    }

    // Combine
    const line = prefix.length > 0 ? `${prefix.join(' ')} ${text}` : text;
    parts.push(line);
  }

  let output = parts.join('\n');

  // Truncate if needed
  if (maxLength && output.length > maxLength) {
    output = output.substring(0, maxLength - 3) + '...';
  }

  return output;
}

/**
 * Format transcript as plain text
 * @param results - Transcription results
 * @param finalOnly - Only include final results
 * @returns Plain text string
 */
export function formatAsPlainText(results: TranscriptionResult[], finalOnly: boolean = true): string {
  const filtered = finalOnly ? results.filter(r => r.isFinal) : results;
  return filtered.map(r => r.text).join(' ').trim();
}

/**
 * Format number with thousand separators
 * @param num - Number to format
 * @returns Formatted string
 */
export function formatNumber(num: number): string {
  return num.toLocaleString();
}

/**
 * Truncate text with ellipsis
 * @param text - Text to truncate
 * @param maxLength - Maximum length
 * @returns Truncated text
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}
