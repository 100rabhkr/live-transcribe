/**
 * React Transcription Component
 *
 * A React component for live speech-to-text transcription.
 *
 * Usage:
 * 1. Install the library: npm install @anthropic/live-transcribe
 * 2. Import and use the component in your React app
 *
 * Prerequisites:
 * - React 18+
 * - TypeScript (optional but recommended)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  quickStart,
  TranscriptionSession,
  TranscriptionResult,
  TranscriptionError
} from '@anthropic/live-transcribe';

interface TranscriptEntry {
  id: string;
  text: string;
  timestamp: number;
  confidence?: number;
}

export interface TranscriptionComponentProps {
  /** Language code for transcription (default: 'en-US') */
  language?: string;
  /** Callback when transcription updates */
  onTranscriptChange?: (transcripts: TranscriptEntry[]) => void;
  /** Callback when an error occurs */
  onError?: (error: TranscriptionError) => void;
  /** Custom styles for the component */
  className?: string;
}

export const TranscriptionComponent: React.FC<TranscriptionComponentProps> = ({
  language = 'en-US',
  onTranscriptChange,
  onError,
  className = ''
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [interim, setInterim] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<TranscriptionSession | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new transcripts arrive
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [transcripts, interim]);

  // Notify parent of transcript changes
  useEffect(() => {
    onTranscriptChange?.(transcripts);
  }, [transcripts, onTranscriptChange]);

  const startRecording = useCallback(async () => {
    setError(null);
    setIsInitializing(true);

    try {
      const session = await quickStart({
        language,
        onTranscript: (result: TranscriptionResult) => {
          if (result.isFinal) {
            const entry: TranscriptEntry = {
              id: `transcript-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              text: result.text,
              timestamp: Date.now(),
              confidence: result.confidence
            };
            setTranscripts(prev => [...prev, entry]);
            setInterim('');
          } else {
            setInterim(result.text);
          }
        },
        onError: (err: TranscriptionError) => {
          console.error('Transcription error:', err);
          setError(err.message);
          onError?.(err);
        },
        onStart: () => {
          setIsInitializing(false);
          setIsRecording(true);
        },
        onStop: () => {
          setIsRecording(false);
        }
      });

      sessionRef.current = session;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start recording';
      setError(message);
      setIsInitializing(false);
    }
  }, [language, onError]);

  const stopRecording = useCallback(async () => {
    if (sessionRef.current) {
      await sessionRef.current.stop();
      sessionRef.current = null;
    }
  }, []);

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
    setInterim('');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (sessionRef.current) {
        sessionRef.current.stop();
      }
    };
  }, []);

  return (
    <div className={`transcription-component ${className}`} style={styles.container}>
      {/* Controls */}
      <div style={styles.controls}>
        {!isRecording ? (
          <button
            onClick={startRecording}
            disabled={isInitializing}
            style={styles.startButton}
          >
            {isInitializing ? 'Starting...' : 'Start Recording'}
          </button>
        ) : (
          <button
            onClick={stopRecording}
            style={styles.stopButton}
          >
            Stop Recording
          </button>
        )}

        <button
          onClick={clearTranscripts}
          disabled={transcripts.length === 0}
          style={styles.clearButton}
        >
          Clear
        </button>
      </div>

      {/* Status */}
      {isRecording && (
        <div style={styles.status}>
          <span style={styles.recordingIndicator}>●</span>
          Recording...
        </div>
      )}

      {/* Error display */}
      {error && (
        <div style={styles.error}>
          {error}
        </div>
      )}

      {/* Transcript output */}
      <div ref={outputRef} style={styles.output}>
        <h3 style={styles.heading}>Transcription:</h3>

        {transcripts.length === 0 && !interim && (
          <p style={styles.placeholder}>
            {isRecording ? 'Listening...' : 'Click "Start Recording" to begin'}
          </p>
        )}

        {transcripts.map((entry) => (
          <p key={entry.id} style={styles.transcript}>
            {entry.text}
            {entry.confidence && (
              <span style={styles.confidence}>
                {(entry.confidence * 100).toFixed(0)}%
              </span>
            )}
          </p>
        ))}

        {interim && (
          <p style={styles.interim}>{interim}</p>
        )}
      </div>
    </div>
  );
};

// Inline styles (can be replaced with CSS modules or styled-components)
const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    maxWidth: '600px',
    margin: '0 auto',
    padding: '20px',
  },
  controls: {
    display: 'flex',
    gap: '10px',
    marginBottom: '15px',
  },
  startButton: {
    padding: '10px 20px',
    fontSize: '16px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
  },
  stopButton: {
    padding: '10px 20px',
    fontSize: '16px',
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
  },
  clearButton: {
    padding: '10px 20px',
    fontSize: '16px',
    backgroundColor: '#9e9e9e',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px',
    backgroundColor: '#e8f5e9',
    borderRadius: '5px',
    marginBottom: '15px',
  },
  recordingIndicator: {
    color: '#f44336',
    fontSize: '12px',
    animation: 'pulse 1s infinite',
  },
  error: {
    padding: '10px',
    backgroundColor: '#ffebee',
    color: '#c62828',
    borderRadius: '5px',
    marginBottom: '15px',
  },
  output: {
    border: '1px solid #ddd',
    borderRadius: '8px',
    padding: '15px',
    minHeight: '200px',
    maxHeight: '400px',
    overflowY: 'auto',
  },
  heading: {
    margin: '0 0 15px 0',
    fontSize: '18px',
    color: '#333',
  },
  placeholder: {
    color: '#999',
    fontStyle: 'italic',
  },
  transcript: {
    margin: '8px 0',
    padding: '8px',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px',
    lineHeight: '1.5',
  },
  confidence: {
    marginLeft: '10px',
    fontSize: '12px',
    color: '#666',
  },
  interim: {
    margin: '8px 0',
    padding: '8px',
    color: '#666',
    fontStyle: 'italic',
    borderLeft: '3px solid #ddd',
  },
};

export default TranscriptionComponent;
