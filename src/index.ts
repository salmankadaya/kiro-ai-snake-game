/**
 * Main entry point for the AI Snake Game
 * Exports all core types and classes
 */

// Export core types
export * from './types/core';

// Export engine classes
export { GameEngine, GameBoard, CollisionDetector } from './engine/GameEngine';
export { Snake } from './engine/Snake';

// Export input handling
export { InputHandler } from './input/InputHandler';

// Export game controller and main game
export { GameController, GameControllerState } from './game/GameController';
export { AISnakeGame } from './game/AISnakeGame';

// Export AI classes
export { PatternLearningEngine } from './ai/PatternLearningEngine';
export { AISnakeController } from './ai/AISnakeController';
export { ContentGenerator } from './ai/ContentGenerator';
export { DifficultyScaler } from './ai/DifficultyScaler';
export { AdvancedAIFeatures } from './ai/AdvancedAIFeatures';

// Export rendering classes
export { GameRenderer } from './rendering/GameRenderer';

// Export data management classes
export { ConfigManager } from './data/ConfigManager';
export type { AIConfig, GameConfig, DifficultyConfig, AppConfig } from './data/ConfigManager';
export { StatisticsTracker } from './data/StatisticsTracker';
export { SaveManager } from './data/SaveManager';