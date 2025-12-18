import { 
  PlayerPattern, 
  DecisionPoint, 
  AIModel, 
  Direction, 
  Position, 
  GameStateSnapshot, 
  OutcomeType, 
  StrategyType 
} from '../types/core';

/**
 * Pattern learning engine that analyzes player behavior and builds predictive models
 * Uses lightweight machine learning techniques for real-time gameplay adaptation
 */
export class PatternLearningEngine {
  private playerPattern: PlayerPattern;
  private aiModel: AIModel;
  private maxPatternMemory: number;
  private learningRate: number;
  private adaptationRate: number;
  private recentDecisions: DecisionPoint[] = [];
  private movementSequences: Direction[][] = [];
  private currentSequence: Direction[] = [];

  constructor(
    maxPatternMemory: number = 1000,
    learningRate: number = 0.1,
    adaptationRate: number = 0.05
  ) {
    this.maxPatternMemory = maxPatternMemory;
    this.learningRate = learningRate;
    this.adaptationRate = adaptationRate;
    
    this.playerPattern = this.initializePlayerPattern();
    this.aiModel = this.initializeAIModel();
  }

  /**
   * Initialize empty player pattern structure
   */
  private initializePlayerPattern(): PlayerPattern {
    return {
      movementSequences: [],
      decisionPoints: [],
      reactionTimes: [],
      preferredStrategies: [],
      skillLevel: 0.5 // Start at medium skill
    };
  }

  /**
   * Initialize AI model with default weights
   */
  private initializeAIModel(): AIModel {
    return {
      patterns: this.playerPattern,
      weights: new Array(10).fill(0.1), // 10 feature weights
      confidence: 0.0,
      adaptationRate: this.adaptationRate
    };
  }

  /**
   * Record a player movement for pattern analysis
   */
  public recordPlayerMovement(
    direction: Direction,
    gameState: GameStateSnapshot,
    reactionTime: number
  ): void {
    // Add to current movement sequence
    this.currentSequence.push(direction);
    
    // Record reaction time
    this.playerPattern.reactionTimes.push(reactionTime);
    
    // Limit reaction time history
    if (this.playerPattern.reactionTimes.length > this.maxPatternMemory) {
      this.playerPattern.reactionTimes.shift();
    }
    
    // Create decision point
    const decisionPoint: DecisionPoint = {
      gameState: { ...gameState },
      playerChoice: direction,
      outcome: OutcomeType.NEUTRAL, // Will be updated later
      timestamp: Date.now()
    };
    
    this.recordDecisionPoint(decisionPoint);
    
    // Analyze movement patterns
    this.analyzeMovementPatterns();
    
    // Update skill level assessment
    this.updateSkillLevel();
  }

  /**
   * Record a decision point for learning
   */
  public recordDecisionPoint(decisionPoint: DecisionPoint): void {
    this.recentDecisions.push(decisionPoint);
    this.playerPattern.decisionPoints.push(decisionPoint);
    
    // Limit decision point history
    if (this.playerPattern.decisionPoints.length > this.maxPatternMemory) {
      this.playerPattern.decisionPoints.shift();
    }
    
    // Update AI model based on new decision
    this.updateAIModel(decisionPoint);
  }

  /**
   * Update the outcome of recent decisions (for reinforcement learning)
   */
  public updateDecisionOutcome(outcome: OutcomeType, stepsBack: number = 1): void {
    const targetIndex = this.recentDecisions.length - stepsBack;
    
    if (targetIndex >= 0 && targetIndex < this.recentDecisions.length) {
      this.recentDecisions[targetIndex].outcome = outcome;
      
      // Also update in the main pattern storage
      const mainIndex = this.playerPattern.decisionPoints.length - stepsBack;
      if (mainIndex >= 0 && mainIndex < this.playerPattern.decisionPoints.length) {
        this.playerPattern.decisionPoints[mainIndex].outcome = outcome;
      }
      
      // Reinforce or weaken patterns based on outcome
      this.reinforcePattern(this.recentDecisions[targetIndex], outcome);
    }
  }

