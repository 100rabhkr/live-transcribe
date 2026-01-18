<template>
  <div class="transcription-component">
    <!-- Controls -->
    <div class="controls">
      <button
        v-if="!isRecording"
        @click="startRecording"
        :disabled="isInitializing"
        class="start-button"
      >
        {{ isInitializing ? 'Starting...' : 'Start Recording' }}
      </button>
      <button
        v-else
        @click="stopRecording"
        class="stop-button"
      >
        Stop Recording
      </button>

      <button
        @click="clearTranscripts"
        :disabled="transcripts.length === 0"
        class="clear-button"
      >
        Clear
      </button>
    </div>

    <!-- Status -->
    <div v-if="isRecording" class="status">
      <span class="recording-indicator">●</span>
      Recording...
    </div>

    <!-- Error display -->
    <div v-if="error" class="error">
      {{ error }}
    </div>

    <!-- Transcript output -->
    <div ref="outputRef" class="output">
      <h3>Transcription:</h3>

      <p v-if="transcripts.length === 0 && !interim" class="placeholder">
        {{ isRecording ? 'Listening...' : 'Click "Start Recording" to begin' }}
      </p>

      <p
        v-for="entry in transcripts"
        :key="entry.id"
        class="transcript"
      >
        {{ entry.text }}
        <span v-if="entry.confidence" class="confidence">
          {{ (entry.confidence * 100).toFixed(0) }}%
        </span>
      </p>

      <p v-if="interim" class="interim">
        {{ interim }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * Vue 3 Transcription Component
 *
 * A Vue component for live speech-to-text transcription.
 *
 * Usage:
 * 1. Install the library: npm install @anthropic/live-transcribe
 * 2. Import and use the component in your Vue app
 *
 * Prerequisites:
 * - Vue 3
 * - TypeScript (optional but recommended)
 */

import { ref, watch, onUnmounted, nextTick } from 'vue';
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

// Props
interface Props {
  language?: string;
}

const props = withDefaults(defineProps<Props>(), {
  language: 'en-US'
});

// Emits
const emit = defineEmits<{
  (e: 'transcriptChange', transcripts: TranscriptEntry[]): void;
  (e: 'error', error: TranscriptionError): void;
}>();

// State
const isRecording = ref(false);
const isInitializing = ref(false);
const transcripts = ref<TranscriptEntry[]>([]);
const interim = ref('');
const error = ref<string | null>(null);

// Refs
const outputRef = ref<HTMLDivElement | null>(null);
let session: TranscriptionSession | null = null;

// Auto-scroll to bottom when new transcripts arrive
watch([transcripts, interim], async () => {
  await nextTick();
  if (outputRef.value) {
    outputRef.value.scrollTop = outputRef.value.scrollHeight;
  }
});

// Notify parent of transcript changes
watch(transcripts, (newTranscripts) => {
  emit('transcriptChange', newTranscripts);
}, { deep: true });

// Methods
const startRecording = async () => {
  error.value = null;
  isInitializing.value = true;

  try {
    session = await quickStart({
      language: props.language,
      onTranscript: (result: TranscriptionResult) => {
        if (result.isFinal) {
          const entry: TranscriptEntry = {
            id: `transcript-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            text: result.text,
            timestamp: Date.now(),
            confidence: result.confidence
          };
          transcripts.value.push(entry);
          interim.value = '';
        } else {
          interim.value = result.text;
        }
      },
      onError: (err: TranscriptionError) => {
        console.error('Transcription error:', err);
        error.value = err.message;
        emit('error', err);
      },
      onStart: () => {
        isInitializing.value = false;
        isRecording.value = true;
      },
      onStop: () => {
        isRecording.value = false;
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to start recording';
    error.value = message;
    isInitializing.value = false;
  }
};

const stopRecording = async () => {
  if (session) {
    await session.stop();
    session = null;
  }
};

const clearTranscripts = () => {
  transcripts.value = [];
  interim.value = '';
};

// Cleanup on unmount
onUnmounted(() => {
  if (session) {
    session.stop();
  }
});
</script>

<style scoped>
.transcription-component {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}

.controls {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.start-button {
  padding: 10px 20px;
  font-size: 16px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.start-button:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}

.stop-button {
  padding: 10px 20px;
  font-size: 16px;
  background-color: #f44336;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.clear-button {
  padding: 10px 20px;
  font-size: 16px;
  background-color: #9e9e9e;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.clear-button:disabled {
  background-color: #e0e0e0;
  cursor: not-allowed;
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  background-color: #e8f5e9;
  border-radius: 5px;
  margin-bottom: 15px;
}

.recording-indicator {
  color: #f44336;
  font-size: 12px;
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.error {
  padding: 10px;
  background-color: #ffebee;
  color: #c62828;
  border-radius: 5px;
  margin-bottom: 15px;
}

.output {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 15px;
  min-height: 200px;
  max-height: 400px;
  overflow-y: auto;
}

.output h3 {
  margin: 0 0 15px 0;
  font-size: 18px;
  color: #333;
}

.placeholder {
  color: #999;
  font-style: italic;
}

.transcript {
  margin: 8px 0;
  padding: 8px;
  background-color: #f5f5f5;
  border-radius: 4px;
  line-height: 1.5;
}

.confidence {
  margin-left: 10px;
  font-size: 12px;
  color: #666;
}

.interim {
  margin: 8px 0;
  padding: 8px;
  color: #666;
  font-style: italic;
  border-left: 3px solid #ddd;
}
</style>
