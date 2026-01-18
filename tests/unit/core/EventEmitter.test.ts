/**
 * EventEmitter Tests
 * Tests for the typed event emitter implementation
 */

import { EventEmitter } from '../../../src/core/EventEmitter';

interface TestEvents {
  test: (data: string) => void;
  number: (num: number) => void;
  noArgs: () => void;
  multiple: (a: string, b: number) => void;
  [key: string]: (...args: any[]) => void;
}

describe('EventEmitter', () => {
  let emitter: EventEmitter<TestEvents>;

  beforeEach(() => {
    emitter = new EventEmitter<TestEvents>();
  });

  describe('on', () => {
    it('should register event listener', () => {
      const listener = jest.fn();
      emitter.on('test', listener);
      emitter.emit('test', 'data');
      expect(listener).toHaveBeenCalledWith('data');
    });

    it('should support multiple listeners for same event', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      emitter.on('test', listener1);
      emitter.on('test', listener2);
      emitter.emit('test', 'data');
      expect(listener1).toHaveBeenCalledWith('data');
      expect(listener2).toHaveBeenCalledWith('data');
    });

    it('should support different event types', () => {
      const stringListener = jest.fn();
      const numberListener = jest.fn();
      emitter.on('test', stringListener);
      emitter.on('number', numberListener);

      emitter.emit('test', 'hello');
      emitter.emit('number', 42);

      expect(stringListener).toHaveBeenCalledWith('hello');
      expect(numberListener).toHaveBeenCalledWith(42);
    });

    it('should handle events with no arguments', () => {
      const listener = jest.fn();
      emitter.on('noArgs', listener);
      emitter.emit('noArgs');
      expect(listener).toHaveBeenCalledWith();
    });

    it('should handle events with multiple arguments', () => {
      const listener = jest.fn();
      emitter.on('multiple', listener);
      emitter.emit('multiple', 'hello', 42);
      expect(listener).toHaveBeenCalledWith('hello', 42);
    });
  });

  describe('off', () => {
    it('should remove event listener', () => {
      const listener = jest.fn();
      emitter.on('test', listener);
      emitter.off('test', listener);
      emitter.emit('test', 'data');
      expect(listener).not.toHaveBeenCalled();
    });

    it('should only remove specific listener', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      emitter.on('test', listener1);
      emitter.on('test', listener2);
      emitter.off('test', listener1);
      emitter.emit('test', 'data');
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalledWith('data');
    });

    it('should handle removing non-existent listener', () => {
      const listener = jest.fn();
      expect(() => emitter.off('test', listener)).not.toThrow();
    });
  });

  describe('once', () => {
    it('should call listener only once', () => {
      const listener = jest.fn();
      emitter.once('test', listener);
      emitter.emit('test', 'first');
      emitter.emit('test', 'second');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith('first');
    });

    it('should work alongside regular listeners', () => {
      const onceListener = jest.fn();
      const regularListener = jest.fn();
      emitter.once('test', onceListener);
      emitter.on('test', regularListener);

      emitter.emit('test', 'first');
      emitter.emit('test', 'second');

      expect(onceListener).toHaveBeenCalledTimes(1);
      expect(regularListener).toHaveBeenCalledTimes(2);
    });
  });

  describe('emit', () => {
    it('should return true when listeners exist', () => {
      emitter.on('test', jest.fn());
      const result = emitter.emit('test', 'data');
      expect(result).toBe(true);
    });

    it('should return false when no listeners exist', () => {
      const result = emitter.emit('test', 'data');
      expect(result).toBe(false);
    });

    it('should handle errors in listeners gracefully', () => {
      const errorListener = jest.fn(() => { throw new Error('Test error'); });
      const normalListener = jest.fn();

      emitter.on('test', errorListener);
      emitter.on('test', normalListener);

      // Should not throw even if a listener throws
      expect(() => emitter.emit('test', 'data')).not.toThrow();
    });
  });

  describe('removeAllListeners', () => {
    it('should remove all listeners for specific event', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      const otherListener = jest.fn();

      emitter.on('test', listener1);
      emitter.on('test', listener2);
      emitter.on('number', otherListener);

      emitter.removeAllListeners('test');

      emitter.emit('test', 'data');
      emitter.emit('number', 42);

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
      expect(otherListener).toHaveBeenCalledWith(42);
    });

    it('should remove all listeners when no event specified', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      emitter.on('test', listener1);
      emitter.on('number', listener2);

      emitter.removeAllListeners();

      emitter.emit('test', 'data');
      emitter.emit('number', 42);

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });
  });

  describe('listenerCount', () => {
    it('should return correct count', () => {
      expect(emitter.listenerCount('test')).toBe(0);

      emitter.on('test', jest.fn());
      expect(emitter.listenerCount('test')).toBe(1);

      emitter.on('test', jest.fn());
      expect(emitter.listenerCount('test')).toBe(2);
    });
  });
});
