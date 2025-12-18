import { Direction, Position, GameState, Snake, StrategyType } from '../types/core';
import { PatternLearningEngine } from './PatternLearningEngine';
import { GameBoard, CollisionDetector } from '../engine/GameEngine';

/**
 * Decision context for AI pathfinding and strategy
 */
interface DecisionContext {
  currentPosition: Position;
  targetPosition: Position;
  obstacles: Position[];
  playerSnake: Snake;
  aiSnake: Snake;
  gameBoard: GameBoard;
  urgency: number; // 0-1, how urgent the decision is
}

/**
 * AI Snake controller that provides autonomous movement using learned patterns
 * Combines pathfinding, obstacle avoidance, and strategic decision-making
 */
export class AISnakeController {
  private patternLearningEngine: PatternLearningEngine;
  private gameBoard: GameBoard;
  private collisionDetector: CollisionDetector;
  private currentStrategy: StrategyType;
  private decisionTimeout: number;
  private explorationRate: number;
  private lastDecisionTime: number = 0;
  
  // Visual indicators for AI thinking
  private thinkingIndicators: {
    isThinking: boolean;
    currentThought: string;
    confidence: number;
    alternativeOptions: Direction[];
  };

  constructor(
    gameBoard: GameBoard,
    patternLearningEngine: PatternLearningEngine,
    decisionTimeout: number = 100,
    explorationRate: number = 0.2
  ) {
    this.gameBoard = gameBoard;
    this.patternLearningEngine = patternLearningEngine;
    this.collisionDetector = new CollisionDetector(gameBoard);
    this.currentStrategy = StrategyType.OPPORTUNISTIC;
    this.decisionTimeout = decisionTimeout;
    this.explorationRate = explorationRate;
    
    this.thinkingIndicators = {
      isThinking: false,
      currentThought: '',
      confidence: 0,
      alternativeOptions: []
    };
  }

  /**
   * Make a movement decision for the AI snake
   */
  public makeDecision(gameState: GameState): Direction {
    const startTime = performance.now();
    this.thinkingIndicators.isThinking = true;
    
    try {
      // Get current AI snake state
      const aiSnake = gameState.aiSnake;
      const currentHead = aiSnake.segments[0];
      if (!currentHead) {
        return Direction.UP; // Fallback
      }

      // Create decision context
      const context = this.createDecisionContext(gameState);
      
      // Update strategy based on game state
      this.updateStrategy(gameState);
      
      // Get possible moves
      const possibleMoves = this.getPossibleMoves(aiSnake, gameState);
      this.thinkingIndicators.alternativeOptions = possibleMoves;
      
      if (possibleMoves.length === 0) {
        this.thinkingIndicators.currentThought = 'No safe moves available!';
        return aiSnake.direction; // Keep current direction as last resort
      }

      // Choose best move based on strategy and learned patterns
      const bestMove = this.chooseBestMove(context, possibleMoves, gameState);
      
      // Update thinking indicators
      this.updateThinkingIndicators(bestMove, possibleMoves, context);
      
      this.lastDecisionTime = performance.now() - startTime;
      return bestMove;
      
    } finally {
      this.thinkingIndicators.isThinking = false;
    }
  }

  /**
   * Create decision context from current game state
   */
  private createDecisionContext(gameState: GameState): DecisionContext {
    const aiHead = gameState.aiSnake.segments[0];
    if (!aiHead) throw new Error('AI snake has no head');
    
    // Find nearest food as primary target
    let targetPosition = gameState.food[0] || aiHead;
    let minDistance = Infinity;
    
    for (const food of gameState.food) {
      const distance = this.calculateDistance(aiHead, food);
      if (distance < minDistance) {
        minDistance = distance;
        targetPosition = food;
      }
    }

    // Collect all obstacles (walls, snake segments, obstacles)
    const obstacles: Position[] = [];
    
    // Add player snake segments as obstacles
    obstacles.push(...gameState.playerSnake.segments);
    
    // Add AI snake body (excluding head) as obstacles
    obstacles.push(...gameState.aiSnake.segments.slice(1));
    
    // Add game obstacles
    obstacles.push(...gameState.obstacles.map(obs => obs.position));
    
    // Calculate urgency based on proximity to danger
    const urgency = this.calculateUrgency(gameState);

    return {
      currentPosition: aiHead,
      targetPosition,
      obstacles,
      playerSnake: gameState.playerSnake,
      aiSnake: gameState.aiSnake,
      gameBoard: this.gameBoard,
      urgency
    };
  }

