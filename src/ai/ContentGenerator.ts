import { 
  GameState, 
  Obstacle, 
  PowerUp, 
  Position, 
  ObstacleType, 
  PowerUpType, 
  GameEffect 
} from '../types/core';
import { GameBoard } from '../engine/GameEngine';

/**
 * Performance metrics for adaptive content generation
 */
interface PerformanceMetrics {
  playerScore: number;
  aiScore: number;
  playerLength: number;
  aiLength: number;
  gameTime: number;
  playerDeaths: number;
  aiDeaths: number;
  averageReactionTime: number;
  skillLevel: number;
}

/**
 * Content generation rules and parameters
 */
interface GenerationRules {
  maxObstacles: number;
  maxPowerUps: number;
  obstacleSpawnRate: number;
  powerUpSpawnRate: number;
  difficultyMultiplier: number;
  balancingThreshold: number;
}

/**
 * Dynamic content generator that creates obstacles and power-ups based on performance analysis
 * Maintains fair gameplay while providing strategic challenges
 */
export class ContentGenerator {
  private gameBoard: GameBoard;
  private generationRules: GenerationRules;
  private performanceHistory: PerformanceMetrics[] = [];
  private lastObstacleSpawn: number = 0;
  private lastPowerUpSpawn: number = 0;
  private contentId: number = 0;

  constructor(gameBoard: GameBoard) {
    this.gameBoard = gameBoard;
    this.generationRules = this.getDefaultRules();
  }

  /**
   * Get default generation rules
   */
  private getDefaultRules(): GenerationRules {
    return {
      maxObstacles: 5,
      maxPowerUps: 3,
      obstacleSpawnRate: 0.02, // 2% chance per update
      powerUpSpawnRate: 0.01, // 1% chance per update
      difficultyMultiplier: 1.0,
      balancingThreshold: 0.3 // 30% performance difference triggers balancing
    };
  }

  /**
   * Update content generation based on current game state
   */
  public updateContent(gameState: GameState): {
    newObstacles: Obstacle[];
    newPowerUps: PowerUp[];
    removedObstacles: string[];
    removedPowerUps: string[];
  } {
    // Analyze current performance
    const metrics = this.analyzePerformance(gameState);
    this.performanceHistory.push(metrics);
    
    // Limit history size
    if (this.performanceHistory.length > 100) {
      this.performanceHistory.shift();
    }

    // Update generation rules based on performance
    this.updateGenerationRules(metrics);

    const result = {
      newObstacles: [] as Obstacle[],
      newPowerUps: [] as PowerUp[],
      removedObstacles: [] as string[],
      removedPowerUps: [] as string[]
    };

    // Generate obstacles if needed
    if (this.shouldGenerateObstacle(gameState)) {
      const obstacle = this.generateObstacle(gameState, metrics);
      if (obstacle) {
        result.newObstacles.push(obstacle);
        this.lastObstacleSpawn = gameState.gameTime;
      }
    }

    // Generate power-ups if needed
    if (this.shouldGeneratePowerUp(gameState)) {
      const powerUp = this.generatePowerUp(gameState, metrics);
      if (powerUp) {
        result.newPowerUps.push(powerUp);
        this.lastPowerUpSpawn = gameState.gameTime;
      }
    }

    // Remove expired content
    result.removedObstacles = this.getExpiredObstacles(gameState);
    result.removedPowerUps = this.getExpiredPowerUps(gameState);

    return result;
  }

  /**
   * Analyze current performance metrics
   */
  private analyzePerformance(gameState: GameState): PerformanceMetrics {
    return {
      playerScore: gameState.score,
      aiScore: gameState.aiSnake.length * 10, // Approximate AI score
      playerLength: gameState.playerSnake.length,
      aiLength: gameState.aiSnake.length,
      gameTime: gameState.gameTime,
      playerDeaths: 0, // Would be tracked separately in a full implementation
      aiDeaths: 0,
      averageReactionTime: 200, // Would be calculated from input handler
      skillLevel: 0.5 // Would come from pattern learning engine
    };
  }

  /**
   * Update generation rules based on performance analysis
   */
  private updateGenerationRules(metrics: PerformanceMetrics): void {
    // Calculate performance balance
    const playerPerformance = metrics.playerLength + (metrics.playerScore / 10);
    const aiPerformance = metrics.aiLength;
    const performanceDifference = Math.abs(playerPerformance - aiPerformance) / Math.max(playerPerformance, aiPerformance, 1);

    // Adjust difficulty based on skill level
    if (metrics.skillLevel > 0.7) {
      this.generationRules.difficultyMultiplier = 1.3;
      this.generationRules.obstacleSpawnRate = 0.03;
    } else if (metrics.skillLevel < 0.3) {
      this.generationRules.difficultyMultiplier = 0.7;
      this.generationRules.obstacleSpawnRate = 0.01;
    } else {
      this.generationRules.difficultyMultiplier = 1.0;
      this.generationRules.obstacleSpawnRate = 0.02;
    }

    // Adjust balancing based on performance difference
    if (performanceDifference > this.generationRules.balancingThreshold) {
      this.generationRules.powerUpSpawnRate = 0.02; // Increase power-up generation
    } else {
      this.generationRules.powerUpSpawnRate = 0.01;
    }
  }

