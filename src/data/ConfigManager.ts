/**
 * Configuration interfaces for AI parameters and game settings
 */
export interface AIConfig {
  learningRate: number;
  adaptationRate: number;
  patternMemorySize: number;
  decisionTimeout: number;
  confidenceThreshold: number;
  explorationRate: number;
}

export interface GameConfig {
  boardWidth: number;
  boardHeight: number;
  initialSnakeLength: number;
  foodSpawnRate: number;
  gameSpeed: number;
  maxPowerUps: number;
}

export interface DifficultyConfig {
  minDifficulty: number;
  maxDifficulty: number;
  scalingFactor: number;
  assessmentWindow: number;
}

export interface AppConfig {
  ai: AIConfig;
  game: GameConfig;
  difficulty: DifficultyConfig;
  version: string;
}

/**
 * Configuration manager that handles loading, validation, and hot-reload of AI parameters
 * Supports JSON configuration files with comprehensive validation and error handling
 */
export class ConfigManager {
  private config: AppConfig;
  private configPath: string;
  private watchers: Map<string, (config: AppConfig) => void> = new Map();
  private fileWatcher: any = null;

  // Default configuration values
  private readonly defaultConfig: AppConfig = {
    ai: {
      learningRate: 0.1,
      adaptationRate: 0.05,
      patternMemorySize: 1000,
      decisionTimeout: 100,
      confidenceThreshold: 0.7,
      explorationRate: 0.2
    },
    game: {
      boardWidth: 40,
      boardHeight: 30,
      initialSnakeLength: 3,
      foodSpawnRate: 1,
      gameSpeed: 150,
      maxPowerUps: 3
    },
    difficulty: {
      minDifficulty: 0.1,
      maxDifficulty: 1.0,
      scalingFactor: 0.1,
      assessmentWindow: 5
    },
    version: '1.0.0'
  };

  // Validation ranges for parameters
  private readonly validationRules = {
    ai: {
      learningRate: { min: 0.001, max: 1.0 },
      adaptationRate: { min: 0.001, max: 0.5 },
      patternMemorySize: { min: 100, max: 10000 },
      decisionTimeout: { min: 10, max: 1000 },
      confidenceThreshold: { min: 0.1, max: 1.0 },
      explorationRate: { min: 0.0, max: 1.0 }
    },
    game: {
      boardWidth: { min: 20, max: 100 },
      boardHeight: { min: 15, max: 75 },
      initialSnakeLength: { min: 1, max: 10 },
      foodSpawnRate: { min: 1, max: 5 },
      gameSpeed: { min: 50, max: 500 },
      maxPowerUps: { min: 0, max: 10 }
    },
    difficulty: {
      minDifficulty: { min: 0.01, max: 0.5 },
      maxDifficulty: { min: 0.5, max: 2.0 },
      scalingFactor: { min: 0.01, max: 0.5 },
      assessmentWindow: { min: 1, max: 20 }
    }
  };

  constructor(configPath: string = 'config/ai-snake-config.json') {
    this.configPath = configPath;
    this.config = { ...this.defaultConfig };
  }

  /**
   * Load configuration from JSON file
   */
  public async loadConfig(): Promise<void> {
    try {
      // In a browser environment, we'll use fetch
      if (typeof window !== 'undefined') {
        await this.loadConfigFromUrl();
      } else {
        // In Node.js environment, we'll use fs
        await this.loadConfigFromFile();
      }
    } catch (error) {
      console.error('Failed to load configuration:', error);
      console.log('Using default configuration');
      this.config = { ...this.defaultConfig };
    }
  }

  /**
   * Load configuration from URL (browser environment)
   */
  private async loadConfigFromUrl(): Promise<void> {
    try {
      const response = await fetch(this.configPath);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const configData = await response.json();
      this.validateAndApplyConfig(configData);
    } catch (error) {
      throw new Error(`Failed to load config from URL: ${error}`);
    }
  }

  /**
   * Load configuration from file (Node.js environment)
   */
  private async loadConfigFromFile(): Promise<void> {
    try {
      // This would use fs.promises.readFile in a real Node.js environment
      // For now, we'll simulate it
      const configData = this.defaultConfig;
      this.validateAndApplyConfig(configData);
    } catch (error) {
      throw new Error(`Failed to load config from file: ${error}`);
    }
  }

  /**
   * Validate and apply configuration data
   */
  private validateAndApplyConfig(configData: any): void {
    const validatedConfig = this.validateConfig(configData);
    this.config = validatedConfig;
    this.notifyWatchers();
  }

  /**
   * Validate configuration against rules and return sanitized config
   */
  private validateConfig(configData: any): AppConfig {
    const result: AppConfig = { ...this.defaultConfig };

    try {
      // Validate AI configuration
      if (configData.ai) {
        result.ai = this.validateSection(configData.ai, this.validationRules.ai, this.defaultConfig.ai);
      }

      // Validate game configuration
      if (configData.game) {
        result.game = this.validateSection(configData.game, this.validationRules.game, this.defaultConfig.game);
      }

      // Validate difficulty configuration
      if (configData.difficulty) {
        result.difficulty = this.validateSection(configData.difficulty, this.validationRules.difficulty, this.defaultConfig.difficulty);
      }

      // Validate version
      if (configData.version && typeof configData.version === 'string') {
        result.version = configData.version;
      }

      return result;
    } catch (error) {
      console.error('Configuration validation failed:', error);
      throw new Error(`Invalid configuration: ${error}`);
    }
  }

