import { GameController } from './GameController';
import { GameEngine } from '../engine/GameEngine';
import { GameRenderer } from '../rendering/GameRenderer';
import { PatternLearningEngine } from '../ai/PatternLearningEngine';
import { AISnakeController } from '../ai/AISnakeController';
import { ContentGenerator } from '../ai/ContentGenerator';
import { DifficultyScaler } from '../ai/DifficultyScaler';
import { StatisticsTracker } from '../data/StatisticsTracker';
import { SaveManager } from '../data/SaveManager';
import { ConfigManager } from '../data/ConfigManager';
import { Direction, GameState } from '../types/core';

/**
 * Main AI Snake Game application that integrates all systems
 * Orchestrates the complete game flow and manages system interactions
 */
export class AISnakeGame {
  private gameController!: GameController;
  private gameEngine!: GameEngine;
  private gameRenderer!: GameRenderer;
  private patternLearningEngine!: PatternLearningEngine;
  private aiSnakeController!: AISnakeController;
  private contentGenerator!: ContentGenerator;
  private difficultyScaler!: DifficultyScaler;
  private statisticsTracker!: StatisticsTracker;
  private saveManager!: SaveManager;
  private configManager: ConfigManager;

  private canvas: HTMLCanvasElement;
  private isInitialized = false;
  private currentSessionId: string | null = null;
  private lastAIDecisionTime = 0;
  private aiDecisionInterval = 200; // AI makes decisions every 200ms

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    
    // Initialize configuration first
    this.configManager = new ConfigManager();
    
    // Initialize core systems
    this.initializeSystems();
    
