/**
 * Basic functionality tests to verify core game systems work together
 */

import { GameEngine, GameBoard, CollisionDetector } from '../engine/GameEngine';
import { Snake } from '../engine/Snake';
import { GameController, GameControllerState } from '../game/GameController';
import { ConfigManager } from '../data/ConfigManager';
import { Direction } from '../types/core';

describe('Basic Game Functionality', () => {
  describe('GameEngine', () => {
    let gameEngine: GameEngine;

    beforeEach(() => {
      gameEngine = new GameEngine(20, 15);
    });

    afterEach(() => {
      gameEngine.stopGame();
    });

    it('should initialize with correct default state', () => {
      const gameState = gameEngine.getGameState();
      
      expect(gameState.playerSnake.segments).toHaveLength(1);
      expect(gameState.aiSnake.segments).toHaveLength(1);
      expect(gameState.food).toHaveLength(1);
      expect(gameState.score).toBe(0);
      expect(gameState.isGameActive).toBe(false);
    });

    it('should start and stop game correctly', () => {
      gameEngine.startGame();
      expect(gameEngine.getGameState().isGameActive).toBe(true);
      
      gameEngine.stopGame();
      expect(gameEngine.getGameState().isGameActive).toBe(false);
    });

    it('should change player direction correctly', () => {
      const initialDirection = gameEngine.getGameState().playerSnake.direction;
      gameEngine.changePlayerDirection(Direction.UP);
      
      const newDirection = gameEngine.getGameState().playerSnake.direction;
      expect(newDirection).toBe(Direction.UP);
      expect(newDirection).not.toBe(initialDirection);
    });
  });

  describe('Snake', () => {
    let snake: Snake;

    beforeEach(() => {
      snake = new Snake('test', { x: 5, y: 5 }, Direction.RIGHT);
    });

    it('should initialize correctly', () => {
      expect(snake.id).toBe('test');
      expect(snake.segments).toHaveLength(1);
      expect(snake.direction).toBe(Direction.RIGHT);
      expect(snake.length).toBe(1);
    });

    it('should move correctly', () => {
      const initialHead = snake.getHead();
      snake.move();
      const newHead = snake.getHead();
      
      expect(newHead.x).toBe(initialHead.x + 1);
      expect(newHead.y).toBe(initialHead.y);
    });

    it('should grow correctly', () => {
      const initialLength = snake.length;
      snake.grow();
      
      expect(snake.length).toBe(initialLength + 1);
    });

    it('should change direction correctly', () => {
      const result = snake.changeDirection(Direction.UP);
      
      expect(result).toBe(true);
      expect(snake.direction).toBe(Direction.UP);
    });

    it('should prevent 180-degree turns', () => {
      snake.direction = Direction.RIGHT;
      const result = snake.changeDirection(Direction.LEFT);
      
      expect(result).toBe(false);
      expect(snake.direction).toBe(Direction.RIGHT);
    });
  });

  describe('GameBoard', () => {
    let gameBoard: GameBoard;

    beforeEach(() => {
      gameBoard = new GameBoard(20, 15);
    });

    it('should validate positions correctly', () => {
      expect(gameBoard.isValidPosition({ x: 0, y: 0 })).toBe(true);
      expect(gameBoard.isValidPosition({ x: 19, y: 14 })).toBe(true);
      expect(gameBoard.isValidPosition({ x: -1, y: 0 })).toBe(false);
      expect(gameBoard.isValidPosition({ x: 20, y: 15 })).toBe(false);
    });

    it('should generate valid random positions', () => {
      const snakes = [
        new Snake('test1', { x: 5, y: 5 }, Direction.RIGHT),
        new Snake('test2', { x: 10, y: 10 }, Direction.LEFT)
      ];
      
      const position = gameBoard.getRandomValidPosition(snakes);
      
      expect(gameBoard.isValidPosition(position)).toBe(true);
    });
  });

  describe('CollisionDetector', () => {
    let gameBoard: GameBoard;
    let collisionDetector: CollisionDetector;

    beforeEach(() => {
      gameBoard = new GameBoard(20, 15);
      collisionDetector = new CollisionDetector(gameBoard);
    });

    it('should detect wall collisions', () => {
      const snake = new Snake('test', { x: -1, y: 5 }, Direction.LEFT);
      
      expect(collisionDetector.checkWallCollision(snake)).toBe(true);
    });

    it('should detect self collisions', () => {
      const snake = new Snake('test', { x: 5, y: 5 }, Direction.RIGHT);
      snake.segments = [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
        { x: 4, y: 5 } // This creates a self-collision
      ];
      
      expect(collisionDetector.checkSelfCollision(snake)).toBe(true);
    });

    it('should detect snake-to-snake collisions', () => {
      const snake1 = new Snake('test1', { x: 5, y: 5 }, Direction.RIGHT);
      const snake2 = new Snake('test2', { x: 5, y: 5 }, Direction.LEFT);
      
      expect(collisionDetector.checkSnakeCollision(snake1, snake2)).toBe(true);
    });
  });

  describe('GameController', () => {
    let gameController: GameController;

    beforeEach(() => {
      gameController = new GameController(20, 15);
    });

    afterEach(() => {
      gameController.destroy();
    });

    it('should initialize in menu state', () => {
      expect(gameController.getCurrentState()).toBe(GameControllerState.MENU);
    });

    it('should transition to playing state when starting game', () => {
      gameController.startNewGame();
      expect(gameController.getCurrentState()).toBe(GameControllerState.PLAYING);
    });

    it('should pause and resume correctly', () => {
      gameController.startNewGame();
      gameController.pauseGame();
      
      expect(gameController.getCurrentState()).toBe(GameControllerState.PAUSED);
      
      gameController.resumeGame();
      expect(gameController.getCurrentState()).toBe(GameControllerState.PLAYING);
    });
  });

  describe('ConfigManager', () => {
    let configManager: ConfigManager;

    beforeEach(() => {
      configManager = new ConfigManager();
    });

    afterEach(() => {
      configManager.destroy();
    });

    it('should initialize with default configuration', () => {
      const config = configManager.getConfig();
      
      expect(config.ai.learningRate).toBe(0.1);
      expect(config.game.boardWidth).toBe(40);
      expect(config.difficulty.minDifficulty).toBe(0.1);
    });

    it('should validate configuration parameters', () => {
      expect(configManager.validateCurrentConfig()).toBe(true);
    });

    it('should update AI configuration', () => {
      configManager.updateAIConfig({ learningRate: 0.2 });
      
      const aiConfig = configManager.getAIConfig();
      expect(aiConfig.learningRate).toBe(0.2);
    });

    it('should reject invalid configuration values', () => {
      const initialLearningRate = configManager.getAIConfig().learningRate;
      
      // Try to set an invalid value (outside valid range)
      configManager.updateAIConfig({ learningRate: 5.0 });
      
      // Should keep the original value
      const finalLearningRate = configManager.getAIConfig().learningRate;
      expect(finalLearningRate).toBe(initialLearningRate);
    });
  });

  describe('Integration Tests', () => {
    it('should integrate GameEngine with GameController', () => {
      const gameController = new GameController(20, 15);
      const gameEngine = gameController.getGameEngine();
      
      gameController.startNewGame();
      
      const gameState = gameEngine.getGameState();
      expect(gameState.isGameActive).toBe(true);
      expect(gameController.isGameActive()).toBe(true);
      
      gameController.destroy();
    });

    it('should integrate ConfigManager with game systems', async () => {
      const configManager = new ConfigManager();
      await configManager.loadConfig();
      
      const gameConfig = configManager.getGameConfig();
      const gameController = new GameController(gameConfig.boardWidth, gameConfig.boardHeight);
      
      expect(gameController).toBeDefined();
      
      configManager.destroy();
      gameController.destroy();
    });
  });
});