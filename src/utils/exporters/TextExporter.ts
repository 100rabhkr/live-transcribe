import type { TranscriptionResult, TextExportOptions } from '../../types';

/**
 * Session data for text export
 */
interface SessionData {
  transcripts: TranscriptionResult[];
}

/**
 * Exports transcription sessions to plain text format
 */
export class TextExporter {
  /**
   * Export session transcripts to plain text
   * @param session - Session data to export
   * @param options - Export options
   * @returns Plain text string
   */
  static export(session: SessionData, options: TextExportOptions = {}): string {
    const {
      includeTimestamps = false,
      includeSpeakers = false,
      includeConfidence = false,
      paragraphBreaks = false,
    } = options;

    const lines: string[] = [];
    const finalTranscripts = session.transcripts.filter(t => t.isFinal);

    for (const transcript of finalTranscripts) {
      let line = '';

      if (includeTimestamps && transcript.timestamp) {
        const time = new Date(transcript.timestamp).toISOString().substr(11, 8);
        line += `[${time}] `;
      }

      if (includeSpeakers && transcript.speaker) {
        line += `${transcript.speaker}: `;
      }

      line += transcript.text;

      if (includeConfidence && transcript.confidence !== undefined) {
        line += ` (${Math.round(transcript.confidence * 100)}%)`;
      }

      lines.push(line);
    }

    const separator = paragraphBreaks ? '\n\n' : ' ';
    return lines.join(separator).trim();
  }

  /**
   * Export as continuous text without any formatting
   * @param session - Session data to export
   * @returns Plain text string
   */
  static exportPlain(session: SessionData): string {
    return session.transcripts
      .filter(t => t.isFinal)
      .map(t => t.text)
      .join(' ')
      .trim();
  }
}
