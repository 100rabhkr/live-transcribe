/**
 * Custom Provider Example
 *
 * This example demonstrates how to create a custom transcription provider
 * by extending the BaseTranscriber class.
 *
 * Use this as a template when you need to:
 * - Integrate with a transcription service not included in the library
 * - Create a mock provider for testing
 * - Implement specialized transcription logic
 *
 * Run:
 * npx ts-node examples/custom-provider.ts
 */

import {
  BaseTranscriber,
  TranscriptionConfig,
  SessionState,
  TranscriptionResult,
  TranscriptionProvider
} from '../src';

/**
 * Custom transcription provider that simulates speech-to-text
 * This is a demo provider that echoes back predefined phrases
 */
class MockTranscriptionProvider extends BaseTranscriber {
  private intervalId: NodeJS.Timeout | null = null;
  private phrases: string[];
  private phraseIndex: number = 0;

  constructor(config: TranscriptionConfig, phrases?: string[]) {
    super(config);
    this.phrases = phrases || [
      'Hello, this is a test of the custom provider.',
      'It simulates speech recognition by returning predefined phrases.',
      'You can use this pattern to integrate any transcription service.',
      'The BaseTranscriber class provides all the event handling.',
      'Just implement the abstract methods and you are ready to go.'
    ];
  }

  /**
   * Check if the provider is supported in the current environment
   */
  isSupported(): boolean {
    // A real provider would check for required APIs/dependencies
    return true;
  }

  /**
   * Initialize the provider
   */
  async initialize(): Promise<void> {
    console.log('[MockProvider] Initializing...');

    // Simulate initialization delay
    await new Promise(resolve => setTimeout(resolve, 500));

    this.setState(SessionState.IDLE);
    console.log('[MockProvider] Initialized and ready');
  }

  /**
   * Start transcription
   */
  async start(): Promise<void> {
    if (this.state === SessionState.ACTIVE) {
      console.log('[MockProvider] Already active');
      return;
    }

    console.log('[MockProvider] Starting transcription...');
    this.setState(SessionState.ACTIVE);
    this.emit('start');

    // Simulate receiving transcripts every 2 seconds
    this.intervalId = setInterval(() => {
      if (this.state !== SessionState.ACTIVE) return;

      // Get next phrase
      const phrase = this.phrases[this.phraseIndex];
      this.phraseIndex = (this.phraseIndex + 1) % this.phrases.length;

      // Emit interim result first
      const interimResult: TranscriptionResult = {
        text: phrase.substring(0, Math.floor(phrase.length / 2)),
        isFinal: false,
        timestamp: Date.now()
      };
      this.emit('transcript', interimResult);

      // Then emit final result after a short delay
      setTimeout(() => {
        if (this.state !== SessionState.ACTIVE) return;

        const finalResult: TranscriptionResult = {
          text: phrase,
          isFinal: true,
          timestamp: Date.now(),
          confidence: 0.85 + Math.random() * 0.15, // Random confidence 85-100%
          words: phrase.split(' ').map((word, i) => ({
            text: word,
            start: i * 200,
            end: (i + 1) * 200,
            confidence: 0.9 + Math.random() * 0.1
          }))
        };
        this.emit('transcript', finalResult);
      }, 500);
    }, 2500);
  }

  /**
   * Stop transcription
   */
  async stop(): Promise<void> {
    console.log('[MockProvider] Stopping transcription...');

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.setState(SessionState.STOPPED);
    this.emit('stop');
  }

  /**
   * Pause transcription
   */
  pause(): void {
    console.log('[MockProvider] Pausing...');
    this.setState(SessionState.PAUSED);
    this.emit('pause');
  }

  /**
   * Resume transcription
   */
  resume(): void {
    console.log('[MockProvider] Resuming...');
    this.setState(SessionState.ACTIVE);
    this.emit('resume');
  }

  /**
   * Send audio data for transcription
   * In a real provider, this would send audio to the transcription service
   */
  sendAudio(audioData: ArrayBuffer): void {
    // Mock provider doesn't use audio input
    console.log(`[MockProvider] Received ${audioData.byteLength} bytes of audio`);
  }

  /**
   * Clean up resources
   */
  async cleanup(): Promise<void> {
    console.log('[MockProvider] Cleaning up...');

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.removeAllListeners();
  }
}

// --- Usage Example ---

async function main() {
  console.log('Custom Provider Example');
  console.log('=======================\n');

  // Create custom provider with optional custom phrases
  const customPhrases = [
    'Welcome to the custom transcription provider demo.',
    'This provider generates simulated transcriptions.',
    'You can extend BaseTranscriber to create your own providers.',
    'The event system handles all the communication.',
  ];

  const provider = new MockTranscriptionProvider(
    {
      provider: TranscriptionProvider.Custom,
      language: 'en-US',
      interimResults: true
    },
    customPhrases
  );

  // Set up event handlers
  provider.on('transcript', (result: TranscriptionResult) => {
    const prefix = result.isFinal ? '[FINAL]  ' : '[INTERIM]';
    console.log(`${prefix} ${result.text}`);

    if (result.isFinal && result.confidence) {
      console.log(`         Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    }
  });

  provider.on('start', () => {
    console.log('\n--- Transcription started ---\n');
  });

  provider.on('stop', () => {
    console.log('\n--- Transcription stopped ---');
  });

  provider.on('error', (error) => {
    console.error('Error:', error);
  });

  // Initialize and start
  await provider.initialize();
  await provider.start();

  // Demonstrate pause/resume after 8 seconds
  setTimeout(() => {
    console.log('\n--- Demonstrating pause ---');
    provider.pause();

    setTimeout(() => {
      console.log('--- Resuming ---\n');
      provider.resume();
    }, 3000);
  }, 8000);

  // Stop after 20 seconds
  setTimeout(async () => {
    await provider.stop();
    await provider.cleanup();
    console.log('\nDemo complete!');
    process.exit(0);
  }, 20000);

  // Handle Ctrl+C
  process.on('SIGINT', async () => {
    console.log('\n\nInterrupted. Cleaning up...');
    await provider.stop();
    await provider.cleanup();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