  /**
   * Analyze movement patterns to identify sequences and strategies
   */
  private analyzeMovementPatterns(): void {
    // Complete sequence when direction changes significantly or after certain length
    if (this.currentSequence.length >= 5 || this.shouldCompleteSequence()) {
      this.movementSequences.push([...this.currentSequence]);
      this.playerPattern.movementSequences.push([...this.currentSequence]);
      
      // Limit sequence history
      if (this.playerPattern.movementSequences.length > this.maxPatternMemory / 10) {
        this.playerPattern.movementSequences.shift();
      }
      
      // Analyze strategy from completed sequence
      const strategy = this.identifyStrategy(this.currentSequence);
      if (strategy) {
        this.playerPattern.preferredStrategies.push(strategy);
        
        // Limit strategy history
        if (this.playerPattern.preferredStrategies.length > 100) {
          this.playerPattern.preferredStrategies.shift();
        }
      }
      
      this.currentSequence = [];
    }
  }

  /**
   * Determine if current movement sequence should be completed
   */
  private shouldCompleteSequence(): boolean {
    if (this.currentSequence.length < 2) return false;
    
    const lastDirection = this.currentSequence[this.currentSequence.length - 1];
    const secondLastDirection = this.currentSequence[this.currentSequence.length - 2];
    
    // Complete sequence on significant direction change
    return this.getDirectionDifference(lastDirection, secondLastDirection) > 1;
  }

  /**
   * Calculate difference between two directions (0-2, where 2 is opposite)
   */
  private getDirectionDifference(dir1: Direction, dir2: Direction): number {
    const directions = [Direction.UP, Direction.RIGHT, Direction.DOWN, Direction.LEFT];
    const index1 = directions.indexOf(dir1);
    const index2 = directions.indexOf(dir2);
    
    const diff = Math.abs(index1 - index2);
    return Math.min(diff, 4 - diff);
  }

  /**
   * Identify strategy type from movement sequence
   */
  private identifyStrategy(sequence: Direction[]): StrategyType | null {
    if (sequence.length < 3) return null;
    
    // Analyze sequence characteristics
    const uniqueDirections = new Set(sequence).size;
    const hasRepeatedPattern = this.hasRepeatedPattern(sequence);
    const isLinear = this.isLinearMovement(sequence);
    
    if (isLinear) {
      return StrategyType.AGGRESSIVE;
    } else if (hasRepeatedPattern) {
      return StrategyType.DEFENSIVE;
    } else if (uniqueDirections >= 3) {
      return StrategyType.OPPORTUNISTIC;
    }
    
    return StrategyType.DEFENSIVE; // Default
  }

  /**
   * Check if sequence has repeated patterns
   */
  private hasRepeatedPattern(sequence: Direction[]): boolean {
    for (let patternLength = 2; patternLength <= sequence.length / 2; patternLength++) {
      const pattern = sequence.slice(0, patternLength);
      let matches = 0;
      
      for (let i = patternLength; i <= sequence.length - patternLength; i += patternLength) {
        const segment = sequence.slice(i, i + patternLength);
        if (this.arraysEqual(pattern, segment)) {
          matches++;
        }
      }
      
      if (matches >= 2) return true;
    }
    
    return false;
  }

  /**
   * Check if movement is primarily linear (few direction changes)
   */
  private isLinearMovement(sequence: Direction[]): boolean {
    let directionChanges = 0;
    
    for (let i = 1; i < sequence.length; i++) {
      if (sequence[i] !== sequence[i - 1]) {
        directionChanges++;
      }
    }
    
    return directionChanges <= sequence.length * 0.3; // Less than 30% direction changes
  }

