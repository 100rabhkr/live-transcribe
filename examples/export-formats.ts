/**
 * Export Formats Example
 *
 * This example demonstrates how to export transcriptions to different formats
 * including JSON, plain text, SRT subtitles, VTT subtitles, and CSV.
 *
 * Prerequisites:
 * - npm install (from project root)
 *
 * Run:
 * npx ts-node examples/export-formats.ts
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import {
  createSession,
  TranscriptionProvider,
  TranscriptionSession,
  ExportFormat,
  BaseTranscriber
} from '../src';

async function main() {
  console.log('Export Formats Demo');
  console.log('===================\n');
  console.log('This example will record for 30 seconds and export to multiple formats.\n');

  // Create output directory
  const outputDir = path.join(__dirname, 'output');
  try {
    await fs.mkdir(outputDir, { recursive: true });
  } catch {
    // Directory may already exist
  }

  // Create session with Web Speech API
  const session = createSession({
    provider: TranscriptionProvider.WebSpeechAPI,
    language: 'en-US',
    interimResults: true
  }, {
    recordAudio: true
  });

  // Track progress
  let transcriptCount = 0;
  const provider = session.provider as BaseTranscriber;

  provider.on('transcript', (result) => {
    if (result.isFinal) {
      transcriptCount++;
      console.log(`[${transcriptCount}] ${result.text}`);
    } else {
      process.stdout.write(`\r[...] ${result.text.substring(0, 50)}`);
    }
  });

  provider.on('error', (error) => {
    console.error('\nError:', error.message);
  });

  // Start recording
  try {
    await session.start();
    console.log('Recording started. Speak into your microphone...\n');
  } catch (error) {
    console.error('Failed to start session:', error);
    process.exit(1);
  }

  // Record for 30 seconds then export
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(async () => {
      resolve();
    }, 30000);

    // Handle Ctrl+C
    process.on('SIGINT', () => {
      clearTimeout(timeout);
      resolve();
    });
  });

  console.log('\n\nStopping recording...');
  await session.stop();

  // Check if we have any transcripts
  if (transcriptCount === 0) {
    console.log('\nNo transcripts captured. Nothing to export.');
    process.exit(0);
  }

  console.log(`\nCaptured ${transcriptCount} transcript(s). Exporting...\n`);

  // Export to all formats
  const formats: ExportFormat[] = ['json', 'text', 'srt', 'vtt', 'csv'];

  for (const format of formats) {
    try {
      const exported = session.export(format);
      const filename = `transcript.${format === 'text' ? 'txt' : format}`;
      const filepath = path.join(outputDir, filename);
      const exportData = typeof exported.data === 'string' ? exported.data : '';

      await fs.writeFile(filepath, exportData);
      console.log(`Saved: ${filepath}`);

      // Show preview for some formats
      if (format === 'json') {
        const preview = exportData.substring(0, 200);
        console.log(`  Preview: ${preview}...`);
      } else if (format === 'srt' || format === 'vtt') {
        const lines = exportData.split('\n').slice(0, 6);
        console.log(`  Preview:\n${lines.map(l => '    ' + l).join('\n')}`);
      }
    } catch (error) {
      console.error(`Failed to export ${format}:`, error);
    }
  }

  // Get and display session statistics
  console.log('\n--- Session Statistics ---\n');

  const stats = session.getStatistics();
  console.log(`Duration: ${(stats.durationMs / 1000).toFixed(1)} seconds`);
  console.log(`Transcript count: ${stats.transcriptCount}`);
  console.log(`Word count: ${stats.wordCount}`);
  if (stats.averageConfidence > 0) {
    console.log(`Average confidence: ${(stats.averageConfidence * 100).toFixed(1)}%`);
  }

  // Get full text
  console.log('\n--- Full Transcript ---\n');
  const fullText = session.getFullText();
  console.log(fullText || '(No text captured)');

  console.log(`\n\nExports saved to: ${outputDir}`);
}

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
