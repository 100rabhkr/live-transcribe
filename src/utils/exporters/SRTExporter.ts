import type { TranscriptionResult } from '../../types';

/**
 * Session data for SRT export
 */
interface SessionData {
  transcripts: TranscriptionResult[];
}

/**
 * Exports transcription sessions to SRT (SubRip) subtitle format
 */
export class SRTExporter {
  /**
   * Export session transcripts to SRT format
   * @param session - Session data to export
   * @returns SRT formatted string
   */
  static export(session: SessionData): string {
    const finalTranscripts = session.transcripts.filter(t => t.isFinal);
    const lines: string[] = [];
    let sequenceNumber = 1;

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
        // Estimate duration based on word count (average ~150 words per minute)
        const wordCount = transcript.text.split(/\s+/).length;
        const durationMs = (wordCount / 150) * 60 * 1000;
        endTime = startTime + Math.max(durationMs, 1000);
      }

      lines.push(String(sequenceNumber));
      lines.push(`${this.formatTime(startTime)} --> ${this.formatTime(endTime)}`);
      lines.push(transcript.text);
      lines.push('');

      sequenceNumber++;
      currentTime = endTime + 100; // Small gap between subtitles
    }

    return lines.join('\n');
  }

  /**
   * Format milliseconds to SRT timestamp format (HH:MM:SS,mmm)
   * @param ms - Time in milliseconds
   * @returns Formatted timestamp
   */
  private static formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor(ms % 1000);

    return `${this.pad(hours, 2)}:${this.pad(minutes, 2)}:${this.pad(seconds, 2)},${this.pad(milliseconds, 3)}`;
  }

  /**
   * Pad number with leading zeros
   * @param num - Number to pad
   * @param length - Target length
   * @returns Padded string
   */
  private static pad(num: number, length: number): string {
    return String(num).padStart(length, '0');
  }
}