  /**
   * Update AI model weights based on new decision point
   */
  private updateAIModel(decisionPoint: DecisionPoint): void {
    // Extract features from game state
    const features = this.extractFeatures(decisionPoint.gameState);
    
    // Update weights using simple gradient descent
    for (let i = 0; i < this.aiModel.weights.length && i < features.length; i++) {
      const error = this.calculatePredictionError(decisionPoint, features);
      this.aiModel.weights[i] += this.learningRate * error * features[i];
    }
    
    // Update confidence based on recent prediction accuracy
    this.updateConfidence();
    
    // Update patterns reference
    this.aiModel.patterns = this.playerPattern;
  }

  /**
   * Extract numerical features from game state for ML
   */
  private extractFeatures(gameState: GameStateSnapshot): number[] {
    const features: number[] = [];
    
    // Distance to food (normalized)
    const foodDistance = this.calculateDistance(gameState.playerPosition, gameState.foodPositions[0] || { x: 0, y: 0 });
    features.push(foodDistance / 50); // Normalize assuming max board size 50
    
    // Distance to AI snake
    const aiDistance = this.calculateDistance(gameState.playerPosition, gameState.aiPosition);
    features.push(aiDistance / 50);
    
    // Number of obstacles nearby
    const nearbyObstacles = gameState.obstaclePositions.filter(obs => 
      this.calculateDistance(gameState.playerPosition, obs) < 5
    ).length;
    features.push(nearbyObstacles / 10); // Normalize
    
    // Player position (normalized)
    features.push(gameState.playerPosition.x / 50);
    features.push(gameState.playerPosition.y / 50);
    
    // Time factor (cyclical)
    features.push(Math.sin(gameState.timestamp * 0.001));
    features.push(Math.cos(gameState.timestamp * 0.001));
    
    // Add more features as needed, pad to 10
    while (features.length < 10) {
      features.push(0);
    }
    
    return features.slice(0, 10);
  }

  /**
   * Calculate Euclidean distance between two positions
   */
  private calculateDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Calculate prediction error for learning
   */
  private calculatePredictionError(decisionPoint: DecisionPoint, features: number[]): number {
    // Simple error calculation - in a real implementation this would be more sophisticated
    const prediction = this.predictDirection(decisionPoint.gameState);
    const actual = decisionPoint.playerChoice;
    
    return prediction === actual ? 0 : 1; // Binary error for simplicity
  }

  /**
   * Predict player's next direction based on learned patterns
   */
  public predictDirection(gameState: GameStateSnapshot): Direction {
    // Use weighted features to predict direction
    const features = this.extractFeatures(gameState);
    let maxScore = -Infinity;
    let predictedDirection = Direction.UP;
    
    const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    
    for (const direction of directions) {
      let score = 0;
      
      // Calculate score based on features and weights
      for (let i = 0; i < features.length && i < this.aiModel.weights.length; i++) {
        score += features[i] * this.aiModel.weights[i];
      }
      
      // Add pattern-based scoring
      score += this.getPatternScore(direction);
      
      if (score > maxScore) {
        maxScore = score;
        predictedDirection = direction;
      }
    }
    
    return predictedDirection;
  }

  /**
   * Get pattern-based score for a direction
   */
  private getPatternScore(direction: Direction): number {
    let score = 0;
    
    // Check recent movement patterns
    const recentMoves = this.currentSequence.slice(-3);
    if (recentMoves.includes(direction)) {
      score += 0.5; // Favor recently used directions
    }
    
    // Check preferred strategies
    const recentStrategies = this.playerPattern.preferredStrategies.slice(-10);
    const strategyCount = recentStrategies.filter(s => s === StrategyType.AGGRESSIVE).length;
    
    if (strategyCount > 5) {
      // Player prefers aggressive moves, favor forward directions
      score += 0.3;
    }
    
    return score;
  }

