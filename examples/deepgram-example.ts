/**
 * Deepgram Transcription Example
 *
 * This example demonstrates how to use the Deepgram provider for
 * real-time speech-to-text transcription with advanced features.
 *
 * Prerequisites:
 * - Set DEEPGRAM_API_KEY environment variable
 * - npm install (from project root)
 *
 * Run:
 * npx ts-node examples/deepgram-example.ts
 */

import {
  createTranscriber,
  TranscriptionProvider,
  TranscriptionConfig,
  TranscriptionResult,
  TranscriptionError,
  BaseTranscriber
} from '../src';

async function main() {
  // Check for API key
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    console.error('Error: DEEPGRAM_API_KEY environment variable is required');
    console.log('Set it with: export DEEPGRAM_API_KEY=your-api-key');
    process.exit(1);
  }

  console.log('Starting Deepgram transcription...');
  console.log('Speak into your microphone. Press Ctrl+C to stop.\n');

  // Configure the transcriber
  const config: TranscriptionConfig = {
    provider: TranscriptionProvider.Deepgram,
    apiKey: apiKey,
    language: 'en-US',
    interimResults: true,
    providerOptions: {
      model: 'nova-2',      // Use Deepgram's Nova-2 model
      punctuate: true,       // Enable automatic punctuation
      diarize: false,        // Disable speaker diarization
      smart_format: true,    // Enable smart formatting
      filler_words: false,   // Remove filler words (um, uh)
    }
  };

  // Create the transcriber
  const transcriber = createTranscriber(config) as BaseTranscriber;

  // Handle transcript events
  transcriber.on('transcript', (result: TranscriptionResult) => {
    const prefix = result.isFinal ? '[FINAL]  ' : '[INTERIM]';
    console.log(`${prefix} ${result.text}`);

    if (result.isFinal && result.confidence) {
      console.log(`         Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    }

    // Show word-level details for final results
    if (result.isFinal && result.words && result.words.length > 0) {
      console.log(`         Words: ${result.words.length}`);
    }
  });

  // Handle errors
  transcriber.on('error', (error: TranscriptionError) => {
    console.error('\nError:', error.message);
    console.error('Code:', error.code);
    if (error.provider) {
      console.error('Provider:', error.provider);
    }
  });

  // Handle start event
  transcriber.on('start', () => {
    console.log('--- Transcription started ---\n');
  });

  // Handle stop event
  transcriber.on('stop', () => {
    console.log('\n--- Transcription stopped ---');
  });

  // Handle speech detection
  transcriber.on('speech', () => {
    process.stdout.write('*');
  });

  // Initialize and start
  try {
    await (transcriber as any).initialize?.();
    await transcriber.start();
  } catch (error) {
    console.error('Failed to start transcriber:', error);
    process.exit(1);
  }

  // Run for 30 seconds or until Ctrl+C
  const timeout = setTimeout(async () => {
    await transcriber.stop();
    console.log('\nTranscription completed (30 second limit)');
    process.exit(0);
  }, 30000);

  // Handle Ctrl+C
  process.on('SIGINT', async () => {
    clearTimeout(timeout);
    console.log('\n\nStopping transcription...');
    await transcriber.stop();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
