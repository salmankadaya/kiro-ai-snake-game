import { GameState, Position, Snake, Obstacle, PowerUp } from '../types/core';
import { GameControllerState } from '../game/GameController';

/**
 * Retro-styled game renderer using HTML5 Canvas
 * Handles all visual rendering with pixel-art aesthetics and modern enhancements
 */
export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cellSize: number = 20;
  private boardWidth: number;
  private boardHeight: number;
  private particleSystem: ParticleSystem;

  // Retro color palette
  private readonly colors = {
    background: '#0a0a0a',
    grid: '#1a1a1a',
    playerSnake: '#00ff41',
    aiSnake: '#ff0040',
    food: '#ffff00',
    obstacle: '#8b4513',
    powerUp: '#ff69b4',
    ui: '#00ffff',
    text: '#ffffff',
    shadow: '#000000'
  };

  constructor(
    canvas: HTMLCanvasElement,
    boardWidth: number = 40,
    boardHeight: number = 30
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.boardWidth = boardWidth;
    this.boardHeight = boardHeight;
    this.particleSystem = new ParticleSystem();
    
    this.setupCanvas();
    this.setupRetroFont();
  }

  /**
   * Set up canvas dimensions and pixel-perfect rendering
   */
  private setupCanvas(): void {
    // Calculate cell size based on canvas dimensions
    const maxCellWidth = Math.floor(this.canvas.width / this.boardWidth);
    const maxCellHeight = Math.floor(this.canvas.height / this.boardHeight);
    this.cellSize = Math.min(maxCellWidth, maxCellHeight);

    // Disable image smoothing for pixel-perfect rendering
    this.ctx.imageSmoothingEnabled = false;
    
    // Set up pixel-perfect scaling
    this.ctx.scale(1, 1);
  }

  /**
   * Set up retro-style font
   */
  private setupRetroFont(): void {
    this.ctx.font = '16px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
  }

  /**
   * Main render method - renders complete game state
   */
  public render(gameState: GameState, controllerState: GameControllerState): void {
    this.clearCanvas();
    
    switch (controllerState) {
      case GameControllerState.MENU:
        this.renderMenu();
        break;
      case GameControllerState.PLAYING:
      case GameControllerState.PAUSED:
        this.renderGame(gameState);
        if (controllerState === GameControllerState.PAUSED) {
          this.renderPauseOverlay();
        }
        break;
      case GameControllerState.GAME_OVER:
        this.renderGame(gameState);
        this.renderGameOverOverlay(gameState.score);
        break;
    }

    // Always render particles last
    this.particleSystem.render(this.ctx);
  }

  /**
   * Clear the canvas with background color
   */
  private clearCanvas(): void {
    this.ctx.fillStyle = this.colors.background;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Render the main menu
   */
  private renderMenu(): void {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    // Title with glow effect
    this.renderGlowText('AI SNAKE', centerX, centerY - 100, 48, this.colors.ui);
    
    // Subtitle
    this.ctx.fillStyle = this.colors.text;
    this.ctx.font = '20px monospace';
    this.ctx.fillText('Enhanced with Machine Learning', centerX, centerY - 50);
    
    // Instructions
    this.ctx.font = '16px monospace';
    this.ctx.fillText('Press SPACE or ENTER to Start', centerX, centerY + 20);
    this.ctx.fillText('Use Arrow Keys or WASD to Move', centerX, centerY + 50);
    this.ctx.fillText('ESC to Pause', centerX, centerY + 80);
  }

  /**
   * Render the main game view
   */
  private renderGame(gameState: GameState): void {
    this.renderGrid();
    this.renderFood(gameState.food);
    this.renderObstacles(gameState.obstacles);
    this.renderPowerUps(gameState.powerUps);
    this.renderSnake(gameState.playerSnake);
    this.renderSnake(gameState.aiSnake);
    this.renderUI(gameState);
  }

  /**
   * Render grid lines for retro aesthetic
   */
  private renderGrid(): void {
    this.ctx.strokeStyle = this.colors.grid;
    this.ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= this.boardWidth; x++) {
      const pixelX = x * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(pixelX, 0);
      this.ctx.lineTo(pixelX, this.boardHeight * this.cellSize);
      this.ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y <= this.boardHeight; y++) {
      const pixelY = y * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(0, pixelY);
      this.ctx.lineTo(this.boardWidth * this.cellSize, pixelY);
      this.ctx.stroke();
    }
  }

  /**
   * Render a snake with pixel-art styling
   */
  private renderSnake(snake: Snake): void {
    snake.segments.forEach((segment, index) => {
      const x = segment.x * this.cellSize;
      const y = segment.y * this.cellSize;
      
      // Head is slightly different from body
      if (index === 0) {
        this.renderSnakeHead(x, y, snake.color, snake.direction);
      } else {
        this.renderSnakeSegment(x, y, snake.color);
      }
    });
  }

  /**
   * Render snake head with directional indicator
   */
  private renderSnakeHead(x: number, y: number, color: string, _direction: any): void {
    // Main head body
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
    
    // Add highlight for 3D effect
    this.ctx.fillStyle = this.lightenColor(color, 0.3);
    this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 6);
    
    // Eyes (simple dots)
    this.ctx.fillStyle = this.colors.shadow;
    const eyeSize = 2;
    this.ctx.fillRect(x + 4, y + 4, eyeSize, eyeSize);
    this.ctx.fillRect(x + this.cellSize - 6, y + 4, eyeSize, eyeSize);
  }

  /**
   * Render snake body segment
   */
  private renderSnakeSegment(x: number, y: number, color: string): void {
    // Main body
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
    
    // Add subtle highlight
    this.ctx.fillStyle = this.lightenColor(color, 0.2);
    this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
  }

  /**
   * Render food items with pulsing animation
   */
  private renderFood(food: Position[]): void {
    const time = Date.now() * 0.005;
    const pulse = Math.sin(time) * 0.2 + 0.8;
    
    food.forEach(item => {
      const x = item.x * this.cellSize;
      const y = item.y * this.cellSize;
      
      // Pulsing food with glow effect
      this.ctx.fillStyle = this.colors.food;
      const size = this.cellSize * pulse;
      const offset = (this.cellSize - size) / 2;
      
      this.ctx.fillRect(x + offset, y + offset, size, size);
      
      // Add sparkle effect
      if (Math.random() < 0.1) {
        this.particleSystem.addSparkle(x + this.cellSize / 2, y + this.cellSize / 2);
      }
    });
  }

  /**
   * Render obstacles
   */
  private renderObstacles(obstacles: Obstacle[]): void {
    obstacles.forEach(obstacle => {
      const x = obstacle.position.x * this.cellSize;
      const y = obstacle.position.y * this.cellSize;
      
      this.ctx.fillStyle = this.colors.obstacle;
      this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
      
      // Add texture pattern
      this.ctx.fillStyle = this.darkenColor(this.colors.obstacle, 0.3);
      for (let i = 0; i < this.cellSize; i += 4) {
        this.ctx.fillRect(x + i, y, 2, this.cellSize);
      }
    });
  }

  /**
   * Render power-ups with special effects
   */
  private renderPowerUps(powerUps: PowerUp[]): void {
    const time = Date.now() * 0.01;
    
    powerUps.forEach(powerUp => {
      const x = powerUp.position.x * this.cellSize;
      const y = powerUp.position.y * this.cellSize;
      
      // Rotating power-up with glow
      this.ctx.save();
      this.ctx.translate(x + this.cellSize / 2, y + this.cellSize / 2);
      this.ctx.rotate(time);
      
      this.ctx.fillStyle = this.colors.powerUp;
      this.ctx.fillRect(-this.cellSize / 4, -this.cellSize / 4, this.cellSize / 2, this.cellSize / 2);
      
      this.ctx.restore();
    });
  }

  /**
   * Render UI elements (score, time, etc.)
   */
  private renderUI(gameState: GameState): void {
    const uiY = this.boardHeight * this.cellSize + 20;
    
    this.ctx.fillStyle = this.colors.ui;
    this.ctx.font = '20px monospace';
    this.ctx.textAlign = 'left';
    
    // Score
    this.ctx.fillText(`Score: ${gameState.score}`, 20, uiY);
    
    // Game time
    const minutes = Math.floor(gameState.gameTime / 60000);
    const seconds = Math.floor((gameState.gameTime % 60000) / 1000);
    this.ctx.fillText(`Time: ${minutes}:${seconds.toString().padStart(2, '0')}`, 200, uiY);
    
    // Snake lengths
    this.ctx.fillText(`Player: ${gameState.playerSnake.length}`, 400, uiY);
    this.ctx.fillText(`AI: ${gameState.aiSnake.length}`, 550, uiY);
  }

  /**
   * Render pause overlay
   */
  private renderPauseOverlay(): void {
    this.renderOverlay();
    
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    this.renderGlowText('PAUSED', centerX, centerY - 30, 36, this.colors.ui);
    
    this.ctx.fillStyle = this.colors.text;
    this.ctx.font = '16px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Press SPACE to Resume', centerX, centerY + 20);
    this.ctx.fillText('Press ESC for Menu', centerX, centerY + 50);
  }

  /**
   * Render game over overlay
   */
  private renderGameOverOverlay(score: number): void {
    this.renderOverlay();
    
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    this.renderGlowText('GAME OVER', centerX, centerY - 60, 36, this.colors.aiSnake);
    
    this.ctx.fillStyle = this.colors.text;
    this.ctx.font = '24px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`Final Score: ${score}`, centerX, centerY - 10);
    
    this.ctx.font = '16px monospace';
    this.ctx.fillText('Press SPACE to Play Again', centerX, centerY + 30);
    this.ctx.fillText('Press ESC for Menu', centerX, centerY + 60);
  }

  /**
   * Render semi-transparent overlay
   */
  private renderOverlay(): void {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Render text with glow effect
   */
  private renderGlowText(text: string, x: number, y: number, size: number, color: string): void {
    this.ctx.font = `${size}px monospace`;
    this.ctx.textAlign = 'center';
    
    // Glow effect
    this.ctx.shadowColor = color;
    this.ctx.shadowBlur = 10;
    this.ctx.fillStyle = color;
    this.ctx.fillText(text, x, y);
    
    // Reset shadow
    this.ctx.shadowBlur = 0;
  }

  /**
   * Lighten a color by a factor
   */
  private lightenColor(color: string, factor: number): string {
    // Simple color lightening - in a real implementation, you'd use proper color manipulation
    const hex = color.replace('#', '');
    const r = Math.min(255, parseInt(hex.substr(0, 2), 16) + Math.floor(255 * factor));
    const g = Math.min(255, parseInt(hex.substr(2, 2), 16) + Math.floor(255 * factor));
    const b = Math.min(255, parseInt(hex.substr(4, 2), 16) + Math.floor(255 * factor));
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  /**
   * Darken a color by a factor
   */
  private darkenColor(color: string, factor: number): string {
    const hex = color.replace('#', '');
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - Math.floor(255 * factor));
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - Math.floor(255 * factor));
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - Math.floor(255 * factor));
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  /**
   * Update particle system
   */
  public update(deltaTime: number): void {
    this.particleSystem.update(deltaTime);
  }

  /**
   * Resize canvas and recalculate dimensions
   */
  public resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.setupCanvas();
  }
}

