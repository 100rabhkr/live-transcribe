/**
 * Helper Functions Tests
 * Tests for general utility functions
 */

import {
  generateId,
  deepClone,
  mergeDeep,
  isFunction,
  isObject,
  isEmpty,
  pick,
  omit,
  waitFor,
  groupBy,
  clamp,
  round,
} from '../../../src/utils/helpers';

describe('Helpers', () => {
  describe('generateId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it('should add prefix when provided', () => {
      const id = generateId('session');
      expect(id.startsWith('session-')).toBe(true);
    });

    it('should generate non-empty string', () => {
      const id = generateId();
      expect(id.length).toBeGreaterThan(0);
    });
  });

  describe('deepClone', () => {
    it('should clone simple objects', () => {
      const obj = { a: 1, b: 2 };
      const clone = deepClone(obj);

      expect(clone).toEqual(obj);
      expect(clone).not.toBe(obj);
    });

    it('should clone nested objects', () => {
      const obj = { a: { b: { c: 1 } } };
      const clone = deepClone(obj);

      expect(clone).toEqual(obj);
      expect(clone.a).not.toBe(obj.a);
      expect(clone.a.b).not.toBe(obj.a.b);
    });

    it('should clone arrays', () => {
      const arr = [1, 2, [3, 4]];
      const clone = deepClone(arr);

      expect(clone).toEqual(arr);
      expect(clone).not.toBe(arr);
      expect(clone[2]).not.toBe(arr[2]);
    });

    it('should clone Date objects', () => {
      const date = new Date();
      const clone = deepClone(date);

      expect(clone.getTime()).toBe(date.getTime());
      expect(clone).not.toBe(date);
    });

    it('should handle null and undefined', () => {
      expect(deepClone(null)).toBe(null);
      expect(deepClone(undefined)).toBe(undefined);
    });

    it('should handle primitives', () => {
      expect(deepClone(42)).toBe(42);
      expect(deepClone('string')).toBe('string');
      expect(deepClone(true)).toBe(true);
    });
  });

  describe('mergeDeep', () => {
    it('should merge simple objects', () => {
      const obj1 = { a: 1 };
      const obj2 = { b: 2 };
      const result = mergeDeep(obj1, obj2);

      expect(result).toEqual({ a: 1, b: 2 });
    });

    it('should merge nested objects', () => {
      const obj1 = { a: { b: 1 } };
      const obj2 = { a: { c: 2 } };
      const result = mergeDeep(obj1, obj2);

      expect(result).toEqual({ a: { b: 1, c: 2 } });
    });

    it('should override values', () => {
      const obj1 = { a: 1 };
      const obj2 = { a: 2 };
      const result = mergeDeep(obj1, obj2);

      expect(result).toEqual({ a: 2 });
    });

    it('should handle multiple objects', () => {
      const result = mergeDeep({ a: 1 }, { b: 2 }, { c: 3 });
      expect(result).toEqual({ a: 1, b: 2, c: 3 });
    });

    it('should handle null/undefined values', () => {
      const result = mergeDeep({ a: 1 }, null as any, { b: 2 });
      expect(result).toEqual({ a: 1, b: 2 });
    });
  });

  describe('isFunction', () => {
    it('should return true for functions', () => {
      expect(isFunction(() => {})).toBe(true);
      expect(isFunction(function() {})).toBe(true);
      expect(isFunction(async () => {})).toBe(true);
    });

    it('should return false for non-functions', () => {
      expect(isFunction(null)).toBe(false);
      expect(isFunction(undefined)).toBe(false);
      expect(isFunction(42)).toBe(false);
      expect(isFunction('string')).toBe(false);
      expect(isFunction({})).toBe(false);
      expect(isFunction([])).toBe(false);
    });
  });

  describe('isObject', () => {
    it('should return true for plain objects', () => {
      expect(isObject({})).toBe(true);
      expect(isObject({ a: 1 })).toBe(true);
    });

    it('should return false for arrays', () => {
      expect(isObject([])).toBe(false);
      expect(isObject([1, 2, 3])).toBe(false);
    });

    it('should return false for null', () => {
      expect(isObject(null)).toBe(false);
    });

    it('should return false for primitives', () => {
      expect(isObject(42)).toBe(false);
      expect(isObject('string')).toBe(false);
      expect(isObject(true)).toBe(false);
      expect(isObject(undefined)).toBe(false);
    });
  });

  describe('isEmpty', () => {
    it('should return true for empty values', () => {
      expect(isEmpty(null)).toBe(true);
      expect(isEmpty(undefined)).toBe(true);
      expect(isEmpty('')).toBe(true);
      expect(isEmpty([])).toBe(true);
      expect(isEmpty({})).toBe(true);
    });

    it('should return false for non-empty values', () => {
      expect(isEmpty('hello')).toBe(false);
      expect(isEmpty([1])).toBe(false);
      expect(isEmpty({ a: 1 })).toBe(false);
      expect(isEmpty(0)).toBe(false);
      expect(isEmpty(false)).toBe(false);
    });
  });

  describe('pick', () => {
    it('should pick specified keys', () => {
      const obj = { a: 1, b: 2, c: 3 };
      const result = pick(obj, ['a', 'c']);

      expect(result).toEqual({ a: 1, c: 3 });
    });

    it('should handle missing keys', () => {
      const obj = { a: 1 };
      const result = pick(obj, ['a', 'b' as any]);

      expect(result).toEqual({ a: 1 });
    });

    it('should return empty object for empty keys', () => {
      const obj = { a: 1, b: 2 };
      const result = pick(obj, []);

      expect(result).toEqual({});
    });
  });

  describe('omit', () => {
    it('should omit specified keys', () => {
      const obj = { a: 1, b: 2, c: 3 };
      const result = omit(obj, ['b']);

      expect(result).toEqual({ a: 1, c: 3 });
    });

    it('should handle missing keys', () => {
      const obj = { a: 1 };
      const result = omit(obj, ['b' as any]);

      expect(result).toEqual({ a: 1 });
    });

    it('should return copy for empty keys', () => {
      const obj = { a: 1, b: 2 };
      const result = omit(obj, []);

      expect(result).toEqual({ a: 1, b: 2 });
      expect(result).not.toBe(obj);
    });
  });

  describe('waitFor', () => {
    it('should resolve when condition is met', async () => {
      let ready = false;
      setTimeout(() => { ready = true; }, 50);

      await expect(waitFor(() => ready, 10, 1000)).resolves.toBeUndefined();
    });

    it('should reject on timeout', async () => {
      await expect(waitFor(() => false, 10, 50)).rejects.toThrow('Timeout');
    });

    it('should check condition immediately', async () => {
      await expect(waitFor(() => true, 10, 100)).resolves.toBeUndefined();
    });
  });

  describe('groupBy', () => {
    it('should group items by key', () => {
      const items = [
        { type: 'a', value: 1 },
        { type: 'b', value: 2 },
        { type: 'a', value: 3 },
      ];
      const result = groupBy(items, item => item.type);

      expect(result.a).toEqual([
        { type: 'a', value: 1 },
        { type: 'a', value: 3 },
      ]);
      expect(result.b).toEqual([{ type: 'b', value: 2 }]);
    });

    it('should handle empty array', () => {
      const result = groupBy([], () => 'key');
      expect(result).toEqual({});
    });
  });

  describe('clamp', () => {
    it('should clamp values within range', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-5, 0, 10)).toBe(0);
      expect(clamp(15, 0, 10)).toBe(10);
    });

    it('should handle boundary values', () => {
      expect(clamp(0, 0, 10)).toBe(0);
      expect(clamp(10, 0, 10)).toBe(10);
    });
  });

  describe('round', () => {
    it('should round to specified decimal places', () => {
      expect(round(1.234, 2)).toBe(1.23);
      expect(round(1.235, 2)).toBe(1.24);
      expect(round(1.5, 0)).toBe(2);
    });

    it('should default to 0 decimal places', () => {
      expect(round(1.5)).toBe(2);
      expect(round(1.4)).toBe(1);
    });

    it('should handle negative numbers', () => {
      expect(round(-1.234, 2)).toBe(-1.23);
      expect(round(-1.5, 0)).toBe(-1);
    });
  });
});