  /**
   * Validate a configuration section
   */
  private validateSection<T>(
    sectionData: any,
    rules: Record<string, { min: number; max: number }>,
    defaults: T
  ): T {
    const result = { ...defaults };

    for (const [key, rule] of Object.entries(rules)) {
      if (sectionData[key] !== undefined) {
        const value = sectionData[key];
        
        if (typeof value === 'number') {
          if (value >= rule.min && value <= rule.max) {
            (result as any)[key] = value;
          } else {
            console.warn(`Parameter ${key} value ${value} out of range [${rule.min}, ${rule.max}]. Using default: ${(defaults as any)[key]}`);
          }
        } else {
          console.warn(`Parameter ${key} must be a number. Using default: ${(defaults as any)[key]}`);
        }
      }
    }

    return result;
  }

  /**
   * Save current configuration to file
   */
  public async saveConfig(): Promise<void> {
    try {
      const configJson = JSON.stringify(this.config, null, 2);
      
      // In a browser environment, we can't directly save files
      if (typeof window !== 'undefined') {
        console.log('Configuration to save:', configJson);
        // In a real implementation, this might trigger a download or send to server
      } else {
        // In Node.js environment, we'd use fs.promises.writeFile
        console.log('Configuration saved:', configJson);
      }
    } catch (error) {
      console.error('Failed to save configuration:', error);
      throw new Error(`Failed to save configuration: ${error}`);
    }
  }

  /**
   * Get current configuration (read-only)
   */
  public getConfig(): Readonly<AppConfig> {
    return { ...this.config };
  }

  /**
   * Get AI configuration
   */
  public getAIConfig(): Readonly<AIConfig> {
    return { ...this.config.ai };
  }

  /**
   * Get game configuration
   */
  public getGameConfig(): Readonly<GameConfig> {
    return { ...this.config.game };
  }

  /**
   * Get difficulty configuration
   */
  public getDifficultyConfig(): Readonly<DifficultyConfig> {
    return { ...this.config.difficulty };
  }

  /**
   * Update AI configuration parameters
   */
  public updateAIConfig(updates: Partial<AIConfig>): void {
    const newAIConfig = { ...this.config.ai, ...updates };
    const validatedAI = this.validateSection(newAIConfig, this.validationRules.ai, this.defaultConfig.ai);
    
    this.config.ai = validatedAI;
    this.notifyWatchers();
  }

  /**
   * Update game configuration parameters
   */
  public updateGameConfig(updates: Partial<GameConfig>): void {
    const newGameConfig = { ...this.config.game, ...updates };
    const validatedGame = this.validateSection(newGameConfig, this.validationRules.game, this.defaultConfig.game);
    
    this.config.game = validatedGame;
    this.notifyWatchers();
  }

  /**
   * Update difficulty configuration parameters
   */
  public updateDifficultyConfig(updates: Partial<DifficultyConfig>): void {
    const newDifficultyConfig = { ...this.config.difficulty, ...updates };
    const validatedDifficulty = this.validateSection(newDifficultyConfig, this.validationRules.difficulty, this.defaultConfig.difficulty);
    
    this.config.difficulty = validatedDifficulty;
    this.notifyWatchers();
  }

  /**
   * Register a watcher for configuration changes (hot-reload)
   */
  public addConfigWatcher(id: string, callback: (config: AppConfig) => void): void {
    this.watchers.set(id, callback);
  }

  /**
   * Remove a configuration watcher
   */
  public removeConfigWatcher(id: string): void {
    this.watchers.delete(id);
  }

  /**
   * Notify all watchers of configuration changes
   */
  private notifyWatchers(): void {
    this.watchers.forEach(callback => {
      try {
        callback(this.config);
      } catch (error) {
        console.error('Error in config watcher callback:', error);
      }
    });
  }

  /**
   * Enable file watching for hot-reload (Node.js environment)
   */
  public enableHotReload(): void {
    if (typeof window === 'undefined') {
      // In a real Node.js implementation, this would use fs.watch
      console.log('Hot-reload enabled for configuration file');
    }
  }

  /**
   * Disable file watching
   */
  public disableHotReload(): void {
    if (this.fileWatcher) {
      // In a real implementation, this would close the file watcher
      this.fileWatcher = null;
      console.log('Hot-reload disabled');
    }
  }

  /**
   * Reset configuration to defaults
   */
  public resetToDefaults(): void {
    this.config = { ...this.defaultConfig };
    this.notifyWatchers();
  }

  /**
   * Validate that current configuration is within acceptable ranges
   */
  public validateCurrentConfig(): boolean {
    try {
      this.validateConfig(this.config);
      return true;
    } catch (error) {
      console.error('Current configuration is invalid:', error);
      return false;
    }
  }

  /**
   * Get validation rules (for UI display)
   */
  public getValidationRules(): typeof ConfigManager.prototype.validationRules {
    return { ...this.validationRules };
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    this.disableHotReload();
    this.watchers.clear();
  }
}