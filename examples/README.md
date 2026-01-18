# Live Transcribe Examples

This directory contains examples demonstrating the various features and use cases of the `live-transcribe` library.

## Prerequisites

Before running any examples:

1. **Build the library:**
   ```bash
   cd ..
   npm install
   npm run build
   ```

2. **Set up API keys (for cloud providers):**
   ```bash
   export DEEPGRAM_API_KEY=your-deepgram-key
   export ASSEMBLYAI_API_KEY=your-assemblyai-key
   ```

## Examples Overview

### 1. Basic Usage (Browser)

**File:** `basic-usage.html`

Simple browser-based example using the Web Speech API. No API key required.

**How to run:**
1. Build the library first
2. Open `basic-usage.html` in Chrome, Edge, or Safari
3. Click "Start Recording" and speak

**Features demonstrated:**
- Quick start with Web Speech API
- Interim and final transcript handling
- Basic error handling

---

### 2. Deepgram Provider

**File:** `deepgram-example.ts`

Real-time transcription using Deepgram's Nova-2 model.

**How to run:**
```bash
export DEEPGRAM_API_KEY=your-key
npx ts-node examples/deepgram-example.ts
```

**Features demonstrated:**
- Deepgram provider configuration
- Model and option settings
- Confidence scores
- Word-level timing

---

### 3. AssemblyAI Provider

**File:** `assemblyai-example.ts`

Real-time transcription using AssemblyAI with session management.

**How to run:**
```bash
export ASSEMBLYAI_API_KEY=your-key
npx ts-node examples/assemblyai-example.ts
```

**Features demonstrated:**
- AssemblyAI provider setup
- Session recording
- Voice activity detection
- Session export

---

### 4. Session Management

**File:** `session-management.ts`

Advanced session management with multiple concurrent sessions.

**How to run:**
```bash
npx ts-node examples/session-management.ts
```

**Features demonstrated:**
- SessionManager usage
- Multiple concurrent sessions
- Session statistics
- Pause/resume functionality
- Cleanup and resource management

---

### 5. React Integration

**File:** `react-integration/TranscriptionComponent.tsx`

A reusable React component for speech transcription.

**How to use:**
```tsx
import { TranscriptionComponent } from './TranscriptionComponent';

function App() {
  return (
    <TranscriptionComponent
      language="en-US"
      onTranscriptChange={(transcripts) => console.log(transcripts)}
      onError={(error) => console.error(error)}
    />
  );
}
```

**Features demonstrated:**
- React hooks integration
- State management
- Cleanup on unmount
- Props for customization

---

### 6. Vue Integration

**File:** `vue-integration/TranscriptionComponent.vue`

A Vue 3 component for speech transcription.

**How to use:**
```vue
<template>
  <TranscriptionComponent
    language="en-US"
    @transcript-change="handleTranscripts"
    @error="handleError"
  />
</template>

<script setup>
import TranscriptionComponent from './TranscriptionComponent.vue';

const handleTranscripts = (transcripts) => console.log(transcripts);
const handleError = (error) => console.error(error);
</script>
```

**Features demonstrated:**
- Vue 3 Composition API
- Reactive state
- Event emitting
- Lifecycle hooks

---

### 7. Export Formats

**File:** `export-formats.ts`

Demonstrates exporting transcriptions to various formats.

**How to run:**
```bash
npx ts-node examples/export-formats.ts
```

**Features demonstrated:**
- JSON export
- Plain text export
- SRT subtitle format
- VTT subtitle format
- CSV export
- Session statistics

**Output files:**
Files are saved to `examples/output/`:
- `transcript.json`
- `transcript.txt`
- `transcript.srt`
- `transcript.vtt`
- `transcript.csv`

---

### 8. Custom Provider

**File:** `custom-provider.ts`

Shows how to create a custom transcription provider by extending BaseTranscriber.

**How to run:**
```bash
npx ts-node examples/custom-provider.ts
```

**Features demonstrated:**
- Extending BaseTranscriber
- Implementing required methods
- Custom event handling
- Mock transcription for testing

---

## Running Examples

### TypeScript Examples

Use `ts-node` to run TypeScript examples directly:

```bash
npx ts-node examples/[example-name].ts
```

Or compile and run:

```bash
npx tsc examples/[example-name].ts --outDir dist-examples
node dist-examples/[example-name].js
```

### HTML Examples

Open HTML files directly in a browser. Make sure to:
1. Build the library first (`npm run build`)
2. Use a browser with Web Speech API support (Chrome, Edge, Safari)
3. Allow microphone access when prompted

### Framework Examples

The React and Vue examples are components meant to be integrated into existing projects. Copy the component file into your project and import it.

## Troubleshooting

### "Microphone permission denied"
- Check browser settings for microphone access
- Ensure the page is served over HTTPS (or localhost)

### "API key is required"
- Set the appropriate environment variable
- Check that the key is valid and has the correct permissions

### "Provider not supported"
- Web Speech API only works in compatible browsers
- Deepgram and AssemblyAI require valid API keys

### TypeScript errors
- Make sure the library is built (`npm run build`)
- Check that TypeScript types are properly installed

## Additional Resources

- [Library Documentation](../README.md)
- [Deepgram Documentation](https://developers.deepgram.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs/)
- [Web Speech API MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
