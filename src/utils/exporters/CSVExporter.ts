import type { TranscriptionResult, CSVExportOptions } from '../../types';

/**
 * Session data for CSV export
 */
interface SessionData {
  transcripts: TranscriptionResult[];
}

/**
 * Exports transcription sessions to CSV format
 */
export class CSVExporter {
  /**
   * Export session transcripts to CSV format
   * @param session - Session data to export
   * @param options - Export options
   * @returns CSV formatted string
   */
  static export(session: SessionData, options: CSVExportOptions = {}): string {
    const {
      delimiter = ',',
      includeHeaders = true,
      columns = ['timestamp', 'text', 'isFinal', 'confidence', 'speaker'],
    } = options;

    const rows: string[] = [];

    // Add header row
    if (includeHeaders) {
      rows.push(columns.map(col => this.escapeField(col, delimiter)).join(delimiter));
    }

    // Add data rows
    for (const transcript of session.transcripts) {
      const values = columns.map(col => {
        const value = this.getFieldValue(transcript, col);
        return this.escapeField(String(value), delimiter);
      });
      rows.push(values.join(delimiter));
    }

    return rows.join('\n');
  }

  /**
   * Export only final transcripts
   * @param session - Session data to export
   * @param options - Export options
   * @returns CSV formatted string
   */
  static exportFinalOnly(session: SessionData, options: CSVExportOptions = {}): string {
    const filteredSession = {
      transcripts: session.transcripts.filter(t => t.isFinal),
    };
    return this.export(filteredSession, options);
  }

  /**
   * Get field value from transcript
   * @param transcript - Transcription result
   * @param field - Field name
   * @returns Field value
   */
  private static getFieldValue(transcript: TranscriptionResult, field: string): string | number | boolean {
    switch (field) {
      case 'timestamp':
        return transcript.timestamp || '';
      case 'text':
        return transcript.text || '';
      case 'isFinal':
        return transcript.isFinal;
      case 'confidence':
        return transcript.confidence !== undefined ? transcript.confidence : '';
      case 'speaker':
        return transcript.speaker || '';
      case 'language':
        return transcript.language || '';
      case 'wordCount':
        return transcript.text ? transcript.text.split(/\s+/).filter(w => w).length : 0;
      case 'startTime':
        return transcript.words?.[0]?.start || '';
      case 'endTime':
        return transcript.words?.[transcript.words.length - 1]?.end || '';
      default:
        return '';
    }
  }

  /**
   * Escape field for CSV format
   * @param field - Field value
   * @param delimiter - CSV delimiter
   * @returns Escaped field
   */
  private static escapeField(field: string, delimiter: string): string {
    // Check if field needs quoting
    if (field.includes(delimiter) || field.includes('"') || field.includes('\n') || field.includes('\r')) {
      // Escape quotes by doubling them
      const escaped = field.replace(/"/g, '""');
      return `"${escaped}"`;
    }
    return field;
  }
}
