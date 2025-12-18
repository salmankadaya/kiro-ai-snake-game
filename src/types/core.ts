/**
 * Core type definitions for the AI Snake Game
 * These interfaces define the fundamental data structures used throughout the game
 */

/**
 * Represents a position on the game board
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Enumeration of possible movement directions
 */
export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT'
}

/**
 * Represents a snake entity (player or AI controlled)
 */
export interface Snake {
  id: string;
  segments: Position[];
  direction: Direction;
  length: number;
  isAI: boolean;
  color: string;
}

/**
 * Types of obstacles that can appear on the game board
 */
export enum ObstacleType {
  WALL = 'WALL',
  TEMPORARY_BARRIER = 'TEMPORARY_BARRIER',
  MOVING_OBSTACLE = 'MOVING_OBSTACLE'
}

/**
 * Represents an obstacle on the game board
 */
export interface Obstacle {
  position: Position;
  type: ObstacleType;
  duration: number;
  aiGenerated: boolean;
}

/**
 * Types of power-ups available in the game
 */
export enum PowerUpType {
  SPEED_BOOST = 'SPEED_BOOST',
  SLOW_OPPONENT = 'SLOW_OPPONENT',
  EXTRA_FOOD = 'EXTRA_FOOD',
  SHIELD = 'SHIELD',
  CONFUSION = 'CONFUSION'
}

/**
 * Represents the effect a power-up has on gameplay
 */
export interface GameEffect {
  type: string;
  duration: number;
  magnitude: number;
}

/**
 * Represents a power-up item on the game board
 */
export interface PowerUp {
  position: Position;
  type: PowerUpType;
  effect: GameEffect;
  targetPlayer: 'HUMAN' | 'AI' | 'BOTH';
}

/**
 * Complete game state containing all game entities and metadata
 */
export interface GameState {
  playerSnake: Snake;
  aiSnake: Snake;
  food: Position[];
  obstacles: Obstacle[];
  powerUps: PowerUp[];
  score: number;
  gameTime: number;
  isGameActive: boolean;
}

/**
 * Outcome types for AI learning
 */
export enum OutcomeType {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  NEUTRAL = 'NEUTRAL'
}

/**
 * Strategy types for AI decision making
 */
export enum StrategyType {
  AGGRESSIVE = 'AGGRESSIVE',
  DEFENSIVE = 'DEFENSIVE',
  OPPORTUNISTIC = 'OPPORTUNISTIC',
  MIMICKING = 'MIMICKING'
}

/**
 * Snapshot of game state for AI learning
 */
export interface GameStateSnapshot {
  playerPosition: Position;
  aiPosition: Position;
  foodPositions: Position[];
  obstaclePositions: Position[];
  timestamp: number;
}

/**
 * Represents a decision point for AI learning
 */
export interface DecisionPoint {
  gameState: GameStateSnapshot;
  playerChoice: Direction;
  outcome: OutcomeType;
  timestamp: number;
}

/**
 * Player behavior patterns for AI learning
 */
export interface PlayerPattern {
  movementSequences: Direction[][];
  decisionPoints: DecisionPoint[];
  reactionTimes: number[];
  preferredStrategies: StrategyType[];
  skillLevel: number;
}

/**
 * AI model containing learned patterns and weights
 */
export interface AIModel {
  patterns: PlayerPattern;
  weights: number[];
  confidence: number;
  adaptationRate: number;
}