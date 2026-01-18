/**
 * Session Management Example
 *
 * This example demonstrates advanced session management features including
 * managing multiple sessions, getting statistics, and cleanup.
 *
 * Prerequisites:
 * - npm install (from project root)
 * - Optionally set DEEPGRAM_API_KEY for multi-provider demo
 *
 * Run:
 * npx ts-node examples/session-management.ts
 */

import {
  SessionManager,
  createTranscriber,
  TranscriptionProvider,
  TranscriptionSession,
  TranscriptionResult,
  BaseTranscriber
} from '../src';

async function main() {
  console.log('Session Management Demo');
  console.log('========================\n');

  // Create a session manager with max 5 concurrent sessions
  const manager = new SessionManager({
    maxSessions: 5
  });

  console.log('Created SessionManager with max 5 sessions\n');

  // Create first session with Web Speech API
  console.log('Creating Session 1 (Web Speech API)...');
  const provider1 = createTranscriber({
    provider: TranscriptionProvider.WebSpeechAPI,
    language: 'en-US',
    interimResults: true
  });

  const session1 = manager.createSession(provider1, {
    recordAudio: false
  });

  // Set up handlers for session 1
  (provider1 as BaseTranscriber).on('transcript', (result: TranscriptionResult) => {
    if (result.isFinal) {
      console.log(`[Session 1] ${result.text}`);
    }
  });

  console.log(`Session 1 created with ID: ${session1.id}`);

  // Create second session (if Deepgram key available)
  let session2: TranscriptionSession | null = null;
  const deepgramKey = process.env.DEEPGRAM_API_KEY;

  if (deepgramKey) {
    console.log('Creating Session 2 (Deepgram - Spanish)...');
    const provider2 = createTranscriber({
      provider: TranscriptionProvider.Deepgram,
      apiKey: deepgramKey,
      language: 'es-ES',
      interimResults: true
    });

    session2 = manager.createSession(provider2, {
      recordAudio: true
    });

    (provider2 as BaseTranscriber).on('transcript', (result: TranscriptionResult) => {
      if (result.isFinal) {
        console.log(`[Session 2] ${result.text}`);
      }
    });

    console.log(`Session 2 created with ID: ${session2.id}`);
  } else {
    console.log('(Skipping Session 2 - no DEEPGRAM_API_KEY set)');
  }

  console.log('\n--- Starting sessions ---\n');

  // Start sessions
  try {
    await session1.start();
    console.log('Session 1 started');

    if (session2) {
      await session2.start();
      console.log('Session 2 started');
    }
  } catch (error) {
    console.error('Failed to start session:', error);
  }

  console.log('\nSpeak into your microphone...\n');

  // Get session statistics after 10 seconds
  setTimeout(() => {
    console.log('\n--- Session Statistics (10 seconds) ---\n');

    const stats = manager.getSessionStats();
    console.log('Manager Stats:');
    console.log(`  Total sessions: ${stats.totalSessions}`);
    console.log(`  Active: ${stats.activeSessions}`);
    console.log(`  Total transcripts: ${stats.totalTranscripts}`);
    console.log(`  Total duration: ${stats.totalDuration}ms`);
    console.log();

    const allSessions = manager.getAllSessions();
    allSessions.forEach((session, index) => {
      const sessionStats = session.getStatistics();
      console.log(`Session ${index + 1} (${session.id}):`);
      console.log(`  State: ${session.getState()}`);
      console.log(`  Duration: ${sessionStats.durationMs.toFixed(0)}ms`);
      console.log(`  Transcripts: ${sessionStats.transcriptCount}`);
      console.log(`  Words: ${sessionStats.wordCount}`);
      console.log();
    });
  }, 10000);

  // Pause and resume demonstration
  setTimeout(() => {
    console.log('\n--- Pausing Session 1 for 5 seconds ---\n');
    session1.pause();
  }, 15000);

  setTimeout(() => {
    console.log('--- Resuming Session 1 ---\n');
    session1.resume();
  }, 20000);

  // Cleanup after 30 seconds
  setTimeout(async () => {
    console.log('\n--- Cleanup ---\n');

    // Get final statistics
    const allSessions = manager.getAllSessions();
    console.log('Final Session Statistics:');

    for (const session of allSessions) {
      const stats = session.getStatistics();
      console.log(`\nSession ${session.id}:`);
      console.log(`  Total duration: ${stats.durationMs.toFixed(0)}ms`);
      console.log(`  Total transcripts: ${stats.transcriptCount}`);
      console.log(`  Total words: ${stats.wordCount}`);

      // Export transcript
      const exported = session.export('text');
      const exportData = typeof exported.data === 'string' ? exported.data : '';
      console.log(`  Full transcript: ${exportData || '(empty)'}`);
    }

    // Clear all sessions
    console.log('\nClearing all sessions...');
    await manager.clearAllSessions();
    console.log('All sessions cleared.');

    process.exit(0);
  }, 30000);

  // Handle Ctrl+C
  process.on('SIGINT', async () => {
    console.log('\n\nInterrupted. Cleaning up...');
    await manager.clearAllSessions();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
