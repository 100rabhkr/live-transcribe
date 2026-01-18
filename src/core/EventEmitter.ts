/**
 * Lightweight EventEmitter implementation for browser and Node.js compatibility
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class EventEmitter<TEvents extends Record<string, (...args: any[]) => void> = Record<string, (...args: any[]) => void>> {
  private events: Map<keyof TEvents, Set<Function>> = new Map();

  /**
   * Subscribe to an event
   * @param event - Event name to subscribe to
   * @param listener - Callback function
   */
  on<K extends keyof TEvents>(event: K, listener: TEvents[K]): this {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(listener);
    return this;
  }

  /**
   * Unsubscribe from an event
   * @param event - Event name to unsubscribe from
   * @param listener - Callback function to remove
   */
  off<K extends keyof TEvents>(event: K, listener: TEvents[K]): this {
    const listeners = this.events.get(event);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.events.delete(event);
      }
    }
    return this;
  }

  /**
   * Subscribe to an event for one-time notification
   * @param event - Event name to subscribe to
   * @param listener - Callback function
   */
  once<K extends keyof TEvents>(event: K, listener: TEvents[K]): this {
    const onceWrapper = ((...args: Parameters<TEvents[K]>) => {
      this.off(event, onceWrapper as TEvents[K]);
      (listener as Function).apply(this, args);
    }) as TEvents[K];
    return this.on(event, onceWrapper);
  }

  /**
   * Emit an event to all subscribers
   * @param event - Event name to emit
   * @param args - Arguments to pass to listeners
   */
  protected emit<K extends keyof TEvents>(event: K, ...args: Parameters<TEvents[K]>): boolean {
    const listeners = this.events.get(event);
    if (!listeners || listeners.size === 0) {
      return false;
    }
    listeners.forEach(listener => {
      try {
        listener.apply(this, args);
      } catch (error) {
        // Prevent listener errors from breaking event emission
        console.error(`Error in event listener for "${String(event)}":`, error);
      }
    });
    return true;
  }

  /**
   * Remove all listeners for an event, or all listeners if no event specified
   * @param event - Optional event name
   */
  removeAllListeners<K extends keyof TEvents>(event?: K): this {
    if (event !== undefined) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
    return this;
  }

  /**
   * Get the number of listeners for an event
   * @param event - Event name
   */
  listenerCount<K extends keyof TEvents>(event: K): number {
    const listeners = this.events.get(event);
    return listeners ? listeners.size : 0;
  }

  /**
   * Get all event names that have listeners
   */
  eventNames(): (keyof TEvents)[] {
    return Array.from(this.events.keys());
  }
}
