import { GameState, AIModel, PlayerPattern } from '../types/core';

/**
 * Serializable game state for persistence
 */
interface SerializableGameState {
  playerSnake: any;
  aiSnake: any;
  food: any[];
  obstacles: any[];
  powerUps: any[];
  score: number;
  gameTime: number;
  isGameActive: boolean;
  timestamp: number;
}

/**
 * AI learning data for persistence
 */
interface SerializableAIData {
  model: AIModel;
  learningHistory: any[];
  performanceMetrics: any[];
  timestamp: number;
}

/**
 * Complete save data structure
 */
interface SaveData {
  version: string;
  gameState?: SerializableGameState;
  aiData?: SerializableAIData;
  statistics?: any;
  configuration?: any;
  metadata: {
    saveTime: number;
    gameVersion: string;
    platform: string;
  };
}

/**
 * Save manager that handles persistence of game state and AI learning data
 * Provides backup and recovery mechanisms with JSON export/import functionality
 */
export class SaveManager {
  private readonly storagePrefix = 'ai-snake-game';
  private readonly currentVersion = '1.0.0';
  private autoSaveEnabled = true;
  private autoSaveInterval = 30000; // 30 seconds
  private autoSaveTimer: number | null = null;

  constructor() {
    this.initializeStorage();
  }

  /**
   * Initialize storage system
   */
  private initializeStorage(): void {
    // Check if localStorage is available
    if (typeof Storage === 'undefined') {
      console.warn('Local storage not available - save functionality will be limited');
    }
  }

  /**
   * Save complete game state
   */
  public async saveGameState(gameState: GameState, slotName: string = 'quicksave'): Promise<boolean> {
    try {
      const serializableState: SerializableGameState = {
        playerSnake: this.serializeSnake(gameState.playerSnake),
        aiSnake: this.serializeSnake(gameState.aiSnake),
        food: gameState.food.map(pos => ({ ...pos })),
        obstacles: gameState.obstacles.map(obs => ({ ...obs })),
        powerUps: gameState.powerUps.map(pu => ({ ...pu })),
        score: gameState.score,
        gameTime: gameState.gameTime,
        isGameActive: gameState.isGameActive,
        timestamp: Date.now()
      };

      const saveData: SaveData = {
        version: this.currentVersion,
        gameState: serializableState,
        metadata: {
          saveTime: Date.now(),
          gameVersion: this.currentVersion,
          platform: this.getPlatform()
        }
      };

      await this.writeToStorage(`${this.storagePrefix}-gamestate-${slotName}`, saveData);
      return true;
    } catch (error) {
      console.error('Failed to save game state:', error);
      return false;
    }
  }

  /**
   * Load game state from storage
   */
  public async loadGameState(slotName: string = 'quicksave'): Promise<GameState | null> {
    try {
      const saveData = await this.readFromStorage(`${this.storagePrefix}-gamestate-${slotName}`);
      
      if (!saveData || !saveData.gameState) {
        return null;
      }

      // Validate version compatibility
      if (!this.isVersionCompatible(saveData.version)) {
        console.warn('Save file version incompatible:', saveData.version);
        return null;
      }

      const state = saveData.gameState;
      
      // Reconstruct game state
      const gameState: GameState = {
        playerSnake: this.deserializeSnake(state.playerSnake),
        aiSnake: this.deserializeSnake(state.aiSnake),
        food: state.food || [],
        obstacles: state.obstacles || [],
        powerUps: state.powerUps || [],
        score: state.score || 0,
        gameTime: state.gameTime || 0,
        isGameActive: false // Always load as inactive for safety
      };

      return gameState;
    } catch (error) {
      console.error('Failed to load game state:', error);
      return null;
    }
  }

  /**
   * Save AI learning data
   */
  public async saveAIData(aiModel: AIModel, learningHistory: any[] = []): Promise<boolean> {
    try {
      const aiData: SerializableAIData = {
        model: {
          patterns: this.serializePlayerPattern(aiModel.patterns),
          weights: [...aiModel.weights],
          confidence: aiModel.confidence,
          adaptationRate: aiModel.adaptationRate
        },
        learningHistory: learningHistory.map(item => ({ ...item })),
        performanceMetrics: [],
        timestamp: Date.now()
      };

      const saveData: SaveData = {
        version: this.currentVersion,
        aiData,
        metadata: {
          saveTime: Date.now(),
          gameVersion: this.currentVersion,
          platform: this.getPlatform()
        }
      };

      await this.writeToStorage(`${this.storagePrefix}-aidata`, saveData);
      return true;
    } catch (error) {
      console.error('Failed to save AI data:', error);
      return false;
    }
  }

