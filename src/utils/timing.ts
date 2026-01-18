/**
 * Retry options
 */
export interface RetryOptions {
  /** Maximum number of attempts (default: 3) */
  maxAttempts?: number;
  /** Initial delay in ms (default: 1000) */
  delay?: number;
  /** Backoff strategy (default: 'exponential') */
  backoff?: 'linear' | 'exponential';
  /** Maximum delay in ms (default: 30000) */
  maxDelay?: number;
  /** Function to determine if should retry */
  shouldRetry?: (error: unknown) => boolean;
}

/**
 * Create a debounced function
 * @param func - Function to debounce
 * @param wait - Wait time in ms
 * @returns Debounced function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function debounced(...args: Parameters<T>): void {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func.apply(null, args);
      timeoutId = null;
    }, wait);
  };
}

/**
 * Create a throttled function
 * @param func - Function to throttle
 * @param limit - Minimum interval in ms
 * @returns Throttled function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastRun = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function throttled(...args: Parameters<T>): void {
    const now = Date.now();

    if (now - lastRun >= limit) {
      lastRun = now;
      func.apply(null, args);
    } else if (!timeoutId) {
      const remaining = limit - (now - lastRun);
      timeoutId = setTimeout(() => {
        lastRun = Date.now();
        func.apply(null, args);
        timeoutId = null;
      }, remaining);
    }
  };
}

/**
 * Async sleep utility
 * @param ms - Milliseconds to sleep
 * @returns Promise that resolves after delay
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Add timeout to a promise
 * @param promise - Promise to wrap
 * @param ms - Timeout in milliseconds
 * @param message - Error message on timeout
 * @returns Promise that rejects if timeout exceeded
 */
export function timeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string = 'Operation timed out'
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(message));
    }, ms);

    promise
      .then(result => {
        clearTimeout(timeoutId);
        resolve(result);
      })
      .catch(error => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}

/**
 * Retry a function with backoff
 * @param fn - Async function to retry
 * @param options - Retry options
 * @returns Promise with result
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 'exponential',
    maxDelay = 30000,
    shouldRetry = () => true,
  } = options;

  let lastError: unknown;
  let currentDelay = delay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts || !shouldRetry(error)) {
        break;
      }

      await sleep(currentDelay);

      // Calculate next delay
      if (backoff === 'exponential') {
        currentDelay = Math.min(currentDelay * 2, maxDelay);
      } else {
        currentDelay = Math.min(currentDelay + delay, maxDelay);
      }
    }
  }

  throw lastError;
}

/**
 * Create a cancellable timeout
 * @param ms - Timeout in milliseconds
 * @returns Object with promise and cancel function
 */
export function cancellableTimeout(ms: number): { promise: Promise<void>; cancel: () => void } {
  let timeoutId: ReturnType<typeof setTimeout>;
  let rejectFn: (reason?: unknown) => void;

  const promise = new Promise<void>((resolve, reject) => {
    rejectFn = reject;
    timeoutId = setTimeout(resolve, ms);
  });

  const cancel = (): void => {
    clearTimeout(timeoutId);
    rejectFn(new Error('Timeout cancelled'));
  };

  return { promise, cancel };
}

/**
 * Execute function at regular intervals
 * @param fn - Function to execute
 * @param interval - Interval in ms
 * @param immediate - Execute immediately on start
 * @returns Function to stop the interval
 */
export function setIntervalAsync(
  fn: () => Promise<void>,
  interval: number,
  immediate: boolean = false
): () => void {
  let stopped = false;
  let timeoutId: ReturnType<typeof setTimeout>;

  const execute = async (): Promise<void> => {
    if (stopped) return;

    try {
      await fn();
    } catch (error) {
      console.error('Interval function error:', error);
    }

    if (!stopped) {
      timeoutId = setTimeout(execute, interval);
    }
  };

  if (immediate) {
    void execute();
  } else {
    timeoutId = setTimeout(execute, interval);
  }

  return (): void => {
    stopped = true;
    clearTimeout(timeoutId);
  };
}
