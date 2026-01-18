import type { TranscriptionResult, SessionMetadata, SessionExportData } from '../../types';

/**
 * Session data for JSON export
 */
interface SessionData {
  metadata: SessionMetadata;
  transcripts: TranscriptionResult[];
}

/**
 * Exports transcription sessions to JSON format
 */
export class JSONExporter {
  /**
   * Export session to minified JSON string
   * @param session - Session data to export
   * @returns JSON string
   */
  static export(session: SessionData): string {
    const exportData: SessionExportData = {
      version: '1.0.0',
      session: {
        metadata: session.metadata,
        transcripts: session.transcripts,
        config: {},
      },
      exportedAt: Date.now(),
    };
    return JSON.stringify(exportData);
  }

  /**
   * Export session to formatted/pretty JSON string
   * @param session - Session data to export
   * @param indent - Indentation spaces (default: 2)
   * @returns Formatted JSON string
   */
  static exportPretty(session: SessionData, indent: number = 2): string {
    const exportData: SessionExportData = {
      version: '1.0.0',
      session: {
        metadata: session.metadata,
        transcripts: session.transcripts,
        config: {},
      },
      exportedAt: Date.now(),
    };
    return JSON.stringify(exportData, null, indent);
  }

  /**
   * Parse JSON and validate structure
   * @param json - JSON string to parse
   * @returns Parsed session export data
   */
  static parse(json: string): SessionExportData {
    const data = JSON.parse(json) as SessionExportData;

    if (!data.version || !data.session) {
      throw new Error('Invalid session export format');
    }

    return data;
  }
}