  /**
   * Reinforce or weaken patterns based on outcome
   */
  private reinforcePattern(decisionPoint: DecisionPoint, outcome: OutcomeType): void {
    const reinforcement = outcome === OutcomeType.SUCCESS ? 1 : -0.5;
    
    // Adjust weights based on outcome
    const features = this.extractFeatures(decisionPoint.gameState);
    for (let i = 0; i < this.aiModel.weights.length && i < features.length; i++) {
      this.aiModel.weights[i] += this.adaptationRate * reinforcement * features[i];
    }
  }

  /**
   * Update skill level based on recent performance
   */
  private updateSkillLevel(): void {
    if (this.playerPattern.reactionTimes.length < 10) return;
    
    // Calculate average reaction time (lower is better)
    const recentReactionTimes = this.playerPattern.reactionTimes.slice(-20);
    const avgReactionTime = recentReactionTimes.reduce((a, b) => a + b, 0) / recentReactionTimes.length;
    
    // Calculate success rate from recent decisions
    const recentDecisions = this.playerPattern.decisionPoints.slice(-20);
    const successRate = recentDecisions.filter(d => d.outcome === OutcomeType.SUCCESS).length / recentDecisions.length;
    
    // Update skill level (0.0 to 1.0)
    const reactionSkill = Math.max(0, 1 - (avgReactionTime / 1000)); // Normalize reaction time
    const outcomeSkill = successRate;
    
    this.playerPattern.skillLevel = (reactionSkill + outcomeSkill) / 2;
  }

  /**
   * Update model confidence based on prediction accuracy
   */
  private updateConfidence(): void {
    if (this.recentDecisions.length < 10) return;
    
    const recentPredictions = this.recentDecisions.slice(-10);
    let correctPredictions = 0;
    
    for (const decision of recentPredictions) {
      const predicted = this.predictDirection(decision.gameState);
      if (predicted === decision.playerChoice) {
        correctPredictions++;
      }
    }
    
    this.aiModel.confidence = correctPredictions / recentPredictions.length;
  }

  /**
   * Get current player pattern (read-only)
   */
  public getPlayerPattern(): Readonly<PlayerPattern> {
    return { ...this.playerPattern };
  }

  /**
   * Get current AI model (read-only)
   */
  public getAIModel(): Readonly<AIModel> {
    return { ...this.aiModel };
  }

  /**
   * Get learning statistics
   */
  public getLearningStats(): {
    totalDecisions: number;
    averageReactionTime: number;
    skillLevel: number;
    confidence: number;
    preferredStrategy: StrategyType | null;
  } {
    const avgReactionTime = this.playerPattern.reactionTimes.length > 0
      ? this.playerPattern.reactionTimes.reduce((a, b) => a + b, 0) / this.playerPattern.reactionTimes.length
      : 0;
    
    // Find most common strategy
    const strategyCounts = new Map<StrategyType, number>();
    this.playerPattern.preferredStrategies.forEach(strategy => {
      strategyCounts.set(strategy, (strategyCounts.get(strategy) || 0) + 1);
    });
    
    let preferredStrategy: StrategyType | null = null;
    let maxCount = 0;
    strategyCounts.forEach((count, strategy) => {
      if (count > maxCount) {
        maxCount = count;
        preferredStrategy = strategy;
      }
    });
    
    return {
      totalDecisions: this.playerPattern.decisionPoints.length,
      averageReactionTime: avgReactionTime,
      skillLevel: this.playerPattern.skillLevel,
      confidence: this.aiModel.confidence,
      preferredStrategy
    };
  }

  /**
   * Reset learning data
   */
  public reset(): void {
    this.playerPattern = this.initializePlayerPattern();
    this.aiModel = this.initializeAIModel();
    this.recentDecisions = [];
    this.movementSequences = [];
    this.currentSequence = [];
  }

  /**
   * Helper method to check array equality
   */
  private arraysEqual<T>(arr1: T[], arr2: T[]): boolean {
    return arr1.length === arr2.length && arr1.every((val, i) => val === arr2[i]);
  }
}