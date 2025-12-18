/**
 * Performance metrics for skill assessment
 */
interface PerformanceMetrics {
  score: number;
  survivalTime: number;
  averageReactionTime: number;
  foodCollected: number;
  deathCount: number;
  averageSnakeLength: number;
  decisionAccuracy: number;
}

/**
 * Difficulty level configuration
 */
interface DifficultyLevel {
  level: number; // 0.0 to 1.0
  aiSpeed: number;
  aiIntelligence: number;
  obstacleFrequency: number;
  powerUpFrequency: number;
  foodSpawnRate: number;
  description: string;
}

/**
 * Visual feedback for difficulty changes
 */
interface DifficultyFeedback {
  isVisible: boolean;
  message: string;
  level: number;
  direction: 'up' | 'down' | 'stable';
  timestamp: number;
}

/**
 * Difficulty scaling system that adapts challenge level based on player performance
 * Provides bidirectional scaling and visual feedback for difficulty adjustments
 */
export class DifficultyScaler {
  private currentDifficulty: number;
  private minDifficulty: number;
  private maxDifficulty: number;
  private scalingFactor: number;
  private assessmentWindow: number;
  
  private performanceHistory: PerformanceMetrics[] = [];
  private gameHistory: { difficulty: number; performance: number; timestamp: number }[] = [];
  private lastAdjustment: number = 0;
  private adjustmentCooldown: number = 10000; // 10 seconds
  
  private difficultyFeedback: DifficultyFeedback;
  private difficultyLevels: DifficultyLevel[];

  constructor(
    initialDifficulty: number = 0.5,
    minDifficulty: number = 0.1,
    maxDifficulty: number = 1.0,
    scalingFactor: number = 0.1,
    assessmentWindow: number = 5
  ) {
    this.currentDifficulty = initialDifficulty;
    this.minDifficulty = minDifficulty;
    this.maxDifficulty = maxDifficulty;
    this.scalingFactor = scalingFactor;
    this.assessmentWindow = assessmentWindow;
    
    this.difficultyFeedback = {
      isVisible: false,
      message: '',
      level: initialDifficulty,
      direction: 'stable',
      timestamp: 0
    };
    
    this.difficultyLevels = this.initializeDifficultyLevels();
  }

  /**
   * Initialize predefined difficulty levels
   */
  private initializeDifficultyLevels(): DifficultyLevel[] {
    return [
      {
        level: 0.1,
        aiSpeed: 0.5,
        aiIntelligence: 0.3,
        obstacleFrequency: 0.005,
        powerUpFrequency: 0.02,
        foodSpawnRate: 1.2,
        description: 'Beginner - Learning the ropes'
      },
      {
        level: 0.3,
        aiSpeed: 0.7,
        aiIntelligence: 0.5,
        obstacleFrequency: 0.01,
        powerUpFrequency: 0.015,
        foodSpawnRate: 1.0,
        description: 'Easy - Getting comfortable'
      },
      {
        level: 0.5,
        aiSpeed: 1.0,
        aiIntelligence: 0.7,
        obstacleFrequency: 0.02,
        powerUpFrequency: 0.01,
        foodSpawnRate: 1.0,
        description: 'Normal - Balanced challenge'
      },
      {
        level: 0.7,
        aiSpeed: 1.3,
        aiIntelligence: 0.85,
        obstacleFrequency: 0.03,
        powerUpFrequency: 0.008,
        foodSpawnRate: 0.9,
        description: 'Hard - Serious competition'
      },
      {
        level: 1.0,
        aiSpeed: 1.5,
        aiIntelligence: 1.0,
        obstacleFrequency: 0.04,
        powerUpFrequency: 0.005,
        foodSpawnRate: 0.8,
        description: 'Expert - Maximum challenge'
      }
    ];
  }

  /**
   * Analyze player performance and determine skill level
   */
  public analyzePerformance(metrics: PerformanceMetrics): number {
    // Add to performance history
    this.performanceHistory.push(metrics);
    
    // Limit history size
    if (this.performanceHistory.length > this.assessmentWindow * 2) {
      this.performanceHistory.shift();
    }

    // Calculate skill level based on multiple factors
    const skillLevel = this.calculateSkillLevel(metrics);
    
    // Record game session
    this.gameHistory.push({
      difficulty: this.currentDifficulty,
      performance: skillLevel,
      timestamp: Date.now()
    });

    return skillLevel;
  }

