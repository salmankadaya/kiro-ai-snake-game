/**
 * Game session statistics
 */
interface GameSession {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  playerScore: number;
  aiScore: number;
  playerMaxLength: number;
  aiMaxLength: number;
  foodCollected: number;
  powerUpsUsed: number;
  obstaclesEncountered: number;
  winner: 'player' | 'ai' | 'draw';
  difficulty: number;
  averageReactionTime: number;
}

/**
 * Aggregated statistics over multiple sessions
 */
interface AggregatedStats {
  totalGames: number;
  totalPlayTime: number;
  averageGameDuration: number;
  totalScore: number;
  averageScore: number;
  highScore: number;
  winRate: number;
  averageReactionTime: number;
  skillProgression: number[];
  difficultyProgression: number[];
  foodEfficiency: number;
  survivalRate: number;
}

/**
 * AI learning progress metrics
 */
interface AILearningProgress {
  totalDecisionsMade: number;
  predictionAccuracy: number;
  adaptationRate: number;
  strategiesLearned: string[];
  confidenceLevel: number;
  learningEfficiency: number;
  patternRecognitionScore: number;
}

/**
 * Trend analysis data
 */
interface TrendAnalysis {
  skillTrend: 'improving' | 'declining' | 'stable';
  performanceTrend: 'improving' | 'declining' | 'stable';
  difficultyTrend: 'increasing' | 'decreasing' | 'stable';
  recentImprovement: number;
  projectedSkillLevel: number;
  recommendedActions: string[];
}

/**
 * Statistics tracker that records gameplay metrics and AI learning progress
 * Provides comprehensive analytics and trend analysis for skill progression
 */
export class StatisticsTracker {
  private sessions: GameSession[] = [];
  private currentSession: Partial<GameSession> | null = null;
  private aiLearningData: AILearningProgress;
  private reactionTimes: number[] = [];
  private skillMeasurements: { timestamp: number; skill: number }[] = [];
  private difficultyHistory: { timestamp: number; difficulty: number }[] = [];

  constructor() {
    this.aiLearningData = this.initializeAILearningData();
  }

  /**
   * Initialize AI learning progress data
   */
  private initializeAILearningData(): AILearningProgress {
    return {
      totalDecisionsMade: 0,
      predictionAccuracy: 0,
      adaptationRate: 0,
      strategiesLearned: [],
      confidenceLevel: 0,
      learningEfficiency: 0,
      patternRecognitionScore: 0
    };
  }

  /**
   * Start tracking a new game session
   */
  public startSession(difficulty: number): string {
    const sessionId = this.generateSessionId();
    
    this.currentSession = {
      id: sessionId,
      startTime: Date.now(),
      playerScore: 0,
      aiScore: 0,
      playerMaxLength: 1,
      aiMaxLength: 1,
      foodCollected: 0,
      powerUpsUsed: 0,
      obstaclesEncountered: 0,
      difficulty,
      averageReactionTime: 0
    };

    return sessionId;
  }

  /**
   * End the current game session
   */
  public endSession(winner: 'player' | 'ai' | 'draw'): GameSession | null {
    if (!this.currentSession || !this.currentSession.startTime) {
      return null;
    }

    const endTime = Date.now();
    const duration = endTime - this.currentSession.startTime;

    const completedSession: GameSession = {
      id: this.currentSession.id || this.generateSessionId(),
      startTime: this.currentSession.startTime,
      endTime,
      duration,
      playerScore: this.currentSession.playerScore || 0,
      aiScore: this.currentSession.aiScore || 0,
      playerMaxLength: this.currentSession.playerMaxLength || 1,
      aiMaxLength: this.currentSession.aiMaxLength || 1,
      foodCollected: this.currentSession.foodCollected || 0,
      powerUpsUsed: this.currentSession.powerUpsUsed || 0,
      obstaclesEncountered: this.currentSession.obstaclesEncountered || 0,
      winner,
      difficulty: this.currentSession.difficulty || 0.5,
      averageReactionTime: this.calculateSessionAverageReactionTime()
    };

    this.sessions.push(completedSession);
    this.currentSession = null;

    // Limit session history
    if (this.sessions.length > 1000) {
      this.sessions.shift();
    }

    return completedSession;
  }

