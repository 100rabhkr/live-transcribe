import { TranscriptionSession } from './TranscriptionSession';
import type {
  ITranscriptionProvider,
  SessionConfig,
  SessionStats,
  SessionState,
  ExportFormat,
  ExportResult,
  SessionImport,
} from '../types';
import { SessionState as SessionStateEnum } from '../types';
import { JSONExporter, TextExporter, SRTExporter, VTTExporter, CSVExporter } from '../utils/exporters';

/**
 * Session manager options
 */
export interface SessionManagerOptions {
  /** Default session configuration */
  defaultConfig?: SessionConfig;
  /** Maximum number of concurrent sessions */
  maxSessions?: number;
}

/**
 * Manages multiple transcription sessions
 */
export class SessionManager {
  /** Active sessions map */
  private sessions: Map<string, TranscriptionSession> = new Map();

  /** Currently active session ID */
  private activeSessionId: string | null = null;

  /** Default session configuration */
  private defaultConfig: SessionConfig;

  /** Maximum number of sessions */
  private maxSessions: number;

  /**
   * Create a new SessionManager
   * @param options - Manager configuration
   */
  constructor(options: SessionManagerOptions = {}) {
    this.defaultConfig = options.defaultConfig || {};
    this.maxSessions = options.maxSessions || 10;
  }

  /**
   * Create a new transcription session
   * @param provider - Transcription provider instance
   * @param config - Session configuration (merged with defaults)
   * @returns New TranscriptionSession instance
   */
  createSession(provider: ITranscriptionProvider, config?: SessionConfig): TranscriptionSession {
    if (this.sessions.size >= this.maxSessions) {
      throw new Error(`Maximum number of sessions (${this.maxSessions}) reached`);
    }

    const mergedConfig = { ...this.defaultConfig, ...config };
    const session = new TranscriptionSession(provider, mergedConfig);

    this.sessions.set(session.id, session);

    // Set as active if no active session
    if (!this.activeSessionId) {
      this.activeSessionId = session.id;
    }

    return session;
  }

  /**
   * Get session by ID
   * @param sessionId - Session ID
   * @returns TranscriptionSession or null
   */
  getSession(sessionId: string): TranscriptionSession | null {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * Get the currently active session
   * @returns Active TranscriptionSession or null
   */
  getActiveSession(): TranscriptionSession | null {
    if (!this.activeSessionId) {
      return null;
    }
    return this.sessions.get(this.activeSessionId) || null;
  }

  /**
   * Set the active session
   * @param sessionId - Session ID to make active
   */
  setActiveSession(sessionId: string): void {
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }
    this.activeSessionId = sessionId;
  }

  /**
   * Get all sessions
   * @returns Array of all sessions
   */
  getAllSessions(): TranscriptionSession[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Delete a session
   * @param sessionId - Session ID to delete
   */
  async deleteSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }

    // Stop session if active
    if (session.getState() === SessionStateEnum.ACTIVE ||
        session.getState() === SessionStateEnum.PAUSED) {
      await session.stop();
    }

    this.sessions.delete(sessionId);

    // Clear active session if it was deleted
    if (this.activeSessionId === sessionId) {
      this.activeSessionId = null;
      // Set next available session as active
      const remaining = this.sessions.keys().next();
      if (!remaining.done) {
        this.activeSessionId = remaining.value;
      }
    }
  }

  /**
   * Clear all sessions
   */
  async clearAllSessions(): Promise<void> {
    const stopPromises: Promise<void>[] = [];

    for (const session of this.sessions.values()) {
      const state = session.getState();
      if (state === SessionStateEnum.ACTIVE || state === SessionStateEnum.PAUSED) {
        stopPromises.push(session.stop());
      }
    }

    await Promise.all(stopPromises);

    this.sessions.clear();
    this.activeSessionId = null;
  }

  /**
   * Get statistics for all sessions
   * @returns Session statistics
   */
  getSessionStats(): SessionStats {
    let totalTranscripts = 0;
    let totalDuration = 0;
    let totalConfidence = 0;
    let confidenceCount = 0;
    let activeSessions = 0;

    for (const session of this.sessions.values()) {
      const state = session.getState();
      if (state === SessionStateEnum.ACTIVE) {
        activeSessions++;
      }

      const stats = session.getStatistics();
      totalTranscripts += stats.transcriptCount;
      totalDuration += stats.durationMs;

      if (stats.averageConfidence > 0) {
        totalConfidence += stats.averageConfidence;
        confidenceCount++;
      }
    }

    return {
      totalSessions: this.sessions.size,
      activeSessions,
      totalTranscripts,
      totalDuration,
      averageConfidence: confidenceCount > 0 ? totalConfidence / confidenceCount : 0,
    };
  }

  /**
   * Export a session to specified format
   * @param sessionId - Session ID
   * @param format - Export format
   * @returns Export result
   */
  exportSession(sessionId: string, format: ExportFormat): ExportResult {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const exportData = session.exportRaw();
    const sessionData = {
      metadata: exportData.metadata,
      transcripts: exportData.transcripts,
    };

    let data: string;
    let mimeType: string;
    let extension: string;

    switch (format) {
      case 'json':
        data = JSONExporter.exportPretty(sessionData);
        mimeType = 'application/json';
        extension = 'json';
        break;

      case 'text':
        data = TextExporter.export(sessionData);
        mimeType = 'text/plain';
        extension = 'txt';
        break;

      case 'srt':
        data = SRTExporter.export(sessionData);
        mimeType = 'application/x-subrip';
        extension = 'srt';
        break;

      case 'vtt':
        data = VTTExporter.export(sessionData);
        mimeType = 'text/vtt';
        extension = 'vtt';
        break;

      case 'csv':
        data = CSVExporter.export(sessionData);
        mimeType = 'text/csv';
        extension = 'csv';
        break;

      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    return {
      format,
      data,
      filename: `transcript-${sessionId}.${extension}`,
      mimeType,
    };
  }

  /**
   * Import a session from data
   * @param data - Session import data
   * @param provider - Provider instance for the session
   * @returns Imported session
   */
  importSession(data: SessionImport, provider: ITranscriptionProvider): TranscriptionSession {
    if (this.sessions.size >= this.maxSessions) {
      throw new Error(`Maximum number of sessions (${this.maxSessions}) reached`);
    }

    const session = new TranscriptionSession(provider, data.config || {});

    // Restore transcripts
    for (const transcript of data.transcripts) {
      session.addTranscript(transcript);
    }

    this.sessions.set(session.id, session);

    return session;
  }

  /**
   * Check if a session exists
   * @param sessionId - Session ID
   * @returns True if session exists
   */
  hasSession(sessionId: string): boolean {
    return this.sessions.has(sessionId);
  }

  /**
   * Get session count
   * @returns Number of sessions
   */
  getSessionCount(): number {
    return this.sessions.size;
  }

  /**
   * Get sessions by state
   * @param state - Session state to filter by
   * @returns Array of sessions with matching state
   */
  getSessionsByState(state: SessionState): TranscriptionSession[] {
    return this.getAllSessions().filter(session => session.getState() === state);
  }
}
