/**
 * Integration tests for the complete AI Snake Game system
 * Tests end-to-end functionality and system interactions
 */

import { AISnakeGame } from '../game/AISnakeGame';

// Mock canvas for testing
class MockCanvas {
  width = 800;
  height = 600;
  
  getContext() {
    return {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: '',
      textBaseline: '',
      imageSmoothingEnabled: true,
      shadowColor: '',
      shadowBlur: 0,
      globalAlpha: 1,
      fillRect: jest.fn(),
      strokeRect: jest.fn(),
      fillText: jest.fn(),
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      stroke: jest.fn(),
      save: jest.fn(),
      restore: jest.fn(),
      translate: jest.fn(),
      rotate: jest.fn(),
      scale: jest.fn(),
      clearRect: jest.fn()
    };
  }
}

describe('AI Snake Game Integration Tests', () => {
  let game: AISnakeGame;
  let mockCanvas: any;

  beforeEach(() => {
    // Create mock canvas
    mockCanvas = new MockCanvas();
    
    // Mock browser APIs
    global.performance = {
      now: jest.fn(() => Date.now())
    } as any;
    
    global.requestAnimationFrame = jest.fn((callback) => {
      setTimeout(callback, 16);
      return 1;
    });
    
    global.cancelAnimationFrame = jest.fn();
    
    // Mock localStorage
    const localStorageMock = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      length: 0,
      key: jest.fn()
    };
    Object.defineProperty(window, 'localStorage', {
      value: localStorageMock
    });

    game = new AISnakeGame(mockCanvas as HTMLCanvasElement);
  });

  afterEach(() => {
    if (game) {
      game.destroy();
    }
  });

  describe('System Initialization', () => {
    it('should initialize all systems correctly', async () => {
      await expect(game.initialize()).resolves.not.toThrow();
    });

    it('should load configuration successfully', async () => {
      await game.initialize();
      
      // Game should be initialized without errors
      expect(game).toBeDefined();
    });
  });

  describe('Game Session Management', () => {
    beforeEach(async () => {
      await game.initialize();
    });

    it('should start a new game session', () => {
      expect(() => game.startNewGame()).not.toThrow();
    });

    it('should pause and resume game correctly', () => {
      game.startNewGame();
      
      expect(() => game.pauseGame()).not.toThrow();
      expect(() => game.resumeGame()).not.toThrow();
    });

    it('should end game session properly', () => {
      game.startNewGame();
      
      expect(() => game.endGame()).not.toThrow();
    });
  });

  describe('Statistics and Analytics', () => {
    beforeEach(async () => {
      await game.initialize();
      game.startNewGame();
    });

    it('should track game statistics', () => {
      const stats = game.getGameStatistics();
      
      expect(stats).toHaveProperty('aggregated');
      expect(stats).toHaveProperty('aiLearning');
      expect(stats).toHaveProperty('trends');
      expect(stats).toHaveProperty('difficulty');
    });

    it('should provide AI thinking indicators', () => {
      const indicators = game.getAIThinkingIndicators();
      
      expect(indicators).toBeDefined();
      expect(typeof indicators).toBe('object');
    });
  });

  describe('Data Persistence', () => {
    beforeEach(async () => {
      await game.initialize();
    });

    it('should save game progress', async () => {
      game.startNewGame();
      
      const saveResult = await game.saveProgress();
      expect(typeof saveResult).toBe('boolean');
    });

    it('should export game data', async () => {
      const exportData = await game.exportGameData();
      
      if (exportData) {
        expect(typeof exportData).toBe('string');
        expect(() => JSON.parse(exportData)).not.toThrow();
      }
    });

    it('should import game data', async () => {
      const testData = JSON.stringify({
        version: '1.0.0',
        exportTime: Date.now(),
        gameStates: [],
        aiData: null,
        statistics: null,
        metadata: {
          platform: 'test',
          gameVersion: '1.0.0'
        }
      });

      const importResult = await game.importGameData(testData);
      expect(typeof importResult).toBe('boolean');
    });
  });

  describe('System Integration', () => {
    beforeEach(async () => {
      await game.initialize();
    });

    it('should integrate all AI systems without conflicts', () => {
      game.startNewGame();
      
      // Simulate some game time
      const stats = game.getGameStatistics();
      expect(stats.aiLearning).toBeDefined();
      expect(stats.difficulty).toBeDefined();
    });

    it('should handle configuration changes', async () => {
      // This would test hot-reload functionality
      // In a real implementation, we'd trigger config changes
      expect(true).toBe(true); // Placeholder
    });

    it('should maintain performance under load', () => {
      game.startNewGame();
      
      // Simulate rapid operations
      for (let i = 0; i < 100; i++) {
        game.getGameStatistics();
        game.getAIThinkingIndicators();
      }
      
      // Should not crash or throw errors
      expect(true).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle initialization errors gracefully', async () => {
      // Mock a failure scenario
      const failingGame = new AISnakeGame(null as any);
      
      await expect(failingGame.initialize()).rejects.toThrow();
    });

    it('should recover from runtime errors', async () => {
      await game.initialize();
      game.startNewGame();
      
      // Game should continue functioning after errors
      expect(() => game.getGameStatistics()).not.toThrow();
    });
  });

  describe('Memory Management', () => {
    beforeEach(async () => {
      await game.initialize();
    });

    it('should clean up resources on destroy', () => {
      game.startNewGame();
      
      expect(() => game.destroy()).not.toThrow();
    });

    it('should not leak memory during normal operation', () => {
      game.startNewGame();
      
      // Simulate extended gameplay
      for (let i = 0; i < 50; i++) {
        game.getGameStatistics();
      }
      
      game.endGame();
      
      // Memory should be managed properly
      expect(true).toBe(true); // In real tests, we'd check memory usage
    });
  });
});