  /**
   * Load AI learning data
   */
  public async loadAIData(): Promise<{ model: AIModel; learningHistory: any[] } | null> {
    try {
      const saveData = await this.readFromStorage(`${this.storagePrefix}-aidata`);
      
      if (!saveData || !saveData.aiData) {
        return null;
      }

      if (!this.isVersionCompatible(saveData.version)) {
        console.warn('AI data version incompatible:', saveData.version);
        return null;
      }

      const aiData = saveData.aiData;
      
      return {
        model: {
          patterns: this.deserializePlayerPattern(aiData.model.patterns),
          weights: aiData.model.weights || [],
          confidence: aiData.model.confidence || 0,
          adaptationRate: aiData.model.adaptationRate || 0.05
        },
        learningHistory: aiData.learningHistory || []
      };
    } catch (error) {
      console.error('Failed to load AI data:', error);
      return null;
    }
  }

  /**
   * Save statistics data
   */
  public async saveStatistics(statisticsData: any): Promise<boolean> {
    try {
      const saveData: SaveData = {
        version: this.currentVersion,
        statistics: statisticsData,
        metadata: {
          saveTime: Date.now(),
          gameVersion: this.currentVersion,
          platform: this.getPlatform()
        }
      };

      await this.writeToStorage(`${this.storagePrefix}-statistics`, saveData);
      return true;
    } catch (error) {
      console.error('Failed to save statistics:', error);
      return false;
    }
  }

  /**
   * Load statistics data
   */
  public async loadStatistics(): Promise<any | null> {
    try {
      const saveData = await this.readFromStorage(`${this.storagePrefix}-statistics`);
      
      if (!saveData || !saveData.statistics) {
        return null;
      }

      if (!this.isVersionCompatible(saveData.version)) {
        console.warn('Statistics version incompatible:', saveData.version);
        return null;
      }

      return saveData.statistics;
    } catch (error) {
      console.error('Failed to load statistics:', error);
      return null;
    }
  }

  /**
   * Export all data to JSON string
   */
  public async exportAllData(): Promise<string | null> {
    try {
      const exportData = {
        version: this.currentVersion,
        exportTime: Date.now(),
        gameStates: await this.getAllGameStates(),
        aiData: await this.loadAIData(),
        statistics: await this.loadStatistics(),
        metadata: {
          platform: this.getPlatform(),
          gameVersion: this.currentVersion
        }
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      return null;
    }
  }

  /**
   * Import data from JSON string
   */
  public async importAllData(jsonData: string): Promise<boolean> {
    try {
      const importData = JSON.parse(jsonData);
      
      if (!this.isVersionCompatible(importData.version)) {
        console.warn('Import data version incompatible:', importData.version);
        return false;
      }

      let success = true;

      // Import AI data
      if (importData.aiData) {
        const aiSaveSuccess = await this.saveAIData(
          importData.aiData.model,
          importData.aiData.learningHistory
        );
        success = success && aiSaveSuccess;
      }

      // Import statistics
      if (importData.statistics) {
        const statsSaveSuccess = await this.saveStatistics(importData.statistics);
        success = success && statsSaveSuccess;
      }

      // Import game states
      if (importData.gameStates && Array.isArray(importData.gameStates)) {
        for (const [slotName, gameState] of importData.gameStates) {
          if (gameState) {
            const gameSaveSuccess = await this.saveGameState(gameState, slotName);
            success = success && gameSaveSuccess;
          }
        }
      }

      return success;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }

  /**
   * Create backup of all data
   */
  public async createBackup(): Promise<string | null> {
    try {
      const backupData = await this.exportAllData();
      
      if (backupData) {
        const backupKey = `${this.storagePrefix}-backup-${Date.now()}`;
        await this.writeToStorage(backupKey, { backup: backupData });
        
        // Clean up old backups (keep only last 5)
        await this.cleanupOldBackups();
        
        return backupKey;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to create backup:', error);
      return null;
    }
  }

  /**
   * Restore from backup
   */
  public async restoreFromBackup(backupKey: string): Promise<boolean> {
    try {
      const backupData = await this.readFromStorage(backupKey);
      
      if (backupData && backupData.backup) {
        return await this.importAllData(backupData.backup);
      }
      
      return false;
    } catch (error) {
      console.error('Failed to restore from backup:', error);
      return false;
    }
  }

  /**
   * List available save slots
   */
  public async listSaveSlots(): Promise<string[]> {
    try {
      const keys = await this.getAllStorageKeys();
      const gameStateKeys = keys.filter(key => 
        key.startsWith(`${this.storagePrefix}-gamestate-`)
      );
      
      return gameStateKeys.map(key => 
        key.replace(`${this.storagePrefix}-gamestate-`, '')
      );
    } catch (error) {
      console.error('Failed to list save slots:', error);
      return [];
    }
  }

  /**
   * Delete save slot
   */
  public async deleteSaveSlot(slotName: string): Promise<boolean> {
    try {
      await this.removeFromStorage(`${this.storagePrefix}-gamestate-${slotName}`);
      return true;
    } catch (error) {
      console.error('Failed to delete save slot:', error);
      return false;
    }
  }

  /**
   * Enable/disable auto-save
   */
  public setAutoSave(enabled: boolean, intervalMs: number = 30000): void {
    this.autoSaveEnabled = enabled;
    this.autoSaveInterval = intervalMs;
    
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    
    if (enabled) {
      this.autoSaveTimer = window.setInterval(() => {
        this.performAutoSave();
      }, this.autoSaveInterval);
    }
  }

  /**
   * Perform auto-save operation
   */
  private async performAutoSave(): Promise<void> {
    // This would be called by the game engine with current state
    // For now, it's a placeholder
    console.log('Auto-save triggered');
  }

  /**
   * Storage abstraction methods
   */
  private async writeToStorage(key: string, data: any): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(data));
    } else {
      // Fallback for environments without localStorage
      console.warn('localStorage not available, data not persisted');
    }
  }