/**
 * Simple particle system for visual effects
 */
class ParticleSystem {
  private particles: Particle[] = [];

  /**
   * Add a sparkle particle
   */
  public addSparkle(x: number, y: number): void {
    this.particles.push(new Particle(x, y, 'sparkle'));
  }

  /**
   * Update all particles
   */
  public update(deltaTime: number): void {
    this.particles = this.particles.filter(particle => {
      particle.update(deltaTime);
      return particle.isAlive();
    });
  }

  /**
   * Render all particles
   */
  public render(ctx: CanvasRenderingContext2D): void {
    this.particles.forEach(particle => particle.render(ctx));
  }
}

/**
 * Individual particle for effects
 */
class Particle {
  private x: number;
  private y: number;
  private vx: number;
  private vy: number;
  private life: number;
  private maxLife: number;


  constructor(x: number, y: number, type: string) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 2;
    this.vy = (Math.random() - 0.5) * 2;
    this.life = 1000; // 1 second
    this.maxLife = this.life;
    // Store type for future use if needed
    void type;
  }

  /**
   * Update particle
   */
  public update(deltaTime: number): void {
    this.x += this.vx * deltaTime * 0.1;
    this.y += this.vy * deltaTime * 0.1;
    this.life -= deltaTime;
  }

  /**
   * Check if particle is still alive
   */
  public isAlive(): boolean {
    return this.life > 0;
  }

  /**
   * Render particle
   */
  public render(ctx: CanvasRenderingContext2D): void {
    const alpha = this.life / this.maxLife;
    
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(this.x - 1, this.y - 1, 2, 2);
    ctx.restore();
  }
}