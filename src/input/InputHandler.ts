import { Direction } from '../types/core';

/**
 * Input handler for keyboard controls
 * Manages keyboard input for arrow keys and WASD controls
 */
export class InputHandler {
  private keyStates: Map<string, boolean> = new Map();
  private directionChangeCallback: ((direction: Direction) => void) | null = null;
  private gameControlCallbacks: Map<string, () => void> = new Map();

  constructor() {
    this.setupEventListeners();
  }

  /**
   * Set up keyboard event listeners
   */
  private setupEventListeners(): void {
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
    
    // Prevent default behavior for game keys
    document.addEventListener('keydown', (event) => {
      if (this.isGameKey(event.code)) {
        event.preventDefault();
      }
    });
  }

  /**
   * Handle key down events
   */
  private handleKeyDown(event: KeyboardEvent): void {
    const key = event.code;
    
    // Only process if key wasn't already pressed (prevent key repeat)
    if (!this.keyStates.get(key)) {
      this.keyStates.set(key, true);
      this.processKeyPress(key);
    }
  }

  /**
   * Handle key up events
   */
  private handleKeyUp(event: KeyboardEvent): void {
    this.keyStates.set(event.code, false);
  }

  /**
   * Process a key press and trigger appropriate actions
   */
  private processKeyPress(key: string): void {
    // Handle direction changes
    const direction = this.getDirectionFromKey(key);
    if (direction && this.directionChangeCallback) {
      this.directionChangeCallback(direction);
      return;
    }

    // Handle game controls
    const controlCallback = this.gameControlCallbacks.get(key);
    if (controlCallback) {
      controlCallback();
    }
  }

  /**
   * Convert key code to direction
   */
  private getDirectionFromKey(key: string): Direction | null {
    switch (key) {
      case 'ArrowUp':
      case 'KeyW':
        return Direction.UP;
      case 'ArrowDown':
      case 'KeyS':
        return Direction.DOWN;
      case 'ArrowLeft':
      case 'KeyA':
        return Direction.LEFT;
      case 'ArrowRight':
      case 'KeyD':
        return Direction.RIGHT;
      default:
        return null;
    }
  }

  /**
   * Check if a key is a game control key
   */
  private isGameKey(key: string): boolean {
    const gameKeys = [
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'Space', 'Escape', 'Enter'
    ];
    return gameKeys.includes(key);
  }

  /**
   * Set callback for direction changes
   */
  public setDirectionChangeCallback(callback: (direction: Direction) => void): void {
    this.directionChangeCallback = callback;
  }

  /**
   * Register a callback for a specific key
   */
  public registerKeyCallback(key: string, callback: () => void): void {
    this.gameControlCallbacks.set(key, callback);
  }

  /**
   * Remove a key callback
   */
  public unregisterKeyCallback(key: string): void {
    this.gameControlCallbacks.delete(key);
  }

  /**
   * Check if a key is currently pressed
   */
  public isKeyPressed(key: string): boolean {
    return this.keyStates.get(key) || false;
  }

  /**
   * Clear all key states
   */
  public clearKeyStates(): void {
    this.keyStates.clear();
  }

  /**
   * Cleanup event listeners
   */
  public destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    this.keyStates.clear();
    this.gameControlCallbacks.clear();
    this.directionChangeCallback = null;
  }
}