  private async readFromStorage(key: string): Promise<any | null> {
    if (typeof localStorage !== 'undefined') {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } else {
      console.warn('localStorage not available');
      return null;
    }
  }

  private async removeFromStorage(key: string): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  }

  private async getAllStorageKeys(): Promise<string[]> {
    if (typeof localStorage !== 'undefined') {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.storagePrefix)) {
          keys.push(key);
        }
      }
      return keys;
    }
    return [];
  }

  /**
   * Serialization helpers
   */
  private serializeSnake(snake: any): any {
    return {
      id: snake.id,
      segments: snake.segments.map((seg: any) => ({ ...seg })),
      direction: snake.direction,
      length: snake.length,
      isAI: snake.isAI,
      color: snake.color
    };
  }

  private deserializeSnake(snakeData: any): any {
    return {
      id: snakeData.id || 'unknown',
      segments: snakeData.segments || [],
      direction: snakeData.direction || 'UP',
      length: snakeData.length || 1,
      isAI: snakeData.isAI || false,
      color: snakeData.color || '#00FF00'
    };
  }

  private serializePlayerPattern(pattern: PlayerPattern): any {
    return {
      movementSequences: pattern.movementSequences.map(seq => [...seq]),
      decisionPoints: pattern.decisionPoints.map(dp => ({ ...dp })),
      reactionTimes: [...pattern.reactionTimes],
      preferredStrategies: [...pattern.preferredStrategies],
      skillLevel: pattern.skillLevel
    };
  }

  private deserializePlayerPattern(patternData: any): PlayerPattern {
    return {
      movementSequences: patternData.movementSequences || [],
      decisionPoints: patternData.decisionPoints || [],
      reactionTimes: patternData.reactionTimes || [],
      preferredStrategies: patternData.preferredStrategies || [],
      skillLevel: patternData.skillLevel || 0.5
    };
  }

  /**
   * Utility methods
   */
  private isVersionCompatible(version: string): boolean {
    // Simple version compatibility check
    const [major] = version.split('.');
    const [currentMajor] = this.currentVersion.split('.');
    
    return major === currentMajor;
  }

  private getPlatform(): string {
    if (typeof window !== 'undefined') {
      return 'web';
    } else if (typeof process !== 'undefined') {
      return 'node';
    }
    return 'unknown';
  }

  private async getAllGameStates(): Promise<[string, any][]> {
    const slots = await this.listSaveSlots();
    const gameStates: [string, any][] = [];
    
    for (const slot of slots) {
      const gameState = await this.loadGameState(slot);
      if (gameState) {
        gameStates.push([slot, gameState]);
      }
    }
    
    return gameStates;
  }

  private async cleanupOldBackups(): Promise<void> {
    try {
      const keys = await this.getAllStorageKeys();
      const backupKeys = keys
        .filter(key => key.includes('-backup-'))
        .sort()
        .reverse(); // Most recent first
      
      // Remove old backups (keep only 5 most recent)
      for (let i = 5; i < backupKeys.length; i++) {
        await this.removeFromStorage(backupKeys[i]);
      }
    } catch (error) {
      console.error('Failed to cleanup old backups:', error);
    }
  }

  /**
   * Get storage usage statistics
   */
  public async getStorageStats(): Promise<{
    totalKeys: number;
    gameStateSlots: number;
    hasAIData: boolean;
    hasStatistics: boolean;
    backupCount: number;
    estimatedSize: number;
  }> {
    try {
      const keys = await this.getAllStorageKeys();
      const gameStateKeys = keys.filter(key => key.includes('-gamestate-'));
      const backupKeys = keys.filter(key => key.includes('-backup-'));
      
      let estimatedSize = 0;
      if (typeof localStorage !== 'undefined') {
        for (const key of keys) {
          const data = localStorage.getItem(key);
          if (data) {
            estimatedSize += data.length;
          }
        }
      }

      return {
        totalKeys: keys.length,
        gameStateSlots: gameStateKeys.length,
        hasAIData: keys.some(key => key.includes('-aidata')),
        hasStatistics: keys.some(key => key.includes('-statistics')),
        backupCount: backupKeys.length,
        estimatedSize
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {
        totalKeys: 0,
        gameStateSlots: 0,
        hasAIData: false,
        hasStatistics: false,
        backupCount: 0,
        estimatedSize: 0
      };
    }
  }

  /**
   * Clear all saved data
   */
  public async clearAllData(): Promise<boolean> {
    try {
      const keys = await this.getAllStorageKeys();
      
      for (const key of keys) {
        await this.removeFromStorage(key);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to clear all data:', error);
      return false;
    }
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }
}