  /**
   * Calculate skill level from performance metrics
   */
  private calculateSkillLevel(metrics: PerformanceMetrics): number {
    let skillScore = 0;
    let weightSum = 0;

    // Score based on survival time (weight: 0.25)
    const survivalWeight = 0.25;
    const maxSurvivalTime = 300000; // 5 minutes
    const survivalScore = Math.min(metrics.survivalTime / maxSurvivalTime, 1);
    skillScore += survivalScore * survivalWeight;
    weightSum += survivalWeight;

    // Score based on reaction time (weight: 0.2)
    const reactionWeight = 0.2;
    const maxReactionTime = 1000; // 1 second
    const reactionScore = Math.max(0, 1 - (metrics.averageReactionTime / maxReactionTime));
    skillScore += reactionScore * reactionWeight;
    weightSum += reactionWeight;

    // Score based on food collection efficiency (weight: 0.2)
    const efficiencyWeight = 0.2;
    const foodEfficiency = metrics.survivalTime > 0 
      ? (metrics.foodCollected * 1000) / metrics.survivalTime 
      : 0;
    const maxEfficiency = 0.1; // 1 food per 10 seconds
    const efficiencyScore = Math.min(foodEfficiency / maxEfficiency, 1);
    skillScore += efficiencyScore * efficiencyWeight;
    weightSum += efficiencyWeight;

    // Score based on death rate (weight: 0.15)
    const deathWeight = 0.15;
    const maxDeaths = 10;
    const deathScore = Math.max(0, 1 - (metrics.deathCount / maxDeaths));
    skillScore += deathScore * deathWeight;
    weightSum += deathWeight;

    // Score based on average snake length (weight: 0.1)
    const lengthWeight = 0.1;
    const maxLength = 50;
    const lengthScore = Math.min(metrics.averageSnakeLength / maxLength, 1);
    skillScore += lengthScore * lengthWeight;
    weightSum += lengthWeight;

    // Score based on decision accuracy (weight: 0.1)
    const accuracyWeight = 0.1;
    skillScore += metrics.decisionAccuracy * accuracyWeight;
    weightSum += accuracyWeight;

    return weightSum > 0 ? skillScore / weightSum : 0;
  }

  /**
   * Update difficulty based on recent performance
   */
  public updateDifficulty(): boolean {
    // Check cooldown
    if (Date.now() - this.lastAdjustment < this.adjustmentCooldown) {
      return false;
    }

    // Need enough data for assessment
    if (this.performanceHistory.length < this.assessmentWindow) {
      return false;
    }

    // Calculate recent performance trend
    const recentPerformance = this.calculateRecentPerformanceTrend();
    const targetPerformance = 0.6; // Target 60% success rate
    const performanceDifference = recentPerformance - targetPerformance;
    
    // Determine if adjustment is needed
    const adjustmentThreshold = 0.15; // 15% difference triggers adjustment
    
    if (Math.abs(performanceDifference) < adjustmentThreshold) {
      return false; // Performance is within acceptable range
    }

    // Calculate adjustment amount
    let adjustment = 0;
    
    if (performanceDifference > adjustmentThreshold) {
      // Player is performing too well - increase difficulty
      adjustment = this.scalingFactor;
    } else if (performanceDifference < -adjustmentThreshold) {
      // Player is struggling - decrease difficulty
      adjustment = -this.scalingFactor;
    }

    // Apply adjustment with bounds checking
    const newDifficulty = Math.max(
      this.minDifficulty,
      Math.min(this.maxDifficulty, this.currentDifficulty + adjustment)
    );

    // Only update if there's a meaningful change
    if (Math.abs(newDifficulty - this.currentDifficulty) > 0.01) {
      const oldDifficulty = this.currentDifficulty;
      this.currentDifficulty = newDifficulty;
      this.lastAdjustment = Date.now();
      
      // Update visual feedback
      this.updateDifficultyFeedback(oldDifficulty, newDifficulty);
      
      return true;
    }

    return false;
  }

