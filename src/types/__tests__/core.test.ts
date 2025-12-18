/**
 * Tests for core type definitions and interfaces
 */

import { Direction, Position, Snake, GameState, ObstacleType, PowerUpType } from '../core';

describe('Core Types', () => {
  describe('Direction enum', () => {
    it('should have all required direction values', () => {
      expect(Direction.UP).toBe('UP');
      expect(Direction.DOWN).toBe('DOWN');
      expect(Direction.LEFT).toBe('LEFT');
      expect(Direction.RIGHT).toBe('RIGHT');
    });
  });

  describe('Position interface', () => {
    it('should create valid position objects', () => {
      const position: Position = { x: 10, y: 20 };
      expect(position.x).toBe(10);
      expect(position.y).toBe(20);
    });
  });

  describe('Snake interface', () => {
    it('should create valid snake objects', () => {
      const snake: Snake = {
        id: 'player-snake',
        segments: [{ x: 5, y: 5 }, { x: 4, y: 5 }],
        direction: Direction.RIGHT,
        length: 2,
        isAI: false,
        color: '#00FF00'
      };

      expect(snake.id).toBe('player-snake');
      expect(snake.segments).toHaveLength(2);
      expect(snake.direction).toBe(Direction.RIGHT);
      expect(snake.length).toBe(2);
      expect(snake.isAI).toBe(false);
      expect(snake.color).toBe('#00FF00');
    });
  });

  describe('GameState interface', () => {
    it('should create valid game state objects', () => {
      const playerSnake: Snake = {
        id: 'player',
        segments: [{ x: 5, y: 5 }],
        direction: Direction.RIGHT,
        length: 1,
        isAI: false,
        color: '#00FF00'
      };

      const aiSnake: Snake = {
        id: 'ai',
        segments: [{ x: 10, y: 10 }],
        direction: Direction.LEFT,
        length: 1,
        isAI: true,
        color: '#FF0000'
      };

      const gameState: GameState = {
        playerSnake,
        aiSnake,
        food: [{ x: 15, y: 15 }],
        obstacles: [],
        powerUps: [],
        score: 0,
        gameTime: 0,
        isGameActive: true
      };

      expect(gameState.playerSnake.id).toBe('player');
      expect(gameState.aiSnake.id).toBe('ai');
      expect(gameState.food).toHaveLength(1);
      expect(gameState.isGameActive).toBe(true);
    });
  });

  describe('Enum types', () => {
    it('should have correct ObstacleType values', () => {
      expect(ObstacleType.WALL).toBe('WALL');
      expect(ObstacleType.TEMPORARY_BARRIER).toBe('TEMPORARY_BARRIER');
      expect(ObstacleType.MOVING_OBSTACLE).toBe('MOVING_OBSTACLE');
    });

    it('should have correct PowerUpType values', () => {
      expect(PowerUpType.SPEED_BOOST).toBe('SPEED_BOOST');
      expect(PowerUpType.SLOW_OPPONENT).toBe('SLOW_OPPONENT');
      expect(PowerUpType.EXTRA_FOOD).toBe('EXTRA_FOOD');
      expect(PowerUpType.SHIELD).toBe('SHIELD');
      expect(PowerUpType.CONFUSION).toBe('CONFUSION');
    });
  });
});