  /**
   * Update AI strategy based on current game state and learned patterns
   */
  private updateStrategy(gameState: GameState): void {
    const learningStats = this.patternLearningEngine.getLearningStats();
    const playerSkill = learningStats.skillLevel;
    const aiLength = gameState.aiSnake.length;
    const playerLength = gameState.playerSnake.length;
    
    // Adapt strategy based on player skill and game state
    if (playerSkill > 0.7 && aiLength < playerLength) {
      this.currentStrategy = StrategyType.AGGRESSIVE;
    } else if (playerSkill < 0.3 || aiLength > playerLength * 1.5) {
      this.currentStrategy = StrategyType.DEFENSIVE;
    } else if (learningStats.preferredStrategy) {
      // Mirror player's preferred strategy
      this.currentStrategy = learningStats.preferredStrategy;
    } else {
      this.currentStrategy = StrategyType.OPPORTUNISTIC;
    }
  }

  /**
   * Get all possible safe moves for the AI snake
   */
  private getPossibleMoves(aiSnake: Snake, gameState: GameState): Direction[] {
    const possibleMoves: Direction[] = [];
    const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    
    for (const direction of directions) {
      // Don't allow 180-degree turns
      if (this.isOppositeDirection(aiSnake.direction, direction)) {
        continue;
      }
      
      // Check if move is safe
      if (this.isSafeMove(aiSnake, direction, gameState)) {
        possibleMoves.push(direction);
      }
    }
    
    return possibleMoves;
  }

