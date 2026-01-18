/**
 * Test Environment Setup
 * Configures mocks for browser APIs used by the library
 */

// Mock AudioContext
class MockAudioContext {
  sampleRate = 44100;
  state = 'running';
  destination = {};

  createAnalyser = jest.fn(() => ({
    fftSize: 2048,
    frequencyBinCount: 1024,
    getByteFrequencyData: jest.fn(),
    getByteTimeDomainData: jest.fn(),
    getFloatTimeDomainData: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
  }));

  createGain = jest.fn(() => ({
    gain: { value: 1, setValueAtTime: jest.fn() },
    connect: jest.fn(),
    disconnect: jest.fn(),
  }));

  createScriptProcessor = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    onaudioprocess: null,
  }));

  createMediaStreamSource = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
  }));

  close = jest.fn();
  resume = jest.fn();
  suspend = jest.fn();
}

(global as any).AudioContext = MockAudioContext;
(global as any).webkitAudioContext = MockAudioContext;

// Mock MediaStream
class MockMediaStream {
  id = 'mock-stream-id';
  active = true;

  getTracks = jest.fn(() => [
    {
      kind: 'audio',
      enabled: true,
      stop: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }
  ]);

  getAudioTracks = jest.fn(() => this.getTracks());
  addTrack = jest.fn();
  removeTrack = jest.fn();
}

(global as any).MediaStream = MockMediaStream;

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.CONNECTING;
  url: string;

  onopen: ((event: any) => void) | null = null;
  onclose: ((event: any) => void) | null = null;
  onmessage: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;

  constructor(url: string) {
    this.url = url;
    // Simulate connection after a tick
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      if (this.onopen) {
        this.onopen({ type: 'open' });
      }
    }, 0);
  }

  send = jest.fn();
  close = jest.fn(() => {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose({ type: 'close', code: 1000, reason: '' });
    }
  });
}

(global as any).WebSocket = MockWebSocket;

// Mock SpeechRecognition
class MockSpeechRecognition {
  continuous = false;
  interimResults = false;
  lang = 'en-US';
  maxAlternatives = 1;
  grammars: any = null;

  onstart: ((event: any) => void) | null = null;
  onend: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onresult: ((event: any) => void) | null = null;
  onspeechstart: ((event: any) => void) | null = null;
  onspeechend: ((event: any) => void) | null = null;
  onnomatch: ((event: any) => void) | null = null;

  start = jest.fn(() => {
    setTimeout(() => {
      if (this.onstart) {
        this.onstart({ type: 'start' });
      }
    }, 0);
  });

  stop = jest.fn(() => {
    setTimeout(() => {
      if (this.onend) {
        this.onend({ type: 'end' });
      }
    }, 0);
  });

  abort = jest.fn(() => {
    setTimeout(() => {
      if (this.onend) {
        this.onend({ type: 'end' });
      }
    }, 0);
  });

  // Helper to simulate a result event
  simulateResult(text: string, isFinal: boolean = false, confidence: number = 0.95) {
    if (this.onresult) {
      this.onresult({
        type: 'result',
        resultIndex: 0,
        results: {
          length: 1,
          item: (index: number) => ({
            length: 1,
            isFinal,
            item: (altIndex: number) => ({
              transcript: text,
              confidence,
            }),
            [0]: { transcript: text, confidence },
          }),
          [0]: {
            length: 1,
            isFinal,
            item: (altIndex: number) => ({
              transcript: text,
              confidence,
            }),
            [0]: { transcript: text, confidence },
          },
        },
      });
    }
  }
}

(global as any).SpeechRecognition = MockSpeechRecognition;
(global as any).webkitSpeechRecognition = MockSpeechRecognition;

// Mock navigator.mediaDevices
Object.defineProperty(global.navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn(() => Promise.resolve(new MockMediaStream())),
    enumerateDevices: jest.fn(() => Promise.resolve([
      { deviceId: 'default', kind: 'audioinput', label: 'Default Microphone' },
    ])),
  },
  writable: true,
});

// Mock navigator.language
Object.defineProperty(global.navigator, 'language', {
  value: 'en-US',
  writable: true,
});

// Mock localStorage
const mockStorage: Record<string, string> = {};
Object.defineProperty(global, 'localStorage', {
  value: {
    getItem: jest.fn((key: string) => mockStorage[key] || null),
    setItem: jest.fn((key: string, value: string) => { mockStorage[key] = value; }),
    removeItem: jest.fn((key: string) => { delete mockStorage[key]; }),
    clear: jest.fn(() => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); }),
    length: 0,
    key: jest.fn(),
  },
  writable: true,
});

// Mock fetch for API calls
(global as any).fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    headers: new Headers(),
  })
);

// Helper functions for tests

/**
 * Create mock audio data
 * @param length - Buffer length
 * @param amplitude - Signal amplitude (0-1)
 */
export function createMockAudioData(length: number = 1024, amplitude: number = 0.5): Float32Array {
  return new Float32Array(length).map(() => (Math.random() * 2 - 1) * amplitude);
}

/**
 * Create silence audio data
 * @param length - Buffer length
 */
export function createSilenceData(length: number = 1024): Float32Array {
  return new Float32Array(length).fill(0);
}

/**
 * Create mock transcription result
 * @param overrides - Properties to override
 */
export function createMockTranscriptionResult(overrides: Record<string, any> = {}) {
  return {
    text: 'Test transcription',
    isFinal: false,
    confidence: 0.95,
    timestamp: Date.now(),
    ...overrides,
  };
}

/**
 * Create mock session metadata
 * @param overrides - Properties to override
 */
export function createMockSessionMetadata(overrides: Record<string, any> = {}) {
  return {
    id: 'test-session-id',
    startTime: Date.now(),
    endTime: undefined,
    duration: 0,
    wordCount: 0,
    ...overrides,
  };
}

/**
 * Wait for next tick
 */
export function nextTick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Wait for specified milliseconds
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