    // Set up system integrations
    this.setupSystemIntegrations();
  }

  /**
   * Initialize all game systems
   */
  private initializeSystems(): void {
    const gameConfig = this.configManager.getGameConfig();
    const aiConfig = this.configManager.getAIConfig();
    const difficultyConfig = this.configManager.getDifficultyConfig();

    // Initialize game controller and engine
    this.gameController = new GameController(gameConfig.boardWidth, gameConfig.boardHeight);
    this.gameEngine = this.gameController.getGameEngine();

    // Initialize renderer
    this.gameRenderer = new GameRenderer(this.canvas, gameConfig.boardWidth, gameConfig.boardHeight);

    // Initialize AI systems
    this.patternLearningEngine = new PatternLearningEngine(
      aiConfig.patternMemorySize,
      aiConfig.learningRate,
      aiConfig.adaptationRate
    );

    this.aiSnakeController = new AISnakeController(
      this.gameEngine['gameBoard'], // Access private member for integration
      this.patternLearningEngine,
      aiConfig.decisionTimeout,
      aiConfig.explorationRate
    );

    this.contentGenerator = new ContentGenerator(this.gameEngine['gameBoard']);

    this.difficultyScaler = new DifficultyScaler(
      0.5, // Initial difficulty
      difficultyConfig.minDifficulty,
      difficultyConfig.maxDifficulty,
      difficultyConfig.scalingFactor,
      difficultyConfig.assessmentWindow
    );

    // Initialize data management systems
    this.statisticsTracker = new StatisticsTracker();
    this.saveManager = new SaveManager();
  }

  /**
   * Set up integrations between systems
   */
  private setupSystemIntegrations(): void {
    // Configure hot-reload for configuration changes
    this.configManager.addConfigWatcher('main-game', (config) => {
      this.handleConfigurationChange(config);
    });

    // Set up input handling integration
    const inputHandler = this.gameController.getInputHandler();
    inputHandler.setDirectionChangeCallback((direction: Direction) => {
      this.handlePlayerInput(direction);
    });
  }

  /**
   * Initialize the game application
   */
  public async initialize(): Promise<void> {
    try {
      // Load configuration
      await this.configManager.loadConfig();

      // Load saved data
      await this.loadSavedData();

      // Set up auto-save
      this.saveManager.setAutoSave(true, 30000);

      this.isInitialized = true;
      console.log('AI Snake Game initialized successfully');
    } catch (error) {
      console.error('Failed to initialize game:', error);
      throw error;
    }
  }

  /**
   * Start a new game session
   */
  public startNewGame(): void {
    if (!this.isInitialized) {
      console.error('Game not initialized');
      return;
    }

    // Start new session tracking
    const difficulty = this.difficultyScaler.getCurrentDifficulty();
    this.currentSessionId = this.statisticsTracker.startSession(difficulty);

    // Start game controller
    this.gameController.startNewGame();

    // Reset AI systems for new game
    this.patternLearningEngine.reset();
    
    // Start main game loop
    this.startGameLoop();

    console.log('New game started with session ID:', this.currentSessionId);
  }

  /**
   * Main game loop that coordinates all systems
   */
  private startGameLoop(): void {
    const gameLoop = () => {
      if (!this.gameController.isGameActive()) {
        return; // Game ended or paused
      }

      const currentTime = Date.now();
      const gameState = this.gameEngine.getGameState();

      // Update AI decision making
      if (currentTime - this.lastAIDecisionTime > this.aiDecisionInterval) {
        this.updateAIDecision(gameState);
        this.lastAIDecisionTime = currentTime;
      }

      // Update dynamic content generation
      this.updateDynamicContent(gameState);

      // Update difficulty scaling
      this.updateDifficultyScaling(gameState);

      // Update statistics tracking
      this.updateStatisticsTracking(gameState);

      // Update renderer
      this.gameRenderer.update(16); // Assume 60 FPS
      this.gameRenderer.render(gameState, this.gameController.getCurrentState());

      // Continue game loop
      requestAnimationFrame(gameLoop);
    };

    requestAnimationFrame(gameLoop);
  }

  /**
   * Update AI decision making
   */
  private updateAIDecision(gameState: GameState): void {
    try {
      // Get AI decision
      const aiDecision = this.aiSnakeController.makeDecision(gameState);
      
      // Apply decision to game engine
      if (gameState.aiSnake.direction !== aiDecision) {
        // Change AI snake direction
        gameState.aiSnake.direction = aiDecision;
      }

      // Update AI learning statistics
      this.statisticsTracker.updateAILearning({
        decisionsMade: 1,
        predictionAccuracy: this.patternLearningEngine.getAIModel().confidence,
        confidenceLevel: this.patternLearningEngine.getAIModel().confidence
      });
    } catch (error) {
      console.error('Error in AI decision making:', error);
    }
  }

  /**
   * Update dynamic content generation
   */
  private updateDynamicContent(gameState: GameState): void {
    try {
      const contentUpdates = this.contentGenerator.updateContent(gameState);
      
      // Apply new obstacles
      gameState.obstacles.push(...contentUpdates.newObstacles);
      
      // Apply new power-ups
      gameState.powerUps.push(...contentUpdates.newPowerUps);
      
      // Remove expired content
      gameState.obstacles = gameState.obstacles.filter(obs => 
        !contentUpdates.removedObstacles.includes(obs.position.x + ',' + obs.position.y)
      );
      
      gameState.powerUps = gameState.powerUps.filter(pu => 
        !contentUpdates.removedPowerUps.includes(pu.position.x + ',' + pu.position.y)
      );

      // Update statistics
      this.statisticsTracker.updateSession({
        obstaclesEncountered: gameState.obstacles.length,
        powerUpsUsed: contentUpdates.newPowerUps.length
      });
    } catch (error) {
      console.error('Error in dynamic content generation:', error);
    }
  }

  /**
   * Update difficulty scaling
   */
  private updateDifficultyScaling(gameState: GameState): void {
    try {
      // Analyze current performance
      const performanceMetrics = {
        score: gameState.score,
        survivalTime: gameState.gameTime,
        averageReactionTime: 200, // Would come from input handler
        foodCollected: Math.floor(gameState.score / 10),
        deathCount: 0, // Would be tracked separately
        averageSnakeLength: gameState.playerSnake.length,
        decisionAccuracy: 0.7 // Would come from pattern analysis
      };

      const skillLevel = this.difficultyScaler.analyzePerformance(performanceMetrics);
      
      // Update difficulty if needed
      const difficultyChanged = this.difficultyScaler.updateDifficulty();
      
      if (difficultyChanged) {
        const newDifficulty = this.difficultyScaler.getCurrentDifficulty();
        const difficultyLevel = this.difficultyScaler.getDifficultyLevel();
        
        // Apply difficulty changes to AI
        this.aiSnakeController.setExplorationRate(difficultyLevel.aiIntelligence);
        
        // Update content generation rules
        this.contentGenerator.updateRules({
          obstacleSpawnRate: difficultyLevel.obstacleFrequency,
          powerUpSpawnRate: difficultyLevel.powerUpFrequency,
          difficultyMultiplier: difficultyLevel.level
        });

        // Record difficulty change
        this.statisticsTracker.recordDifficultyChange(newDifficulty);
      }

      // Record skill measurement
      this.statisticsTracker.recordSkillMeasurement(skillLevel);
    } catch (error) {
      console.error('Error in difficulty scaling:', error);
    }
  }

  /**
   * Update statistics tracking
   */
  private updateStatisticsTracking(gameState: GameState): void {
    try {
      // Update current session
      this.statisticsTracker.updateSession({
        playerScore: gameState.score,
        aiScore: gameState.aiSnake.length * 10,
        playerLength: gameState.playerSnake.length,
        aiLength: gameState.aiSnake.length,
        foodCollected: Math.floor(gameState.score / 10)
      });

      // Check for game end
      if (!gameState.isGameActive && this.currentSessionId) {
        const winner = this.determineWinner(gameState);
        this.statisticsTracker.endSession(winner);
        this.currentSessionId = null;
      }
    } catch (error) {
      console.error('Error in statistics tracking:', error);
    }
  }

  /**
   * Handle player input and integrate with learning
   */
  private handlePlayerInput(direction: Direction): void {
    if (!this.gameController.isGameActive()) return;

    const gameState = this.gameEngine.getGameState();
    const reactionTime = Date.now() - this.lastAIDecisionTime; // Simplified

    // Record player movement for pattern learning
    const gameSnapshot = {
      playerPosition: gameState.playerSnake.segments[0] || { x: 0, y: 0 },
      aiPosition: gameState.aiSnake.segments[0] || { x: 0, y: 0 },
      foodPositions: gameState.food,
      obstaclePositions: gameState.obstacles.map(obs => obs.position),
      timestamp: Date.now()
    };

    this.patternLearningEngine.recordPlayerMovement(direction, gameSnapshot, reactionTime);
    this.statisticsTracker.recordReactionTime(reactionTime);
  }

  /**
   * Handle configuration changes
   */
  private handleConfigurationChange(config: any): void {
    console.log('Configuration updated:', config);
    
    // Update AI parameters
    if (config.ai) {
      // Update pattern learning engine parameters
      // Update AI controller parameters
    }
    
    // Update game parameters
    if (config.game) {
      // Update game speed, board size, etc.
    }
    
    // Update difficulty parameters
    if (config.difficulty) {
      this.difficultyScaler.configure({
        minDifficulty: config.difficulty.minDifficulty,
        maxDifficulty: config.difficulty.maxDifficulty,
        scalingFactor: config.difficulty.scalingFactor,
        assessmentWindow: config.difficulty.assessmentWindow
      });
    }
  }

  /**
   * Load saved data from previous sessions
   */
  private async loadSavedData(): Promise<void> {
    try {
      // Load AI learning data
      const aiData = await this.saveManager.loadAIData();
      if (aiData) {
        // Apply loaded AI model to pattern learning engine
        console.log('Loaded AI learning data');
      }

      // Load statistics
      const statistics = await this.saveManager.loadStatistics();
      if (statistics) {
        this.statisticsTracker.importFromJSON(JSON.stringify(statistics));
        console.log('Loaded statistics data');
      }
    } catch (error) {
      console.error('Error loading saved data:', error);
    }
  }

  /**
   * Save current game progress
   */
  public async saveProgress(): Promise<boolean> {
    try {
      const gameState = this.gameEngine.getGameState();
      const aiModel = this.patternLearningEngine.getAIModel();
      const statistics = this.statisticsTracker.getDetailedStats();

      // Save game state
      const gameStateSaved = await this.saveManager.saveGameState(gameState);
      
      // Save AI learning data
      const aiDataSaved = await this.saveManager.saveAIData(aiModel);
      
      // Save statistics
      const statisticsSaved = await this.saveManager.saveStatistics(statistics);

      return gameStateSaved && aiDataSaved && statisticsSaved;
    } catch (error) {
      console.error('Error saving progress:', error);
      return false;
    }
  }

  /**
   * Export game data
   */
  public async exportGameData(): Promise<string | null> {
    return await this.saveManager.exportAllData();
  }

  /**
   * Import game data
   */
  public async importGameData(jsonData: string): Promise<boolean> {
    return await this.saveManager.importAllData(jsonData);
  }

  /**
   * Get current game statistics
   */
  public getGameStatistics(): {
    aggregated: any;
    aiLearning: any;
    trends: any;
    difficulty: any;
  } {
    return {
      aggregated: this.statisticsTracker.getAggregatedStats(),
      aiLearning: this.statisticsTracker.getAILearningProgress(),
      trends: this.statisticsTracker.getTrendAnalysis(),
      difficulty: this.difficultyScaler.getScalingStats()
    };
  }

  /**
   * Get AI thinking indicators for visualization
   */
  public getAIThinkingIndicators(): any {
    return this.aiSnakeController.getThinkingIndicators();
  }

  /**
   * Pause the game
   */
  public pauseGame(): void {
    this.gameController.pauseGame();
  }

  /**
   * Resume the game
   */
  public resumeGame(): void {
    this.gameController.resumeGame();
    if (this.gameController.isGameActive()) {
      this.startGameLoop();
    }
  }

  /**
   * End current game
   */
  public endGame(): void {
    this.gameController.endGame();
    
    if (this.currentSessionId) {
      const gameState = this.gameEngine.getGameState();
      const winner = this.determineWinner(gameState);
      this.statisticsTracker.endSession(winner);
      this.currentSessionId = null;
    }
  }

  /**
   * Determine winner of the game
   */
  private determineWinner(gameState: GameState): 'player' | 'ai' | 'draw' {
    if (gameState.playerSnake.length > gameState.aiSnake.length) {
      return 'player';
    } else if (gameState.aiSnake.length > gameState.playerSnake.length) {
      return 'ai';
    } else {
      return 'draw';
    }
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    this.gameController.destroy();
    this.saveManager.destroy();
    this.configManager.destroy();
    
    if (this.currentSessionId) {
      this.endGame();
    }
  }
}