  /**
   * Check if a move is safe (won't cause immediate collision)
   */
  private isSafeMove(aiSnake: Snake, direction: Direction, gameState: GameState): boolean {
    const head = aiSnake.segments[0];
    if (!head) return false;
    
    const nextPosition = this.getNextPosition(head, direction);
    
    // Check wall collision
    if (!this.gameBoard.isValidPosition(nextPosition)) {
      return false;
    }
    
    // Check collision with player snake
    if (this.positionInSnake(nextPosition, gameState.playerSnake)) {
      return false;
    }
    
    // Check collision with AI snake body
    for (let i = 1; i < aiSnake.segments.length; i++) {
      if (this.positionsEqual(nextPosition, aiSnake.segments[i])) {
        return false;
      }
    }
    
    // Check collision with obstacles
    for (const obstacle of gameState.obstacles) {
      if (this.positionsEqual(nextPosition, obstacle.position)) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Choose the best move from possible moves using strategy and patterns
   */
  private chooseBestMove(
    context: DecisionContext, 
    possibleMoves: Direction[], 
    gameState: GameState
  ): Direction {
    let bestMove = possibleMoves[0];
    let bestScore = -Infinity;
    
    for (const move of possibleMoves) {
      let score = 0;
      
      // Base score from pathfinding
      score += this.getPathfindingScore(context, move);
      
      // Strategy-specific scoring
      score += this.getStrategyScore(context, move, gameState);
      
      // Pattern-based scoring from learned behavior
      score += this.getPatternScore(context, move);
      
      // Safety scoring (avoid risky moves)
      score += this.getSafetyScore(context, move, gameState);
      
      // Add some randomness for exploration
      if (Math.random() < this.explorationRate) {
        score += Math.random() * 0.5;
      }
      
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    
    return bestMove;
  }

  /**
   * Calculate pathfinding score (distance to target)
   */
  private getPathfindingScore(context: DecisionContext, direction: Direction): number {
    const nextPos = this.getNextPosition(context.currentPosition, direction);
    const currentDistance = this.calculateDistance(context.currentPosition, context.targetPosition);
    const newDistance = this.calculateDistance(nextPos, context.targetPosition);
    
    // Prefer moves that get closer to target
    return (currentDistance - newDistance) * 2;
  }

  /**
   * Calculate strategy-specific score
   */
  private getStrategyScore(context: DecisionContext, direction: Direction, gameState: GameState): number {
    let score = 0;
    const nextPos = this.getNextPosition(context.currentPosition, direction);
    
    switch (this.currentStrategy) {
      case StrategyType.AGGRESSIVE:
        // Favor moves toward player or food
        const playerDistance = this.calculateDistance(nextPos, context.playerSnake.segments[0] || nextPos);
        score -= playerDistance * 0.1; // Negative because we want to get closer
        break;
        
      case StrategyType.DEFENSIVE:
        // Favor moves away from player and toward safe areas
        const safetyDistance = this.calculateDistance(nextPos, context.playerSnake.segments[0] || nextPos);
        score += safetyDistance * 0.1;
        break;
        
      case StrategyType.OPPORTUNISTIC:
        // Balance between food and safety
        const foodDistance = this.calculateDistance(nextPos, context.targetPosition);
        score -= foodDistance * 0.15;
        
        // Bonus for power-ups
        for (const powerUp of gameState.powerUps) {
          if (powerUp.targetPlayer === 'AI' || powerUp.targetPlayer === 'BOTH') {
            const powerUpDistance = this.calculateDistance(nextPos, powerUp.position);
            score -= powerUpDistance * 0.2;
          }
        }
        break;
        
      case StrategyType.MIMICKING:
        // Try to predict and counter player moves
        const predictedPlayerMove = this.patternLearningEngine.predictDirection({
          playerPosition: context.playerSnake.segments[0] || { x: 0, y: 0 },
          aiPosition: context.currentPosition,
          foodPositions: gameState.food,
          obstaclePositions: gameState.obstacles.map(obs => obs.position),
          timestamp: Date.now()
        });
        
        // Favor moves that counter predicted player move
        if (this.wouldCounterMove(direction, predictedPlayerMove, context)) {
          score += 1.0;
        }
        break;
    }
    
    return score;
  }

  /**
   * Get pattern-based score using learned player behavior
   */
  private getPatternScore(context: DecisionContext, direction: Direction): number {
    // Use pattern learning engine to predict what player might do
    const gameSnapshot = {
      playerPosition: context.playerSnake.segments[0] || { x: 0, y: 0 },
      aiPosition: context.currentPosition,
      foodPositions: [context.targetPosition],
      obstaclePositions: context.obstacles,
      timestamp: Date.now()
    };
    
    const predictedPlayerMove = this.patternLearningEngine.predictDirection(gameSnapshot);
    const aiModel = this.patternLearningEngine.getAIModel();
    
    // Score based on confidence in prediction
    let score = 0;
    if (aiModel.confidence > 0.5) {
      // If we're confident about player prediction, plan accordingly
      if (this.wouldCounterMove(direction, predictedPlayerMove, context)) {
        score += aiModel.confidence;
      }
    }
    
    return score;
  }

  /**
   * Calculate safety score to avoid risky moves
   */
  private getSafetyScore(context: DecisionContext, direction: Direction, gameState: GameState): number {
    const nextPos = this.getNextPosition(context.currentPosition, direction);
    let safetyScore = 0;
    
    // Check how many safe moves we'll have from the next position
    const futureSnake = { ...context.aiSnake };
    futureSnake.segments = [nextPos, ...futureSnake.segments.slice(0, -1)];
    
    const futureMoves = this.getPossibleMoves(futureSnake, gameState);
    safetyScore += futureMoves.length * 0.3; // More future options = safer
    
    // Penalty for getting too close to walls
    const wallDistances = [
      nextPos.x, // Distance to left wall
      nextPos.y, // Distance to top wall
      this.gameBoard.width - nextPos.x - 1, // Distance to right wall
      this.gameBoard.height - nextPos.y - 1 // Distance to bottom wall
    ];
    
    const minWallDistance = Math.min(...wallDistances);
    if (minWallDistance < 3) {
      safetyScore -= (3 - minWallDistance) * 0.5;
    }
    
    return safetyScore;
  }

  /**
   * Check if a move would counter the predicted player move
   */
  private wouldCounterMove(aiDirection: Direction, playerDirection: Direction, context: DecisionContext): boolean {
    const aiNextPos = this.getNextPosition(context.currentPosition, aiDirection);
    const playerHead = context.playerSnake.segments[0];
    if (!playerHead) return false;
    
    const playerNextPos = this.getNextPosition(playerHead, playerDirection);
    
    // Check if AI move would intercept player's path
    const interceptDistance = this.calculateDistance(aiNextPos, playerNextPos);
    return interceptDistance < 3; // Close enough to be considered a counter
  }

  /**
   * Calculate urgency based on proximity to danger
   */
  private calculateUrgency(gameState: GameState): number {
    const aiHead = gameState.aiSnake.segments[0];
    if (!aiHead) return 0;
    
    let urgency = 0;
    
    // Check distance to player snake
    const playerHead = gameState.playerSnake.segments[0];
    if (playerHead) {
      const playerDistance = this.calculateDistance(aiHead, playerHead);
      if (playerDistance < 5) {
        urgency += (5 - playerDistance) / 5;
      }
    }
    
    // Check distance to walls
    const wallDistances = [
      aiHead.x,
      aiHead.y,
      this.gameBoard.width - aiHead.x - 1,
      this.gameBoard.height - aiHead.y - 1
    ];
    
    const minWallDistance = Math.min(...wallDistances);
    if (minWallDistance < 3) {
      urgency += (3 - minWallDistance) / 3;
    }
    
    return Math.min(urgency, 1); // Cap at 1
  }

  /**
   * Update visual thinking indicators
   */
  private updateThinkingIndicators(
    chosenMove: Direction, 
    possibleMoves: Direction[], 
    context: DecisionContext
  ): void {
    const aiModel = this.patternLearningEngine.getAIModel();
    
    this.thinkingIndicators.confidence = aiModel.confidence;
    this.thinkingIndicators.alternativeOptions = possibleMoves;
    
    // Generate thinking description
    if (context.urgency > 0.7) {
      this.thinkingIndicators.currentThought = 'Danger! Finding escape route...';
    } else if (this.currentStrategy === StrategyType.AGGRESSIVE) {
      this.thinkingIndicators.currentThought = 'Pursuing target aggressively';
    } else if (this.currentStrategy === StrategyType.DEFENSIVE) {
      this.thinkingIndicators.currentThought = 'Playing defensively, maintaining distance';
    } else {
      this.thinkingIndicators.currentThought = 'Analyzing optimal path to food';
    }
  }

  /**
   * Get current thinking indicators for visualization
   */
  public getThinkingIndicators(): Readonly<typeof this.thinkingIndicators> {
    return { ...this.thinkingIndicators };
  }

  /**
   * Get current strategy
   */
  public getCurrentStrategy(): StrategyType {
    return this.currentStrategy;
  }

  /**
   * Get last decision time in milliseconds
   */
  public getLastDecisionTime(): number {
    return this.lastDecisionTime;
  }

  /**
   * Set exploration rate (0-1, higher = more random)
   */
  public setExplorationRate(rate: number): void {
    this.explorationRate = Math.max(0, Math.min(1, rate));
  }

  /**
   * Helper methods
   */
  private getNextPosition(position: Position, direction: Direction): Position {
    switch (direction) {
      case Direction.UP:
        return { x: position.x, y: position.y - 1 };
      case Direction.DOWN:
        return { x: position.x, y: position.y + 1 };
      case Direction.LEFT:
        return { x: position.x - 1, y: position.y };
      case Direction.RIGHT:
        return { x: position.x + 1, y: position.y };
    }
  }

  private calculateDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private positionsEqual(pos1: Position, pos2: Position): boolean {
    return pos1.x === pos2.x && pos1.y === pos2.y;
  }

  private positionInSnake(position: Position, snake: Snake): boolean {
    return snake.segments.some(segment => this.positionsEqual(position, segment));
  }

  private isOppositeDirection(current: Direction, proposed: Direction): boolean {
    const opposites = {
      [Direction.UP]: Direction.DOWN,
      [Direction.DOWN]: Direction.UP,
      [Direction.LEFT]: Direction.RIGHT,
      [Direction.RIGHT]: Direction.LEFT
    };
    
    return opposites[current] === proposed;
  }
}