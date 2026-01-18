/**
 * Interface for storage adapters
 * Provides abstraction for different storage backends
 */
export interface StorageAdapter {
  /**
   * Save data to storage
   * @param key - Storage key
   * @param data - Data to store
   */
  save(key: string, data: unknown): Promise<void>;

  /**
   * Load data from storage
   * @param key - Storage key
   * @returns Stored data or null if not found
   */
  load(key: string): Promise<unknown | null>;

  /**
   * Delete data from storage
   * @param key - Storage key
   */
  delete(key: string): Promise<void>;

  /**
   * List all keys in storage
   * @returns Array of keys
   */
  list(): Promise<string[]>;

  /**
   * Check if key exists in storage
   * @param key - Storage key
   * @returns True if key exists
   */
  exists(key: string): Promise<boolean>;
}

/**
 * Storage adapter using browser localStorage
 * Suitable for small data (<5MB)
 */
export class LocalStorageAdapter implements StorageAdapter {
  /** Prefix for all keys */
  private prefix: string;

  /**
   * Create a new LocalStorageAdapter
   * @param prefix - Key prefix (default: 'live-transcribe')
   */
  constructor(prefix: string = 'live-transcribe') {
    this.prefix = prefix;
  }

  /**
   * Get prefixed key
   */
  private getKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  async save(key: string, data: unknown): Promise<void> {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('localStorage is not available');
    }
    const serialized = JSON.stringify(data);
    localStorage.setItem(this.getKey(key), serialized);
  }

  async load(key: string): Promise<unknown | null> {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('localStorage is not available');
    }
    const data = localStorage.getItem(this.getKey(key));
    if (data === null) {
      return null;
    }
    return JSON.parse(data) as unknown;
  }

  async delete(key: string): Promise<void> {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('localStorage is not available');
    }
    localStorage.removeItem(this.getKey(key));
  }

  async list(): Promise<string[]> {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('localStorage is not available');
    }
    const keys: string[] = [];
    const prefixWithColon = `${this.prefix}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefixWithColon)) {
        keys.push(key.substring(prefixWithColon.length));
      }
    }
    return keys;
  }

  async exists(key: string): Promise<boolean> {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('localStorage is not available');
    }
    return localStorage.getItem(this.getKey(key)) !== null;
  }
}

/**
 * In-memory storage adapter
 * Useful for testing or temporary storage
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private storage: Map<string, unknown> = new Map();

  async save(key: string, data: unknown): Promise<void> {
    // Deep clone to prevent reference issues
    this.storage.set(key, JSON.parse(JSON.stringify(data)));
  }

  async load(key: string): Promise<unknown | null> {
    const data = this.storage.get(key);
    if (data === undefined) {
      return null;
    }
    // Return a deep clone
    return JSON.parse(JSON.stringify(data)) as unknown;
  }

  async delete(key: string): Promise<void> {
    this.storage.delete(key);
  }

  async list(): Promise<string[]> {
    return Array.from(this.storage.keys());
  }

  async exists(key: string): Promise<boolean> {
    return this.storage.has(key);
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.storage.clear();
  }

  /**
   * Get storage size
   */
  size(): number {
    return this.storage.size;
  }
}
