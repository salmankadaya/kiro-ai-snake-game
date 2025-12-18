/**
 * Test setup and utilities for property-based testing
 */

import * as fc from 'fast-check';
import { Position, Direction, Snake } from '../types/core';

/**
 * Arbitrary generator for Position objects
 */
export const arbitraryPosition = (): fc.Arbitrary<Position> =>
  fc.record({
    x: fc.integer({ min: 0, max: 50 }),
    y: fc.integer({ min: 0, max: 50 })
  });

/**
 * Arbitrary generator for Direction enum values
 */
export const arbitraryDirection = (): fc.Arbitrary<Direction> =>
  fc.constantFrom(Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT);

/**
 * Arbitrary generator for Snake objects
 */
export const arbitrarySnake = (): fc.Arbitrary<Snake> =>
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 20 }),
    segments: fc.array(arbitraryPosition(), { minLength: 1, maxLength: 10 }),
    direction: arbitraryDirection(),
    length: fc.integer({ min: 1, max: 10 }),
    isAI: fc.boolean(),
    color: fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => `#${hex}`)
  });

/**
 * Configuration for property-based tests
 */
export const propertyTestConfig = {
  numRuns: 100,
  timeout: 5000
};