  /**
   * Update current session statistics
   */
  public updateSession(updates: {
    playerScore?: number;
    aiScore?: number;
    playerLength?: number;
    aiLength?: number;
    foodCollected?: number;
    powerUpsUsed?: number;
    obstaclesEncountered?: number;
  }): void {
    if (!this.currentSession) return;

    if (updates.playerScore !== undefined) {
      this.currentSession.playerScore = updates.playerScore;
    }
    if (updates.aiScore !== undefined) {
      this.currentSession.aiScore = updates.aiScore;
    }
    if (updates.playerLength !== undefined) {
      this.currentSession.playerMaxLength = Math.max(
        this.currentSession.playerMaxLength || 1,
        updates.playerLength
      );
    }
    if (updates.aiLength !== undefined) {
      this.currentSession.aiMaxLength = Math.max(
        this.currentSession.aiMaxLength || 1,
        updates.aiLength
      );
    }
    if (updates.foodCollected !== undefined) {
      this.currentSession.foodCollected = updates.foodCollected;
    }
    if (updates.powerUpsUsed !== undefined) {
      this.currentSession.powerUpsUsed = updates.powerUpsUsed;
    }
    if (updates.obstaclesEncountered !== undefined) {
      this.currentSession.obstaclesEncountered = updates.obstaclesEncountered;
    }
  }

  /**
   * Record a reaction time measurement
   */
  public recordReactionTime(reactionTime: number): void {
    this.reactionTimes.push(reactionTime);
    
    // Limit reaction time history
    if (this.reactionTimes.length > 1000) {
      this.reactionTimes.shift();
    }
  }

  /**
   * Record skill level measurement
   */
  public recordSkillMeasurement(skillLevel: number): void {
    this.skillMeasurements.push({
      timestamp: Date.now(),
      skill: skillLevel
    });

    // Limit skill measurement history
    if (this.skillMeasurements.length > 500) {
      this.skillMeasurements.shift();
    }
  }

  /**
   * Record difficulty level change
   */
  public recordDifficultyChange(difficulty: number): void {
    this.difficultyHistory.push({
      timestamp: Date.now(),
      difficulty
    });

    // Limit difficulty history
    if (this.difficultyHistory.length > 500) {
      this.difficultyHistory.shift();
    }
  }

  /**
   * Update AI learning progress
   */
  public updateAILearning(updates: {
    decisionsMade?: number;
    predictionAccuracy?: number;
    adaptationRate?: number;
    newStrategy?: string;
    confidenceLevel?: number;
    patternRecognitionScore?: number;
  }): void {
    if (updates.decisionsMade !== undefined) {
      this.aiLearningData.totalDecisionsMade += updates.decisionsMade;
    }
    if (updates.predictionAccuracy !== undefined) {
      this.aiLearningData.predictionAccuracy = updates.predictionAccuracy;
    }
    if (updates.adaptationRate !== undefined) {
      this.aiLearningData.adaptationRate = updates.adaptationRate;
    }
    if (updates.newStrategy && !this.aiLearningData.strategiesLearned.includes(updates.newStrategy)) {
      this.aiLearningData.strategiesLearned.push(updates.newStrategy);
    }
    if (updates.confidenceLevel !== undefined) {
      this.aiLearningData.confidenceLevel = updates.confidenceLevel;
    }
    if (updates.patternRecognitionScore !== undefined) {
      this.aiLearningData.patternRecognitionScore = updates.patternRecognitionScore;
    }

    // Calculate learning efficiency
    this.aiLearningData.learningEfficiency = this.calculateLearningEfficiency();
  }

  /**
   * Get aggregated statistics
   */
  public getAggregatedStats(): AggregatedStats {
    if (this.sessions.length === 0) {
      return this.getEmptyStats();
    }

    const totalGames = this.sessions.length;
    const totalPlayTime = this.sessions.reduce((sum, session) => sum + session.duration, 0);
    const totalScore = this.sessions.reduce((sum, session) => sum + session.playerScore, 0);
    const wins = this.sessions.filter(session => session.winner === 'player').length;
    
    const recentSessions = this.sessions.slice(-20); // Last 20 games
    const skillProgression = this.skillMeasurements.slice(-20).map(m => m.skill);
    const difficultyProgression = this.difficultyHistory.slice(-20).map(d => d.difficulty);

    return {
      totalGames,
      totalPlayTime,
      averageGameDuration: totalPlayTime / totalGames,
      totalScore,
      averageScore: totalScore / totalGames,
      highScore: Math.max(...this.sessions.map(s => s.playerScore)),
      winRate: wins / totalGames,
      averageReactionTime: this.calculateOverallAverageReactionTime(),
      skillProgression,
      difficultyProgression,
      foodEfficiency: this.calculateFoodEfficiency(),
      survivalRate: this.calculateSurvivalRate()
    };
  }