  /**
   * Determine if an obstacle should be generated
   */
  private shouldGenerateObstacle(gameState: GameState): boolean {
    // Don't exceed maximum obstacles
    if (gameState.obstacles.length >= this.generationRules.maxObstacles) {
      return false;
    }

    // Check spawn rate and timing
    const timeSinceLastSpawn = gameState.gameTime - this.lastObstacleSpawn;
    const minSpawnInterval = 5000; // 5 seconds minimum

    if (timeSinceLastSpawn < minSpawnInterval) {
      return false;
    }

    // Random chance based on spawn rate
    return Math.random() < this.generationRules.obstacleSpawnRate * this.generationRules.difficultyMultiplier;
  }

  /**
   * Generate a strategic obstacle
   */
  private generateObstacle(gameState: GameState, metrics: PerformanceMetrics): Obstacle | null {
    // Determine obstacle type based on game state
    const obstacleType = this.selectObstacleType(gameState, metrics);
    
    // Find strategic position
    const position = this.findStrategicObstaclePosition(gameState, obstacleType);
    
    if (!position) {
      return null; // No suitable position found
    }

    // Calculate duration based on obstacle type
    const duration = this.calculateObstacleDuration(obstacleType, metrics);

    return {
      position,
      type: obstacleType,
      duration,
      aiGenerated: true
    };
  }

  /**
   * Select appropriate obstacle type based on game state
   */
  private selectObstacleType(gameState: GameState, metrics: PerformanceMetrics): ObstacleType {
    const playerPerformance = metrics.playerLength;
    const aiPerformance = metrics.aiLength;

    // If player is dominating, create more challenging obstacles
    if (playerPerformance > aiPerformance * 1.5) {
      return Math.random() < 0.6 ? ObstacleType.MOVING_OBSTACLE : ObstacleType.TEMPORARY_BARRIER;
    }
    
    // If AI is dominating, create simpler obstacles
    if (aiPerformance > playerPerformance * 1.5) {
      return ObstacleType.TEMPORARY_BARRIER;
    }

    // Balanced game - random selection
    const types = [ObstacleType.WALL, ObstacleType.TEMPORARY_BARRIER, ObstacleType.MOVING_OBSTACLE];
    return types[Math.floor(Math.random() * types.length)];
  }

  /**
   * Find strategic position for obstacle placement
   */
  private findStrategicObstaclePosition(gameState: GameState, obstacleType: ObstacleType): Position | null {
    const attempts = 50;
    const occupiedPositions = this.getAllOccupiedPositions(gameState);

    for (let i = 0; i < attempts; i++) {
      const position = this.generateRandomPosition();
      
      // Skip if position is occupied
      if (this.isPositionOccupied(position, occupiedPositions)) {
        continue;
      }

      // Check if position creates interesting tactical decisions
      if (this.isStrategicallyInteresting(position, gameState)) {
        // Ensure it doesn't make the game impossible
        if (this.validateObstaclePlacement(position, gameState)) {
          return position;
        }
      }
    }

    return null; // No suitable position found
  }

  /**
   * Check if obstacle position creates interesting tactical decisions
   */
  private isStrategicallyInteresting(position: Position, gameState: GameState): boolean {
    // Check if obstacle is near food (creates choice between risk/reward)
    for (const food of gameState.food) {
      const distance = this.calculateDistance(position, food);
      if (distance >= 2 && distance <= 4) {
        return true;
      }
    }

    // Check if obstacle is in a corridor or chokepoint
    const nearbyWalls = this.countNearbyWalls(position);
    if (nearbyWalls >= 2) {
      return true;
    }

    // Check if obstacle affects snake paths
    const playerDistance = this.calculateDistance(position, gameState.playerSnake.segments[0] || position);
    const aiDistance = this.calculateDistance(position, gameState.aiSnake.segments[0] || position);
    
    return (playerDistance >= 3 && playerDistance <= 8) || (aiDistance >= 3 && aiDistance <= 8);
  }

