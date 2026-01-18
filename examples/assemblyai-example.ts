/**
 * AssemblyAI Transcription Example
 *
 * This example demonstrates how to use the AssemblyAI provider for
 * real-time speech-to-text transcription with session management.
 *
 * Prerequisites:
 * - Set ASSEMBLYAI_API_KEY environment variable
 * - npm install (from project root)
 *
 * Run:
 * npx ts-node examples/assemblyai-example.ts
 */

import {
  createSession,
  TranscriptionProvider,
  TranscriptionConfig,
  SessionConfig,
  TranscriptionResult,
  TranscriptionError,
  BaseTranscriber
} from '../src';

async function main() {
  // Check for API key
  const apiKey = process.env.ASSEMBLYAI_API_KEY;
  if (!apiKey) {
    console.error('Error: ASSEMBLYAI_API_KEY environment variable is required');
    console.log('Set it with: export ASSEMBLYAI_API_KEY=your-api-key');
    process.exit(1);
  }

  console.log('Starting AssemblyAI transcription with session management...');
  console.log('Speak into your microphone. Recording will stop after 60 seconds.\n');

  // Configure the transcriber
  const config: TranscriptionConfig = {
    provider: TranscriptionProvider.AssemblyAI,
    apiKey: apiKey,
    language: 'en-US',
    interimResults: true,
    providerOptions: {
      punctuate: true,
      format_text: true,
    }
  };

  // Configure the session
  const sessionConfig: SessionConfig = {
    recordAudio: true,
    enableVAD: true,
    vadThreshold: 0.5
  };

  // Create session with provider
  const session = createSession(config, sessionConfig);
  const provider = session.provider as BaseTranscriber;

  // Track transcript count
  let finalCount = 0;
  let interimText = '';

  // Handle transcript events
  provider.on('transcript', (result: TranscriptionResult) => {
    if (result.isFinal) {
      // Clear interim line and print final
      if (interimText) {
        process.stdout.write('\r' + ' '.repeat(interimText.length + 20) + '\r');
        interimText = '';
      }
      finalCount++;
      console.log(`[${finalCount}] ${result.text}`);

      if (result.confidence) {
        console.log(`    Confidence: ${(result.confidence * 100).toFixed(1)}%`);
      }
    } else {
      // Update interim display
      interimText = result.text;
      process.stdout.write(`\r[...] ${result.text.substring(0, 60)}${result.text.length > 60 ? '...' : ''}`);
    }
  });

  // Handle errors
  provider.on('error', (error: TranscriptionError) => {
    console.error('\nError:', error.message);
  });

  // Handle speech/silence detection
  provider.on('speech', () => {
    // Speech detected
  });

  provider.on('silence', () => {
    // Silence detected
  });

  // Start the session
  try {
    await session.start();
    console.log('--- Recording started ---\n');
  } catch (error) {
    console.error('Failed to start session:', error);
    process.exit(1);
  }

  // Stop after 60 seconds and export results
  const timeout = setTimeout(async () => {
    console.log('\n\n--- Recording complete ---\n');

    await session.stop();

    // Export session data
    console.log('=== Session Export (JSON) ===');
    const exported = session.export('json');
    const exportData = typeof exported.data === 'string' ? exported.data : '';
    console.log(exportData.substring(0, 500) + '...\n');

    // Get full transcript
    console.log('=== Full Transcript ===');
    const fullText = session.getFullText();
    console.log(fullText || '(No transcription captured)');
    console.log();

    // Get session statistics
    console.log('=== Session Statistics ===');
    const stats = session.getStatistics();
    console.log(`Duration: ${stats.durationMs.toFixed(0)}ms`);
    console.log(`Transcript count: ${stats.transcriptCount}`);
    console.log(`Word count: ${stats.wordCount}`);
    console.log(`Confidence: ${stats.averageConfidence > 0 ? (stats.averageConfidence * 100).toFixed(1) + '%' : 'N/A'}`);

    process.exit(0);
  }, 60000);

  // Handle Ctrl+C
  process.on('SIGINT', async () => {
    clearTimeout(timeout);
    console.log('\n\nStopping early...');
    await session.stop();

    const fullText = session.getFullText();
    console.log('\nCaptured transcript:', fullText || '(None)');

    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
