import { GameState, Snake, Position, Direction } from '../types/core';

/**
 * Core game engine that manages the game loop, state, and coordination between systems
 * Handles timing, state transitions, and orchestrates all game components
 */
export class GameEngine {
  private gameState: GameState;
  private gameLoop: number | null = null;
  private readonly targetFPS = 60;
  private readonly frameTime = 1000 / this.targetFPS;
  private lastFrameTime = 0;
  private gameBoard: GameBoard;
  private collisionDetector: CollisionDetector;

  constructor(boardWidth: number = 40, boardHeight: number = 30) {
    this.gameBoard = new GameBoard(boardWidth, boardHeight);
    this.collisionDetector = new CollisionDetector(this.gameBoard);
    this.gameState = this.initializeGameState();
  }

  /**
   * Initialize a new game state with default values
   */
  private initializeGameState(): GameState {
    const playerSnake: Snake = {
      id: 'player',
      segments: [{ x: 10, y: 15 }],
      direction: Direction.RIGHT,
      length: 1,
      isAI: false,
      color: '#00FF00'
    };

    const aiSnake: Snake = {
      id: 'ai',
      segments: [{ x: 30, y: 15 }],
      direction: Direction.LEFT,
      length: 1,
      isAI: true,
      color: '#FF0000'
    };

    return {
      playerSnake,
      aiSnake,
      food: [this.gameBoard.getRandomValidPosition([playerSnake, aiSnake])],
      obstacles: [],
      powerUps: [],
      score: 0,
      gameTime: 0,
      isGameActive: false
    };
  }

  /**
   * Start the game loop
   */
  public startGame(): void {
    this.gameState.isGameActive = true;
    this.lastFrameTime = performance.now();
    this.gameLoop = requestAnimationFrame(this.update.bind(this));
  }

  /**
   * Stop the game loop
   */
  public stopGame(): void {
    this.gameState.isGameActive = false;
    if (this.gameLoop !== null) {
      cancelAnimationFrame(this.gameLoop);
      this.gameLoop = null;
    }
  }

  /**
   * Pause/unpause the game
   */
  public togglePause(): void {
    if (this.gameState.isGameActive) {
      this.stopGame();
    } else {
      this.startGame();
    }
  }

  /**
   * Main game update loop - runs at 60 FPS
   */
  private update(currentTime: number): void {
    if (!this.gameState.isGameActive) return;

    const deltaTime = currentTime - this.lastFrameTime;
    
    if (deltaTime >= this.frameTime) {
      this.gameState.gameTime += deltaTime;
      
      // Update snake positions
      this.updateSnake(this.gameState.playerSnake);
      this.updateSnake(this.gameState.aiSnake);
      
      // Check for collisions
      this.handleCollisions();
      
      this.lastFrameTime = currentTime;
    }

    if (this.gameState.isGameActive) {
      this.gameLoop = requestAnimationFrame(this.update.bind(this));
    }
  }

  /**
   * Update snake position based on current direction
   */
  private updateSnake(snake: Snake): void {
    const head = snake.segments[0];
    if (!head) return;
    const newHead = this.getNextPosition(head, snake.direction);
    
    snake.segments.unshift(newHead);
    
    // Remove tail if snake hasn't grown
    if (snake.segments.length > snake.length) {
      snake.segments.pop();
    }
  }

  /**
   * Calculate next position based on current position and direction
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

  /**
   * Handle all collision detection and responses
   */
  private handleCollisions(): void {
    // Check player snake collisions
    if (this.collisionDetector.checkWallCollision(this.gameState.playerSnake) ||
        this.collisionDetector.checkSelfCollision(this.gameState.playerSnake) ||
        this.collisionDetector.checkSnakeCollision(this.gameState.playerSnake, this.gameState.aiSnake)) {
      this.endGame();
      return;
    }

    // Check AI snake collisions
    if (this.collisionDetector.checkWallCollision(this.gameState.aiSnake) ||
        this.collisionDetector.checkSelfCollision(this.gameState.aiSnake)) {
      this.endGame();
      return;
    }

    // Check food collisions
    this.checkFoodCollisions();
  }

  /**
   * Check and handle food consumption
   */
  private checkFoodCollisions(): void {
    const playerHead = this.gameState.playerSnake.segments[0];
    const aiHead = this.gameState.aiSnake.segments[0];
    
    if (!playerHead || !aiHead) return;

    this.gameState.food = this.gameState.food.filter(food => {
      if (this.positionsEqual(playerHead, food)) {
        this.growSnake(this.gameState.playerSnake);
        this.gameState.score += 10;
        this.spawnNewFood();
        return false;
      }
      
      if (this.positionsEqual(aiHead, food)) {
        this.growSnake(this.gameState.aiSnake);
        this.spawnNewFood();
        return false;
      }
      
      return true;
    });
  }