  /**
   * Validate that obstacle placement doesn't make game impossible
   */
  private validateObstaclePlacement(position: Position, gameState: GameState): boolean {
    // Create temporary obstacle to test
    const tempObstacles = [...gameState.obstacles, {
      position,
      type: ObstacleType.WALL,
      duration: 1000,
      aiGenerated: true
    }];

    // Check if both snakes still have valid moves
    const playerHasMoves = this.hasValidMoves(gameState.playerSnake, tempObstacles, gameState);
    const aiHasMoves = this.hasValidMoves(gameState.aiSnake, tempObstacles, gameState);

    return playerHasMoves && aiHasMoves;
  }

  /**
   * Check if a snake has valid moves with given obstacles
   */
  private hasValidMoves(snake: any, obstacles: Obstacle[], gameState: GameState): boolean {
    const head = snake.segments[0];
    if (!head) return false;

    const directions = [
      { x: 0, y: -1 }, // UP
      { x: 0, y: 1 },  // DOWN
      { x: -1, y: 0 }, // LEFT
      { x: 1, y: 0 }   // RIGHT
    ];

    for (const dir of directions) {
      const nextPos = { x: head.x + dir.x, y: head.y + dir.y };
      
      // Check bounds
      if (!this.gameBoard.isValidPosition(nextPos)) continue;
      
      // Check obstacles
      if (obstacles.some(obs => this.positionsEqual(obs.position, nextPos))) continue;
      
      // Check snake collisions
      if (this.isPositionOccupied(nextPos, this.getAllOccupiedPositions(gameState))) continue;
      
      return true; // Found at least one valid move
    }

    return false;
  }

  /**
   * Determine if a power-up should be generated
   */
  private shouldGeneratePowerUp(gameState: GameState): boolean {
    // Don't exceed maximum power-ups
    if (gameState.powerUps.length >= this.generationRules.maxPowerUps) {
      return false;
    }

    // Check timing
    const timeSinceLastSpawn = gameState.gameTime - this.lastPowerUpSpawn;
    const minSpawnInterval = 8000; // 8 seconds minimum

    if (timeSinceLastSpawn < minSpawnInterval) {
      return false;
    }

    // Random chance
    return Math.random() < this.generationRules.powerUpSpawnRate;
  }

  /**
   * Generate adaptive power-up based on game balance
   */
  private generatePowerUp(gameState: GameState, metrics: PerformanceMetrics): PowerUp | null {
    // Determine who needs help
    const playerPerformance = metrics.playerLength + (metrics.playerScore / 10);
    const aiPerformance = metrics.aiLength;
    const performanceDifference = playerPerformance - aiPerformance;

    // Select power-up type and target based on balance
    let powerUpType: PowerUpType;
    let targetPlayer: 'HUMAN' | 'AI' | 'BOTH';

    if (performanceDifference > 3) {
      // Player is dominating - help AI
      powerUpType = this.selectAIPowerUp();
      targetPlayer = 'AI';
    } else if (performanceDifference < -3) {
      // AI is dominating - help player
      powerUpType = this.selectPlayerPowerUp();
      targetPlayer = 'HUMAN';
    } else {
      // Balanced - neutral power-up
      powerUpType = this.selectNeutralPowerUp();
      targetPlayer = 'BOTH';
    }

    // Find position
    const position = this.findPowerUpPosition(gameState);
    if (!position) return null;

    // Create effect
    const effect = this.createPowerUpEffect(powerUpType);

    return {
      position,
      type: powerUpType,
      effect,
      targetPlayer
    };
  }

  /**
   * Select power-up that helps AI
   */
  private selectAIPowerUp(): PowerUpType {
    const aiPowerUps = [PowerUpType.SLOW_OPPONENT, PowerUpType.CONFUSION];
    return aiPowerUps[Math.floor(Math.random() * aiPowerUps.length)];
  }

  /**
   * Select power-up that helps player
   */
  private selectPlayerPowerUp(): PowerUpType {
    const playerPowerUps = [PowerUpType.SPEED_BOOST, PowerUpType.SHIELD, PowerUpType.EXTRA_FOOD];
    return playerPowerUps[Math.floor(Math.random() * playerPowerUps.length)];
  }

  /**
   * Select neutral power-up
   */
  private selectNeutralPowerUp(): PowerUpType {
    const neutralPowerUps = [PowerUpType.EXTRA_FOOD, PowerUpType.SPEED_BOOST];
    return neutralPowerUps[Math.floor(Math.random() * neutralPowerUps.length)];
  }