  /**
   * Calculate recent performance trend
   */
  private calculateRecentPerformanceTrend(): number {
    if (this.performanceHistory.length === 0) return 0.5;

    const recentMetrics = this.performanceHistory.slice(-this.assessmentWindow);
    const performanceScores = recentMetrics.map(metrics => this.calculateSkillLevel(metrics));
    
    return performanceScores.reduce((sum, score) => sum + score, 0) / performanceScores.length;
  }

  /**
   * Update visual feedback for difficulty changes
   */
  private updateDifficultyFeedback(oldDifficulty: number, newDifficulty: number): void {
    const direction = newDifficulty > oldDifficulty ? 'up' : 'down';
    const difficultyLevel = this.getDifficultyLevel(newDifficulty);
    
    this.difficultyFeedback = {
      isVisible: true,
      message: direction === 'up' 
        ? `Difficulty increased to ${difficultyLevel.description}`
        : `Difficulty decreased to ${difficultyLevel.description}`,
      level: newDifficulty,
      direction,
      timestamp: Date.now()
    };

    // Auto-hide feedback after 5 seconds
    setTimeout(() => {
      this.difficultyFeedback.isVisible = false;
    }, 5000);
  }

  /**
   * Get difficulty level configuration for current difficulty
   */
  public getDifficultyLevel(difficulty?: number): DifficultyLevel {
    const targetDifficulty = difficulty ?? this.currentDifficulty;
    
    // Find the closest difficulty level
    let closestLevel = this.difficultyLevels[0];
    let minDistance = Math.abs(targetDifficulty - closestLevel.level);
    
    for (const level of this.difficultyLevels) {
      const distance = Math.abs(targetDifficulty - level.level);
      if (distance < minDistance) {
        minDistance = distance;
        closestLevel = level;
      }
    }
    
    // Interpolate values if between levels
    if (minDistance > 0.05) {
      return this.interpolateDifficultyLevel(targetDifficulty);
    }
    
    return closestLevel;
  }

  /**
   * Interpolate difficulty level between predefined levels
   */
  private interpolateDifficultyLevel(targetDifficulty: number): DifficultyLevel {
    // Find surrounding levels
    let lowerLevel = this.difficultyLevels[0];
    let upperLevel = this.difficultyLevels[this.difficultyLevels.length - 1];
    
    for (let i = 0; i < this.difficultyLevels.length - 1; i++) {
      if (this.difficultyLevels[i].level <= targetDifficulty && 
          this.difficultyLevels[i + 1].level >= targetDifficulty) {
        lowerLevel = this.difficultyLevels[i];
        upperLevel = this.difficultyLevels[i + 1];
        break;
      }
    }
    
    // Calculate interpolation factor
    const range = upperLevel.level - lowerLevel.level;
    const factor = range > 0 ? (targetDifficulty - lowerLevel.level) / range : 0;
    
    // Interpolate values
    return {
      level: targetDifficulty,
      aiSpeed: lowerLevel.aiSpeed + (upperLevel.aiSpeed - lowerLevel.aiSpeed) * factor,
      aiIntelligence: lowerLevel.aiIntelligence + (upperLevel.aiIntelligence - lowerLevel.aiIntelligence) * factor,
      obstacleFrequency: lowerLevel.obstacleFrequency + (upperLevel.obstacleFrequency - lowerLevel.obstacleFrequency) * factor,
      powerUpFrequency: lowerLevel.powerUpFrequency + (upperLevel.powerUpFrequency - lowerLevel.powerUpFrequency) * factor,
      foodSpawnRate: lowerLevel.foodSpawnRate + (upperLevel.foodSpawnRate - lowerLevel.foodSpawnRate) * factor,
      description: `Custom (${Math.round(targetDifficulty * 100)}%)`
    };
  }