  /**
   * Get AI learning progress
   */
  public getAILearningProgress(): Readonly<AILearningProgress> {
    return { ...this.aiLearningData };
  }

  /**
   * Get trend analysis
   */
  public getTrendAnalysis(): TrendAnalysis {
    const recentSessions = this.sessions.slice(-10);
    const recentSkills = this.skillMeasurements.slice(-10);
    const recentDifficulties = this.difficultyHistory.slice(-10);

    return {
      skillTrend: this.calculateTrend(recentSkills.map(s => s.skill)),
      performanceTrend: this.calculateTrend(recentSessions.map(s => s.playerScore)),
      difficultyTrend: this.calculateDifficultyTrend(recentDifficulties.map(d => d.difficulty)),
      recentImprovement: this.calculateRecentImprovement(),
      projectedSkillLevel: this.projectSkillLevel(),
      recommendedActions: this.generateRecommendations()
    };
  }

  /**
   * Get detailed performance statistics
   */
  public getDetailedStats(): {
    sessions: ReadonlyArray<GameSession>;
    currentSession: Readonly<Partial<GameSession>> | null;
    reactionTimeStats: {
      average: number;
      best: number;
      worst: number;
      recent: number[];
    };
    skillProgression: ReadonlyArray<{ timestamp: number; skill: number }>;
    difficultyProgression: ReadonlyArray<{ timestamp: number; difficulty: number }>;
  } {
    const reactionTimeStats = {
      average: this.calculateOverallAverageReactionTime(),
      best: this.reactionTimes.length > 0 ? Math.min(...this.reactionTimes) : 0,
      worst: this.reactionTimes.length > 0 ? Math.max(...this.reactionTimes) : 0,
      recent: this.reactionTimes.slice(-20)
    };

    return {
      sessions: [...this.sessions],
      currentSession: this.currentSession ? { ...this.currentSession } : null,
      reactionTimeStats,
      skillProgression: [...this.skillMeasurements],
      difficultyProgression: [...this.difficultyHistory]
    };
  }

  /**
   * Export statistics to JSON format
   */
  public exportToJSON(): string {
    const exportData = {
      sessions: this.sessions,
      aiLearningData: this.aiLearningData,
      skillMeasurements: this.skillMeasurements,
      difficultyHistory: this.difficultyHistory,
      reactionTimes: this.reactionTimes,
      exportTimestamp: Date.now(),
      version: '1.0'
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import statistics from JSON format
   */
  public importFromJSON(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);
      
      if (data.sessions && Array.isArray(data.sessions)) {
        this.sessions = data.sessions;
      }
      if (data.aiLearningData) {
        this.aiLearningData = { ...this.aiLearningData, ...data.aiLearningData };
      }
      if (data.skillMeasurements && Array.isArray(data.skillMeasurements)) {
        this.skillMeasurements = data.skillMeasurements;
      }
      if (data.difficultyHistory && Array.isArray(data.difficultyHistory)) {
        this.difficultyHistory = data.difficultyHistory;
      }
      if (data.reactionTimes && Array.isArray(data.reactionTimes)) {
        this.reactionTimes = data.reactionTimes;
      }

      return true;
    } catch (error) {
      console.error('Failed to import statistics:', error);
      return false;
    }
  }

  /**
   * Reset all statistics
   */
  public reset(): void {
    this.sessions = [];
    this.currentSession = null;
    this.aiLearningData = this.initializeAILearningData();
    this.reactionTimes = [];
    this.skillMeasurements = [];
    this.difficultyHistory = [];
  }

