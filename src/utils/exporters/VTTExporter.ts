import type { TranscriptionResult } from '../../types';

/**
 * Session data for VTT export
 */
interface SessionData {
  transcripts: TranscriptionResult[];
}

/**
 * Exports transcription sessions to WebVTT subtitle format
 */
export class VTTExporter {
  /**
   * Export session transcripts to WebVTT format
   * @param session - Session data to export
   * @returns WebVTT formatted string
   */
  static export(session: SessionData): string {
    const finalTranscripts = session.transcripts.filter(t => t.isFinal);
    const lines: string[] = ['WEBVTT', ''];

    // Calculate timing based on words or estimate
    let currentTime = 0;

    for (const transcript of finalTranscripts) {
      if (!transcript.text.trim()) continue;

      let startTime = currentTime;
      let endTime: number;

      // Use word timing if available
      if (transcript.words && transcript.words.length > 0) {
        startTime = transcript.words[0].start;
        endTime = transcript.words[transcript.words.length - 1].end;
      } else {
        // Estimate duration based on word count
        const wordCount = transcript.text.split(/\s+/).length;
        const durationMs = (wordCount / 150) * 60 * 1000;
        endTime = startTime + Math.max(durationMs, 1000);
      }

      lines.push(`${this.formatTime(startTime)} --> ${this.formatTime(endTime)}`);

      // Add speaker if available
      if (transcript.speaker) {
        lines.push(`<v ${transcript.speaker}>${transcript.text}`);
      } else {
        lines.push(transcript.text);
      }

      lines.push('');
      currentTime = endTime + 100;
    }

    return lines.join('\n');
  }

  /**
   * Export with cue identifiers
   * @param session - Session data to export
   * @param cuePrefix - Prefix for cue identifiers
   * @returns WebVTT formatted string with cue IDs
   */
  static exportWithCues(session: SessionData, cuePrefix: string = 'cue'): string {
    const finalTranscripts = session.transcripts.filter(t => t.isFinal);
    const lines: string[] = ['WEBVTT', ''];
    let cueNumber = 1;
    let currentTime = 0;

    for (const transcript of finalTranscripts) {
      if (!transcript.text.trim()) continue;

      let startTime = currentTime;
      let endTime: number;

      if (transcript.words && transcript.words.length > 0) {
        startTime = transcript.words[0].start;
        endTime = transcript.words[transcript.words.length - 1].end;
      } else {
        const wordCount = transcript.text.split(/\s+/).length;
        const durationMs = (wordCount / 150) * 60 * 1000;
        endTime = startTime + Math.max(durationMs, 1000);
      }

      lines.push(`${cuePrefix}-${cueNumber}`);
      lines.push(`${this.formatTime(startTime)} --> ${this.formatTime(endTime)}`);
      lines.push(transcript.text);
      lines.push('');

      cueNumber++;
      currentTime = endTime + 100;
    }

    return lines.join('\n');
  }

  /**
   * Format milliseconds to WebVTT timestamp format (HH:MM:SS.mmm)
   * @param ms - Time in milliseconds
   * @returns Formatted timestamp
   */
  private static formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor(ms % 1000);

    return `${this.pad(hours, 2)}:${this.pad(minutes, 2)}:${this.pad(seconds, 2)}.${this.pad(milliseconds, 3)}`;
  }

  /**
   * Pad number with leading zeros
   */
  private static pad(num: number, length: number): string {
    return String(num).padStart(length, '0');
  }
}
