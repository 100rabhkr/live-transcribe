/**
 * Circular buffer manager for audio chunks
 * Efficiently manages audio data for streaming applications
 */
export class AudioBufferManager {
  /** Maximum number of chunks to store */
  private bufferSize: number;

  /** Buffer storage */
  private buffer: Float32Array[] = [];

  /** Write position */
  private writeIndex: number = 0;

  /** Read position */
  private readIndex: number = 0;

  /** Number of available chunks */
  private count: number = 0;

  /**
   * Create a new AudioBufferManager
   * @param bufferSize - Maximum number of chunks to store
   */
  constructor(bufferSize: number = 100) {
    this.bufferSize = bufferSize;
    this.buffer = new Array(bufferSize);
  }

  /**
   * Write a chunk to the buffer
   * @param chunk - Audio data chunk
   */
  write(chunk: Float32Array): void {
    // Copy the chunk to prevent external modification
    this.buffer[this.writeIndex] = new Float32Array(chunk);
    this.writeIndex = (this.writeIndex + 1) % this.bufferSize;

    if (this.count < this.bufferSize) {
      this.count++;
    } else {
      // Buffer overflow - move read index
      this.readIndex = (this.readIndex + 1) % this.bufferSize;
    }
  }

  /**
   * Read and remove chunks from the buffer
   * @param numChunks - Number of chunks to read (default: all available)
   * @returns Array of audio chunks
   */
  read(numChunks?: number): Float32Array[] {
    const toRead = numChunks !== undefined ? Math.min(numChunks, this.count) : this.count;
    const chunks: Float32Array[] = [];

    for (let i = 0; i < toRead; i++) {
      const chunk = this.buffer[this.readIndex];
      if (chunk) {
        chunks.push(chunk);
      }
      this.readIndex = (this.readIndex + 1) % this.bufferSize;
    }

    this.count -= toRead;
    return chunks;
  }

  /**
   * Read chunks without removing them
   * @param numChunks - Number of chunks to peek (default: all available)
   * @returns Array of audio chunks
   */
  peek(numChunks?: number): Float32Array[] {
    const toPeek = numChunks !== undefined ? Math.min(numChunks, this.count) : this.count;
    const chunks: Float32Array[] = [];

    let idx = this.readIndex;
    for (let i = 0; i < toPeek; i++) {
      const chunk = this.buffer[idx];
      if (chunk) {
        chunks.push(chunk);
      }
      idx = (idx + 1) % this.bufferSize;
    }

    return chunks;
  }

  /**
   * Clear all data from buffer
   */
  clear(): void {
    this.buffer = new Array(this.bufferSize);
    this.writeIndex = 0;
    this.readIndex = 0;
    this.count = 0;
  }

  /**
   * Get number of available chunks
   * @returns Number of chunks in buffer
   */
  getAvailableChunks(): number {
    return this.count;
  }

  /**
   * Check if buffer is full
   * @returns True if buffer is full
   */
  isFull(): boolean {
    return this.count >= this.bufferSize;
  }

  /**
   * Check if buffer is empty
   * @returns True if buffer is empty
   */
  isEmpty(): boolean {
    return this.count === 0;
  }

  /**
   * Concatenate multiple chunks into a single buffer
   * @param chunks - Array of audio chunks
   * @returns Single concatenated Float32Array
   */
  concatenateChunks(chunks: Float32Array[]): Float32Array {
    if (chunks.length === 0) {
      return new Float32Array(0);
    }

    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Float32Array(totalLength);

    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return result;
  }

  /**
   * Get all data as a single concatenated buffer
   * @returns Concatenated Float32Array
   */
  getAll(): Float32Array {
    const chunks = this.peek();
    return this.concatenateChunks(chunks);
  }

  /**
   * Get total number of samples across all chunks
   * @returns Total sample count
   */
  getTotalSamples(): number {
    let total = 0;
    let idx = this.readIndex;
    for (let i = 0; i < this.count; i++) {
      const chunk = this.buffer[idx];
      if (chunk) {
        total += chunk.length;
      }
      idx = (idx + 1) % this.bufferSize;
    }
    return total;
  }

  /**
   * Get buffer capacity
   * @returns Maximum number of chunks
   */
  getCapacity(): number {
    return this.bufferSize;
  }

  /**
   * Resize the buffer
   * @param newSize - New buffer size
   */
  resize(newSize: number): void {
    if (newSize === this.bufferSize) return;

    const chunks = this.read();
    this.bufferSize = newSize;
    this.buffer = new Array(newSize);
    this.writeIndex = 0;
    this.readIndex = 0;
    this.count = 0;

    // Re-add chunks that fit in new size
    for (const chunk of chunks.slice(-newSize)) {
      this.write(chunk);
    }
  }
}