  /**
   * Helper methods
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private calculateSessionAverageReactionTime(): number {
    const sessionReactionTimes = this.reactionTimes.slice(-50); // Last 50 measurements
    return sessionReactionTimes.length > 0
      ? sessionReactionTimes.reduce((sum, time) => sum + time, 0) / sessionReactionTimes.length
      : 0;
  }

  private calculateOverallAverageReactionTime(): number {
    return this.reactionTimes.length > 0
      ? this.reactionTimes.reduce((sum, time) => sum + time, 0) / this.reactionTimes.length
      : 0;
  }

  private calculateFoodEfficiency(): number {
    if (this.sessions.length === 0) return 0;
    
    const totalFood = this.sessions.reduce((sum, session) => sum + session.foodCollected, 0);
    const totalTime = this.sessions.reduce((sum, session) => sum + session.duration, 0);
    
    return totalTime > 0 ? (totalFood * 60000) / totalTime : 0; // Food per minute
  }

  private calculateSurvivalRate(): number {
    if (this.sessions.length === 0) return 0;
    
    const totalDuration = this.sessions.reduce((sum, session) => sum + session.duration, 0);
    const averageDuration = totalDuration / this.sessions.length;
    
    // Normalize to 0-1 scale (assuming 5 minutes is excellent survival)
    return Math.min(averageDuration / 300000, 1);
  }

  private calculateLearningEfficiency(): number {
    const decisions = this.aiLearningData.totalDecisionsMade;
    const accuracy = this.aiLearningData.predictionAccuracy;
    const strategies = this.aiLearningData.strategiesLearned.length;
    
    if (decisions === 0) return 0;
    
    // Combine factors for learning efficiency score
    const accuracyScore = accuracy * 0.5;
    const strategyScore = Math.min(strategies / 10, 1) * 0.3;
    const experienceScore = Math.min(decisions / 10000, 1) * 0.2;
    
    return accuracyScore + strategyScore + experienceScore;
  }

  private calculateTrend(values: number[]): 'improving' | 'declining' | 'stable' {
    if (values.length < 3) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    
    const difference = secondAvg - firstAvg;
    const threshold = Math.abs(firstAvg) * 0.1; // 10% change threshold
    
    if (difference > threshold) return 'improving';
    if (difference < -threshold) return 'declining';
    return 'stable';
  }

  private calculateDifficultyTrend(values: number[]): 'increasing' | 'decreasing' | 'stable' {
    const trend = this.calculateTrend(values);
    switch (trend) {
      case 'improving': return 'increasing';
      case 'declining': return 'decreasing';
      default: return 'stable';
    }
  }

  private calculateRecentImprovement(): number {
    if (this.skillMeasurements.length < 5) return 0;
    
    const recent = this.skillMeasurements.slice(-5);
    const older = this.skillMeasurements.slice(-10, -5);
    
    if (older.length === 0) return 0;
    
    const recentAvg = recent.reduce((sum, m) => sum + m.skill, 0) / recent.length;
    const olderAvg = older.reduce((sum, m) => sum + m.skill, 0) / older.length;
    
    return recentAvg - olderAvg;
  }

  private projectSkillLevel(): number {
    if (this.skillMeasurements.length < 3) return 0.5;
    
    const recent = this.skillMeasurements.slice(-5);
    const trend = this.calculateTrend(recent.map(m => m.skill));
    const currentSkill = recent[recent.length - 1].skill;
    
    switch (trend) {
      case 'improving': return Math.min(currentSkill + 0.1, 1.0);
      case 'declining': return Math.max(currentSkill - 0.1, 0.0);
      default: return currentSkill;
    }
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    const stats = this.getAggregatedStats();
    const trends = this.getTrendAnalysis();
    
    if (stats.winRate < 0.3) {
      recommendations.push('Focus on survival - avoid risky moves near walls');
    }
    
    if (stats.averageReactionTime > 500) {
      recommendations.push('Practice faster reactions - try to respond within 300ms');
    }
    
    if (trends.skillTrend === 'declining') {
      recommendations.push('Take a break and return refreshed');
    }
    
    if (stats.foodEfficiency < 5) {
      recommendations.push('Improve food collection efficiency');
    }
    
    if (this.aiLearningData.predictionAccuracy > 0.8) {
      recommendations.push('Try varying your strategy - the AI is learning your patterns');
    }
    
    return recommendations;
  }

  private getEmptyStats(): AggregatedStats {
    return {
      totalGames: 0,
      totalPlayTime: 0,
      averageGameDuration: 0,
      totalScore: 0,
      averageScore: 0,
      highScore: 0,
      winRate: 0,
      averageReactionTime: 0,
      skillProgression: [],
      difficultyProgression: [],
      foodEfficiency: 0,
      survivalRate: 0
    };
  }
}