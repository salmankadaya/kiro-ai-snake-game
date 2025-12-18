import { GameEngine } from '../engine/GameEngine';
import { InputHandler } from '../input/InputHandler';
import { Direction } from '../types/core';

/**
 * Game states for state management
 */
export enum GameControllerState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

/**
 * Main game controller that manages game state transitions and coordinates systems
 * Handles the complete game lifecycle and user interactions
 */
export class GameController {
  private gameEngine: GameEngine;
  private inputHandler: InputHandler;
  private currentState: GameControllerState;
  private gameLoopId: number | null = null;
  private readonly targetFPS = 60;
  private readonly frameTime = 1000 / this.targetFPS;
  private lastUpdateTime = 0;

  constructor(boardWidth: number = 40, boardHeight: number = 30) {
    this.gameEngine = new GameEngine(boardWidth, boardHeight);
    this.inputHandler = new InputHandler();
    this.currentState = GameControllerState.MENU;
    
    this.setupInputHandlers();
  }

  /**
   * Set up input event handlers
   */
  private setupInputHandlers(): void {
    // Direction change handler
    this.inputHandler.setDirectionChangeCallback((direction: Direction) => {
      if (this.currentState === GameControllerState.PLAYING) {
        this.gameEngine.changePlayerDirection(direction);
      }
    });

    // Game control handlers
    this.inputHandler.registerKeyCallback('Space', () => {
      this.handleSpaceKey();
    });

    this.inputHandler.registerKeyCallback('Escape', () => {
      this.handleEscapeKey();
    });

    this.inputHandler.registerKeyCallback('Enter', () => {
      this.handleEnterKey();
    });
  }

  /**
   * Handle space key press (context-dependent)
   */
  private handleSpaceKey(): void {
    switch (this.currentState) {
      case GameControllerState.MENU:
        this.startNewGame();
        break;
      case GameControllerState.PLAYING:
        this.pauseGame();
        break;
      case GameControllerState.PAUSED:
        this.resumeGame();
        break;
      case GameControllerState.GAME_OVER:
        this.startNewGame();
        break;
    }
  }

  /**
   * Handle escape key press
   */
  private handleEscapeKey(): void {
    switch (this.currentState) {
      case GameControllerState.PLAYING:
        this.pauseGame();
        break;
      case GameControllerState.PAUSED:
        this.returnToMenu();
        break;
    }
  }

  /**
   * Handle enter key press
   */
  private handleEnterKey(): void {
    switch (this.currentState) {
      case GameControllerState.MENU:
        this.startNewGame();
        break;
      case GameControllerState.GAME_OVER:
        this.startNewGame();
        break;
    }
  }

  /**
   * Start a new game
   */
  public startNewGame(): void {
    this.gameEngine.resetGame();
    this.currentState = GameControllerState.PLAYING;
    this.startGameLoop();
    this.gameEngine.startGame();
  }

  /**
   * Pause the current game
   */
  public pauseGame(): void {
    if (this.currentState === GameControllerState.PLAYING) {
      this.currentState = GameControllerState.PAUSED;
      this.gameEngine.stopGame();
      this.stopGameLoop();
    }
  }

  /**
   * Resume the paused game
   */
  public resumeGame(): void {
    if (this.currentState === GameControllerState.PAUSED) {
      this.currentState = GameControllerState.PLAYING;
      this.startGameLoop();
      this.gameEngine.startGame();
    }
  }

  /**
   * End the current game
   */
  public endGame(): void {
    this.currentState = GameControllerState.GAME_OVER;
    this.gameEngine.stopGame();
    this.stopGameLoop();
  }

  /**
   * Return to main menu
   */
  public returnToMenu(): void {
    this.currentState = GameControllerState.MENU;
    this.gameEngine.stopGame();
    this.stopGameLoop();
  }

  /**
   * Start the main game loop at 60 FPS
   */
  private startGameLoop(): void {
    this.lastUpdateTime = performance.now();
    this.gameLoopId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  /**
   * Stop the game loop
   */
  private stopGameLoop(): void {
    if (this.gameLoopId !== null) {
      cancelAnimationFrame(this.gameLoopId);
      this.gameLoopId = null;
    }
  }

  /**
   * Main game loop - runs at 60 FPS
   */
  private gameLoop(currentTime: number): void {
    const deltaTime = currentTime - this.lastUpdateTime;

    if (deltaTime >= this.frameTime) {
      this.update(deltaTime);
      this.lastUpdateTime = currentTime;
    }

    if (this.currentState === GameControllerState.PLAYING) {
      this.gameLoopId = requestAnimationFrame(this.gameLoop.bind(this));
    }
  }

  /**
   * Update game logic
   */
  private update(_deltaTime: number): void {
    // Check if game has ended
    const gameState = this.gameEngine.getGameState();
    if (!gameState.isGameActive && this.currentState === GameControllerState.PLAYING) {
      this.endGame();
    }
  }

  /**
   * Get current game state
   */
  public getCurrentState(): GameControllerState {
    return this.currentState;
  }

  /**
   * Get game engine instance
   */
  public getGameEngine(): GameEngine {
    return this.gameEngine;
  }

  /**
   * Get input handler instance
   */
  public getInputHandler(): InputHandler {
    return this.inputHandler;
  }

  /**
   * Check if game is currently active
   */
  public isGameActive(): boolean {
    return this.currentState === GameControllerState.PLAYING;
  }

  /**
   * Check if game is paused
   */
  public isGamePaused(): boolean {
    return this.currentState === GameControllerState.PAUSED;
  }

  /**
   * Check if game is over
   */
  public isGameOver(): boolean {
    return this.currentState === GameControllerState.GAME_OVER;
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    this.stopGameLoop();
    this.gameEngine.stopGame();
    this.inputHandler.destroy();
  }
}