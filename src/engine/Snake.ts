import { Snake as ISnake, Position, Direction } from '../types/core';

/**
 * Snake class that represents both player and AI snakes
 * Handles position tracking, movement, and growth logic
 */
export class Snake implements ISnake {
  public id: string;
  public segments: Position[];
  public direction: Direction;
  public length: number;
  public isAI: boolean;
  public color: string;

  constructor(
    id: string,
    initialPosition: Position,
    initialDirection: Direction,
    isAI: boolean = false,
    color: string = '#00FF00'
  ) {
    this.id = id;
    this.segments = [{ ...initialPosition }];
    this.direction = initialDirection;
    this.length = 1;
    this.isAI = isAI;
    this.color = color;
  }

  /**
   * Move the snake in its current direction
   */
  public move(): void {
    const head = this.segments[0];
    if (!head) return;
    const newHead = this.getNextPosition(head, this.direction);
    
    this.segments.unshift(newHead);
    
    // Remove tail if snake hasn't grown
    if (this.segments.length > this.length) {
      this.segments.pop();
    }
  }

  /**
   * Calculate the next position based on current direction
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
   * Change the snake's direction (with validation to prevent 180-degree turns)
   */
  public changeDirection(newDirection: Direction): boolean {
    if (this.isValidDirectionChange(newDirection)) {
      this.direction = newDirection;
      return true;
    }
    return false;
  }

  /**
   * Validate that direction change is allowed (no 180-degree turns)
   */
  private isValidDirectionChange(newDirection: Direction): boolean {
    const opposites = {
      [Direction.UP]: Direction.DOWN,
      [Direction.DOWN]: Direction.UP,
      [Direction.LEFT]: Direction.RIGHT,
      [Direction.RIGHT]: Direction.LEFT
    };
    
    return opposites[this.direction] !== newDirection;
  }

  /**
   * Grow the snake by increasing its length
   */
  public grow(amount: number = 1): void {
    this.length += amount;
  }

  /**
   * Get the head position of the snake
   */
  public getHead(): Position {
    const head = this.segments[0];
    if (!head) throw new Error('Snake has no segments');
    return { ...head };
  }

  /**
   * Get the tail position of the snake
   */
  public getTail(): Position {
    const tail = this.segments[this.segments.length - 1];
    if (!tail) throw new Error('Snake has no segments');
    return { ...tail };
  }

  /**
   * Check if a position is occupied by this snake
   */
  public occupiesPosition(position: Position): boolean {
    return this.segments.some(segment => 
      segment.x === position.x && segment.y === position.y
    );
  }

  /**
   * Get all positions occupied by this snake
   */
  public getAllPositions(): Position[] {
    return this.segments.map(segment => ({ ...segment }));
  }

  /**
   * Reset snake to initial state
   */
  public reset(initialPosition: Position, initialDirection: Direction): void {
    this.segments = [{ ...initialPosition }];
    this.direction = initialDirection;
    this.length = 1;
  }

  /**
   * Create a copy of this snake
   */
  public clone(): Snake {
    const head = this.segments[0];
    if (!head) throw new Error('Cannot clone snake with no segments');
    const cloned = new Snake(this.id, head, this.direction, this.isAI, this.color);
    cloned.segments = this.segments.map(segment => ({ ...segment }));
    cloned.length = this.length;
    return cloned;
  }

  /**
   * Convert to plain object (for serialization)
   */
  public toObject(): ISnake {
    return {
      id: this.id,
      segments: this.segments.map(segment => ({ ...segment })),
      direction: this.direction,
      length: this.length,
      isAI: this.isAI,
      color: this.color
    };
  }

  /**
   * Create Snake from plain object (for deserialization)
   */
  public static fromObject(obj: ISnake): Snake {
    const head = obj.segments[0];
    if (!head) throw new Error('Cannot create snake from object with no segments');
    const snake = new Snake(obj.id, head, obj.direction, obj.isAI, obj.color);
    snake.segments = obj.segments.map(segment => ({ ...segment }));
    snake.length = obj.length;
    return snake;
  }
}