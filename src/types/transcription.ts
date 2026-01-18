/**
 * Represents an individual word in a transcription with timing information
 */
export interface Word {
  /** The transcribed word text */
  text: string;
  /** Start time in milliseconds */
  start: number;
  /** End time in milliseconds */
  end: number;
  /** Confidence score (0-1) */
  confidence?: number;
}

/**
 * Represents a transcription result from the provider
 */
export interface TranscriptionResult {
  /** The transcribed text */
  text: string;
  /** Whether this is a final or interim result */
  isFinal: boolean;
  /** Confidence score (0-1) */
  confidence?: number;
  /** When the transcription occurred (Unix timestamp) */
  timestamp: number;
  /** Array of individual words with timing information */
  words?: Word[];
  /** Speaker identification if supported by provider */
  speaker?: string;
  /** Detected or specified language code */
  language?: string;
}

/**
 * Represents a segment of transcription with timing information
 */
export interface TranscriptionSegment {
  /** Unique identifier for the segment */
  id: string;
  /** The transcribed text for this segment */
  text: string;
  /** Start time in milliseconds */
  start: number;
  /** End time in milliseconds */
  end: number;
  /** Whether this segment is finalized */
  isFinal: boolean;
  /** Confidence score (0-1) */
  confidence?: number;
}