  /**
   * Grow a snake by increasing its length
   */
  private growSnake(snake: Snake): void {
    snake.length += 1;
  }

  /**
   * Spawn new food at a random valid location
   */
  private spawnNewFood(): void {
    const newFood = this.gameBoard.getRandomValidPosition([
      this.gameState.playerSnake,
      this.gameState.aiSnake
    ]);
    this.gameState.food.push(newFood);
  }

  /**
   * End the current game
   */
  private endGame(): void {
    this.gameState.isGameActive = false;
    this.stopGame();
  }

  /**
   * Change player snake direction (with validation)
   */
  public changePlayerDirection(newDirection: Direction): void {
    if (this.isValidDirectionChange(this.gameState.playerSnake.direction, newDirection)) {
      this.gameState.playerSnake.direction = newDirection;
    }
  }

  /**
   * Validate that direction change is allowed (no 180-degree turns)
   */
  private isValidDirectionChange(currentDirection: Direction, newDirection: Direction): boolean {
    const opposites = {
      [Direction.UP]: Direction.DOWN,
      [Direction.DOWN]: Direction.UP,
      [Direction.LEFT]: Direction.RIGHT,
      [Direction.RIGHT]: Direction.LEFT
    };
    
    return opposites[currentDirection] !== newDirection;
  }

  /**
   * Check if two positions are equal
   */
  private positionsEqual(pos1: Position, pos2: Position): boolean {
    return pos1.x === pos2.x && pos1.y === pos2.y;
  }

  /**
   * Get current game state (read-only)
   */
  public getGameState(): Readonly<GameState> {
    return { ...this.gameState };
  }

  /**
   * Reset game to initial state
   */
  public resetGame(): void {
    this.stopGame();
    this.gameState = this.initializeGameState();
  }
}

/**
 * Game board that manages the playing field and spatial queries
 */
export class GameBoard {
  constructor(
    public readonly width: number,
    public readonly height: number
  ) {}

  /**
   * Check if a position is within board boundaries
   */
  public isValidPosition(position: Position): boolean {
    return position.x >= 0 && 
           position.x < this.width && 
           position.y >= 0 && 
           position.y < this.height;
  }

  /**
   * Get a random valid position that doesn't conflict with existing snakes
   */
  public getRandomValidPosition(snakes: Snake[]): Position {
    let attempts = 0;
    const maxAttempts = 100;
    
    while (attempts < maxAttempts) {
      const position: Position = {
        x: Math.floor(Math.random() * this.width),
        y: Math.floor(Math.random() * this.height)
      };
      
      if (this.isPositionFree(position, snakes)) {
        return position;
      }
      
      attempts++;
    }
    
    // Fallback: return center position if no free space found
    return { x: Math.floor(this.width / 2), y: Math.floor(this.height / 2) };
  }

  /**
   * Check if a position is free from snake segments
   */
  private isPositionFree(position: Position, snakes: Snake[]): boolean {
    for (const snake of snakes) {
      for (const segment of snake.segments) {
        if (segment.x === position.x && segment.y === position.y) {
          return false;
        }
      }
    }
    return true;
  }
}

/**
 * Collision detection system for all game entities
 */
export class CollisionDetector {
  constructor(private gameBoard: GameBoard) {}

  /**
   * Check if snake collides with walls
   */
  public checkWallCollision(snake: Snake): boolean {
    const head = snake.segments[0];
    if (!head) return false;
    return !this.gameBoard.isValidPosition(head);
  }

  /**
   * Check if snake collides with itself
   */
  public checkSelfCollision(snake: Snake): boolean {
    const head = snake.segments[0];
    if (!head) return false;
    
    // Check against all segments except the head
    for (let i = 1; i < snake.segments.length; i++) {
      const segment = snake.segments[i];
      if (segment && this.positionsEqual(head, segment)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check if two snakes collide with each other
   */
  public checkSnakeCollision(snake1: Snake, snake2: Snake): boolean {
    const head1 = snake1.segments[0];
    if (!head1) return false;
    
    // Check if snake1's head collides with any segment of snake2
    for (const segment of snake2.segments) {
      if (this.positionsEqual(head1, segment)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check if position collides with obstacles
   */
  public checkObstacleCollision(position: Position, obstacles: any[]): boolean {
    return obstacles.some(obstacle => 
      this.positionsEqual(position, obstacle.position)
    );
  }

  /**
   * Helper method to check position equality
   */
  private positionsEqual(pos1: Position, pos2: Position): boolean {
    return pos1.x === pos2.x && pos1.y === pos2.y;
  }
}