  /**
   * Find suitable position for power-up
   */
  private findPowerUpPosition(gameState: GameState): Position | null {
    const attempts = 30;
    const occupiedPositions = this.getAllOccupiedPositions(gameState);

    for (let i = 0; i < attempts; i++) {
      const position = this.generateRandomPosition();
      
      if (!this.isPositionOccupied(position, occupiedPositions)) {
        // Prefer positions that are accessible but not too easy
        const playerDistance = this.calculateDistance(position, gameState.playerSnake.segments[0] || position);
        const aiDistance = this.calculateDistance(position, gameState.aiSnake.segments[0] || position);
        
        if (playerDistance >= 3 && aiDistance >= 3 && playerDistance <= 10 && aiDistance <= 10) {
          return position;
        }
      }
    }

    return null;
  }

  /**
   * Create power-up effect based on type
   */
  private createPowerUpEffect(type: PowerUpType): GameEffect {
    switch (type) {
      case PowerUpType.SPEED_BOOST:
        return { type: 'speed', duration: 5000, magnitude: 1.5 };
      case PowerUpType.SLOW_OPPONENT:
        return { type: 'slow', duration: 3000, magnitude: 0.5 };
      case PowerUpType.EXTRA_FOOD:
        return { type: 'food', duration: 0, magnitude: 3 };
      case PowerUpType.SHIELD:
        return { type: 'shield', duration: 8000, magnitude: 1 };
      case PowerUpType.CONFUSION:
        return { type: 'confusion', duration: 4000, magnitude: 1 };
      default:
        return { type: 'none', duration: 0, magnitude: 0 };
    }
  }

  /**
   * Get expired obstacles that should be removed
   */
  private getExpiredObstacles(gameState: GameState): string[] {
    // In a full implementation, obstacles would have IDs and expiration tracking
    return [];
  }

  /**
   * Get expired power-ups that should be removed
   */
  private getExpiredPowerUps(gameState: GameState): string[] {
    // In a full implementation, power-ups would have IDs and expiration tracking
    return [];
  }

  /**
   * Helper methods
   */
  private getAllOccupiedPositions(gameState: GameState): Position[] {
    const positions: Position[] = [];
    
    // Add snake segments
    positions.push(...gameState.playerSnake.segments);
    positions.push(...gameState.aiSnake.segments);
    
    // Add food
    positions.push(...gameState.food);
    
    // Add obstacles
    positions.push(...gameState.obstacles.map(obs => obs.position));
    
    // Add power-ups
    positions.push(...gameState.powerUps.map(pu => pu.position));
    
    return positions;
  }

  private generateRandomPosition(): Position {
    return {
      x: Math.floor(Math.random() * this.gameBoard.width),
      y: Math.floor(Math.random() * this.gameBoard.height)
    };
  }

  private isPositionOccupied(position: Position, occupiedPositions: Position[]): boolean {
    return occupiedPositions.some(pos => this.positionsEqual(position, pos));
  }

  private calculateDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private positionsEqual(pos1: Position, pos2: Position): boolean {
    return pos1.x === pos2.x && pos1.y === pos2.y;
  }

  private countNearbyWalls(position: Position): number {
    let wallCount = 0;
    
    if (position.x === 0 || position.x === this.gameBoard.width - 1) wallCount++;
    if (position.y === 0 || position.y === this.gameBoard.height - 1) wallCount++;
    
    return wallCount;
  }

  private calculateObstacleDuration(type: ObstacleType, metrics: PerformanceMetrics): number {
    const baseDuration = {
      [ObstacleType.WALL]: 0, // Permanent
      [ObstacleType.TEMPORARY_BARRIER]: 10000, // 10 seconds
      [ObstacleType.MOVING_OBSTACLE]: 15000 // 15 seconds
    };

    let duration = baseDuration[type];
    
    // Adjust based on skill level
    if (metrics.skillLevel > 0.7) {
      duration *= 1.2; // Longer for skilled players
    } else if (metrics.skillLevel < 0.3) {
      duration *= 0.8; // Shorter for beginners
    }

    return duration;
  }

  /**
   * Update generation rules (for external configuration)
   */
  public updateRules(newRules: Partial<GenerationRules>): void {
    this.generationRules = { ...this.generationRules, ...newRules };
  }

  /**
   * Get current generation statistics
   */
  public getGenerationStats(): {
    totalObstaclesGenerated: number;
    totalPowerUpsGenerated: number;
    currentDifficulty: number;
    balancingActive: boolean;
  } {
    const recentMetrics = this.performanceHistory.slice(-10);
    const avgPerformanceDiff = recentMetrics.length > 0
      ? recentMetrics.reduce((sum, m) => sum + Math.abs(m.playerLength - m.aiLength), 0) / recentMetrics.length
      : 0;

    return {
      totalObstaclesGenerated: this.contentId, // Simplified
      totalPowerUpsGenerated: this.contentId, // Simplified
      currentDifficulty: this.generationRules.difficultyMultiplier,
      balancingActive: avgPerformanceDiff > this.generationRules.balancingThreshold
    };
  }
}