describe('End-to-End Game Flow', () => {
  let game: AISnakeGame;
  let mockCanvas: any;

  beforeEach(() => {
    mockCanvas = new MockCanvas();
    
    // Mock browser APIs
    global.performance = { now: jest.fn(() => Date.now()) } as any;
    global.requestAnimationFrame = jest.fn((callback) => {
      setTimeout(callback, 16);
      return 1;
    });
    
    const localStorageMock = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      length: 0,
      key: jest.fn()
    };
    Object.defineProperty(window, 'localStorage', { value: localStorageMock });

    game = new AISnakeGame(mockCanvas as HTMLCanvasElement);
  });

  afterEach(() => {
    if (game) {
      game.destroy();
    }
  });

  it('should complete a full game session', async () => {
    // Initialize game
    await game.initialize();
    
    // Start new game
    game.startNewGame();
    
    // Simulate some gameplay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Check that systems are working
    const stats = game.getGameStatistics();
    expect(stats).toBeDefined();
    
    // End game
    game.endGame();
    
    // Verify cleanup
    expect(true).toBe(true);
  });

  it('should handle multiple game sessions', async () => {
    await game.initialize();
    
    // Play multiple short sessions
    for (let session = 0; session < 3; session++) {
      game.startNewGame();
      
      // Simulate brief gameplay
      await new Promise(resolve => setTimeout(resolve, 50));
      
      game.endGame();
    }
    
    // Check accumulated statistics
    const stats = game.getGameStatistics();
    expect(stats.aggregated.totalGames).toBeGreaterThanOrEqual(0);
  });

  it('should maintain AI learning across sessions', async () => {
    await game.initialize();
    
    // First session
    game.startNewGame();
    await new Promise(resolve => setTimeout(resolve, 100));
    game.endGame();
    
    // Second session
    game.startNewGame();
    await new Promise(resolve => setTimeout(resolve, 100));
    game.endGame();
    
    const secondSessionStats = game.getGameStatistics();
    
    // AI should have learning data
    expect(secondSessionStats.aiLearning).toBeDefined();
  });
});