  /**
   * Manually override difficulty level
   */
  public setDifficulty(difficulty: number): void {
    const clampedDifficulty = Math.max(this.minDifficulty, Math.min(this.maxDifficulty, difficulty));
    
    if (Math.abs(clampedDifficulty - this.currentDifficulty) > 0.01) {
      const oldDifficulty = this.currentDifficulty;
      this.currentDifficulty = clampedDifficulty;
      this.updateDifficultyFeedback(oldDifficulty, clampedDifficulty);
    }
  }

  /**
   * Get current difficulty level
   */
  public getCurrentDifficulty(): number {
    return this.currentDifficulty;
  }

  /**
   * Get visual feedback for difficulty changes
   */
  public getDifficultyFeedback(): Readonly<DifficultyFeedback> {
    return { ...this.difficultyFeedback };
  }

  /**
   * Get difficulty scaling statistics
   */
  public getScalingStats(): {
    currentDifficulty: number;
    difficultyDescription: string;
    totalAdjustments: number;
    averagePerformance: number;
    performanceTrend: 'improving' | 'declining' | 'stable';
    timeSinceLastAdjustment: number;
  } {
    const recentPerformance = this.calculateRecentPerformanceTrend();
    const difficultyLevel = this.getDifficultyLevel();
    
    // Calculate performance trend
    let performanceTrend: 'improving' | 'declining' | 'stable' = 'stable';
    if (this.performanceHistory.length >= 6) {
      const firstHalf = this.performanceHistory.slice(0, Math.floor(this.performanceHistory.length / 2));
      const secondHalf = this.performanceHistory.slice(Math.floor(this.performanceHistory.length / 2));
      
      const firstHalfAvg = firstHalf.reduce((sum, m) => sum + this.calculateSkillLevel(m), 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, m) => sum + this.calculateSkillLevel(m), 0) / secondHalf.length;
      
      const difference = secondHalfAvg - firstHalfAvg;
      if (difference > 0.1) {
        performanceTrend = 'improving';
      } else if (difference < -0.1) {
        performanceTrend = 'declining';
      }
    }

    return {
      currentDifficulty: this.currentDifficulty,
      difficultyDescription: difficultyLevel.description,
      totalAdjustments: this.gameHistory.length,
      averagePerformance: recentPerformance,
      performanceTrend,
      timeSinceLastAdjustment: Date.now() - this.lastAdjustment
    };
  }

  /**
   * Get performance history for analysis
   */
  public getPerformanceHistory(): ReadonlyArray<PerformanceMetrics> {
    return [...this.performanceHistory];
  }

  /**
   * Get difficulty adjustment history
   */
  public getDifficultyHistory(): ReadonlyArray<{ difficulty: number; performance: number; timestamp: number }> {
    return [...this.gameHistory];
  }

  /**
   * Reset difficulty scaling system
   */
  public reset(): void {
    this.currentDifficulty = 0.5;
    this.performanceHistory = [];
    this.gameHistory = [];
    this.lastAdjustment = 0;
    this.difficultyFeedback.isVisible = false;
  }

  /**
   * Configure scaling parameters
   */
  public configure(config: {
    minDifficulty?: number;
    maxDifficulty?: number;
    scalingFactor?: number;
    assessmentWindow?: number;
    adjustmentCooldown?: number;
  }): void {
    if (config.minDifficulty !== undefined) {
      this.minDifficulty = Math.max(0, Math.min(1, config.minDifficulty));
    }
    if (config.maxDifficulty !== undefined) {
      this.maxDifficulty = Math.max(0, Math.min(1, config.maxDifficulty));
    }
    if (config.scalingFactor !== undefined) {
      this.scalingFactor = Math.max(0.01, Math.min(0.5, config.scalingFactor));
    }
    if (config.assessmentWindow !== undefined) {
      this.assessmentWindow = Math.max(1, Math.min(20, config.assessmentWindow));
    }
    if (config.adjustmentCooldown !== undefined) {
      this.adjustmentCooldown = Math.max(1000, config.adjustmentCooldown);
    }
    
    // Ensure current difficulty is within new bounds
    this.currentDifficulty = Math.max(this.minDifficulty, Math.min(this.maxDifficulty, this.currentDifficulty));
  }
}