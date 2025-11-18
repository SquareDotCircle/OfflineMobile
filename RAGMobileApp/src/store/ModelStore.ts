import {makeAutoObservable, runInAction} from 'mobx';
import {makePersistable} from 'mobx-persist-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {initLlama, LlamaContext} from '@pocketpalai/llama.rn';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {Model, CompletionParams} from '../types';
import {generateId} from '../utils';

/**
 * Model Store
 * 
 * Manages LLM models including:
 * - Model list and metadata
 * - Model downloading
 * - Model loading/unloading
 * - Active model context
 */

class ModelStore {
  models: Model[] = [];
  activeModelId: string | null = null;
  context: LlamaContext | null = null;
  isContextLoading: boolean = false;
  isStreaming: boolean = false;

  // Default completion parameters
  defaultCompletionParams: CompletionParams = {
    temperature: 0.4, // Lower for more consistent citations (was 0.7)
    top_p: 0.9,
    top_k: 40,
    max_tokens: 2048,
    repeat_penalty: 1.1,
  };

  constructor() {
    makeAutoObservable(this);

    // Persist models list
    makePersistable(this, {
      name: 'ModelStore',
      properties: ['models', 'activeModelId', 'defaultCompletionParams'],
      storage: AsyncStorage,
    }).then(() => {
      // After hydration, fix any inconsistent state
      // (e.g., model marked as loaded but context is null)
      this.fixInconsistentState();
    });

    // Initialize with some default models
    this.initializeDefaultModels();
  }

  /**
   * Fix inconsistent state after hydration
   * (e.g., model marked as loaded but context is null after app restart)
   */
  fixInconsistentState(): void {
    runInAction(() => {
      // If no context exists, reset all loaded states and active model
      if (!this.context) {
        this.models.forEach(model => {
          model.isLoaded = false;
        });
        this.activeModelId = null;
        console.log('Reset loaded model states (no context found after hydration)');
      }
    });
  }

  /**
   * Initialize default models
   */
  initializeDefaultModels(): void {
    if (this.models.length === 0) {
      runInAction(() => {
        this.models = [
          {
            id: generateId(),
            name: 'Qwen 1.5B (Recommended)',
            filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
            size: 934 * 1024 * 1024, // 934 MB
            downloadUrl:
              'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
            isDownloaded: false,
            isLoaded: false,
            description: 'Best balance: quality + speed. Bundled in APK!',
            contextWindow: 4096,
            recommendedRagTokens: 3000,
          },
          {
            id: generateId(),
            name: 'Qwen 3B (High Quality)',
            filename: 'qwen2.5-3b-instruct-q4_k_m.gguf',
            size: 1.9 * 1024 * 1024 * 1024, // 1.9 GB
            downloadUrl:
              'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q4_K_M.gguf',
            isDownloaded: false,
            isLoaded: false,
            description: 'Best quality. Requires download. Needs 6GB+ RAM.',
            contextWindow: 4096,
            recommendedRagTokens: 3000,
          },
          {
            id: generateId(),
            name: 'Qwen 0.5B (Fast)',
            filename: 'qwen2-0_5b-instruct-q4_0.gguf',
            size: 352 * 1024 * 1024, // 352 MB
            downloadUrl:
              'https://huggingface.co/Qwen/Qwen2-0.5B-Instruct-GGUF/resolve/main/qwen2-0_5b-instruct-q4_0.gguf',
            isDownloaded: false,
            isLoaded: false,
            description: 'Fastest, basic responses. Works on 4GB RAM.',
            contextWindow: 2048,
            recommendedRagTokens: 1500,
          },
          {
            id: generateId(),
            name: 'Phi-3 Mini',
            filename: 'Phi-3-mini-4k-instruct-q4.gguf',
            size: 2.4 * 1024 * 1024 * 1024, // 2.4 GB
            downloadUrl:
              'https://huggingface.co/microsoft/Phi-3-mini-4k-instruct-gguf/resolve/main/Phi-3-mini-4k-instruct-q4.gguf',
            isDownloaded: false,
            isLoaded: false,
            description: 'High quality, requires 8GB+ RAM.',
          },
        ];
      });
    }
  }

  /**
   * Get active model
   */
  get activeModel(): Model | null {
    if (!this.activeModelId) return null;
    return this.models.find(m => m.id === this.activeModelId) || null;
  }

  /**
   * Add a custom model
   */
  addModel(model: Omit<Model, 'id' | 'isDownloaded' | 'isLoaded'>): void {
    runInAction(() => {
      this.models.push({
        ...model,
        id: generateId(),
        isDownloaded: false,
        isLoaded: false,
      });
    });
  }

  /**
   * Download a model
   */
  async downloadModel(modelId: string): Promise<void> {
    const model = this.models.find(m => m.id === modelId);
    if (!model) throw new Error('Model not found');

    if (model.isDownloaded) {
      console.log('Model already downloaded');
      return;
    }

    if (!model.downloadUrl) {
      throw new Error('Model has no download URL');
    }

    try {
      const modelPath = `${RNFS.DocumentDirectoryPath}/models/${model.filename}`;
      const dirPath = `${RNFS.DocumentDirectoryPath}/models`;

      // Create models directory
      await RNFS.mkdir(dirPath);

      // Check if model is bundled in assets first
      const assetPath = `${RNFS.MainBundlePath}/models/${model.filename}`;
      const assetExists = await RNFS.exists(assetPath);
      
      if (assetExists) {
        console.log(`Model found in assets at ${assetPath}, copying to ${modelPath}...`);
        await RNFS.copyFile(assetPath, modelPath);
        console.log('✓ Model copied from assets');
        
        runInAction(() => {
          model.isDownloaded = true;
          model.downloadProgress = 100;
        });
        return;
      }

      // Check for partial download and resume
      const partial = await this.hasPartialDownload(modelId);
      const resumeFrom = partial.bytes;
      
      if (partial.exists) {
        console.log(`Resuming download from ${partial.mb.toFixed(1)} MB (${resumeFrom} bytes)`);
      } else {
        console.log(`Starting fresh download to ${modelPath}...`);
      }

      // Download with resume support and background capability
      const download = RNFS.downloadFile({
        fromUrl: model.downloadUrl,
        toFile: modelPath,
        begin: res => {
          const total = (res.contentLength / 1024 / 1024).toFixed(1);
          console.log(`Download started, total size: ${total} MB`);
          if (resumeFrom > 0) {
            console.log(`Resuming from: ${partial.mb.toFixed(1)} MB`);
          }
        },
        progress: res => {
          const totalDownloaded = resumeFrom + res.bytesWritten;
          const totalSize = res.contentLength;
          const progress = totalDownloaded / (totalSize + resumeFrom);
          
          runInAction(() => {
            const modelIndex = this.models.findIndex(m => m.id === modelId);
            if (modelIndex !== -1) {
              this.models[modelIndex].downloadProgress = progress;
            }
          });
        },
        // Resume and background configuration
        resumable: true,
        background: true,
        progressDivider: 1,
        connectionTimeout: 60000,
        readTimeout: 60000,
      });

      runInAction(() => {
        this.downloadingModelId = modelId;
        this.downloadTask = download;
      });

      const result = await download.promise;

      if (result.statusCode === 200) {
        runInAction(() => {
          const modelIndex = this.models.findIndex(m => m.id === modelId);
          if (modelIndex !== -1) {
            this.models[modelIndex].isDownloaded = true;
            this.models[modelIndex].localPath = modelPath;
            this.models[modelIndex].downloadProgress = undefined;
          }
        });
        console.log('✓ Model downloaded successfully');
      } else {
        throw new Error(`Download failed with status ${result.statusCode}`);
      }
    } catch (error: any) {
      console.error('Error downloading model:', error);
      runInAction(() => {
        const modelIndex = this.models.findIndex(m => m.id === modelId);
        if (modelIndex !== -1) {
          this.models[modelIndex].downloadProgress = undefined;
        }
      });
      throw error;
    }
  }

  /**
   * Load a model into memory
   */
  async loadModel(modelId: string): Promise<void> {
    const model = this.models.find(m => m.id === modelId);
    if (!model) throw new Error('Model not found');

    if (!model.isDownloaded || !model.localPath) {
      throw new Error('Model not downloaded');
    }

    // Unload current model if any
    if (this.context) {
      await this.unloadModel();
    }

    runInAction(() => {
      this.isContextLoading = true;
    });

    try {
      console.log(`Loading model: ${model.name}...`);
      const startTime = Date.now();

      const ctx = await initLlama({
        model: model.localPath,
        n_ctx: 2048,
        n_gpu_layers: 0, // CPU only for compatibility
        use_mlock: true,
        use_mmap: true,
      });

      const loadTime = Date.now() - startTime;
      console.log(`✓ Model loaded in ${loadTime}ms`);

      runInAction(() => {
        this.context = ctx;
        this.activeModelId = modelId;
        this.isContextLoading = false;

        // Update model state
        const modelIndex = this.models.findIndex(m => m.id === modelId);
        if (modelIndex !== -1) {
          this.models[modelIndex].isLoaded = true;
        }
      });
    } catch (error: any) {
      console.error('Error loading model:', error);
      runInAction(() => {
        this.isContextLoading = false;
      });
      throw error;
    }
  }

  /**
   * Unload the current model
   */
  async unloadModel(): Promise<void> {
    if (!this.context) return;

    try {
      console.log('Unloading model...');
      // Release context
      await this.context.release();

      runInAction(() => {
        // Update model state
        if (this.activeModelId) {
          const modelIndex = this.models.findIndex(m => m.id === this.activeModelId);
          if (modelIndex !== -1) {
            this.models[modelIndex].isLoaded = false;
          }
        }

        this.context = null;
        this.activeModelId = null;
      });

      console.log('✓ Model unloaded');
    } catch (error) {
      console.error('Error unloading model:', error);
    }
  }

  /**
   * Pause ongoing download
   */
  pauseDownload(): void {
    if (this.downloadTask) {
      this.downloadTask.stopDownload();
      console.log('Download paused, progress saved');
      
      runInAction(() => {
        const model = this.models.find(m => m.id === this.downloadingModelId);
        if (model) {
          model.downloadProgress = undefined; // Clear progress UI but keep partial file
        }
        this.downloadTask = null;
        this.downloadingModelId = null;
      });
    }
  }

  /**
   * Resume paused or failed download
   */
  async resumeDownload(modelId: string): Promise<void> {
    console.log('Resuming download for model:', modelId);
    // downloadModel() already checks for partial files and resumes automatically
    return this.downloadModel(modelId);
  }

  /**
   * Check if partial download exists for a model
   */
  async hasPartialDownload(modelId: string): Promise<{exists: boolean; bytes: number; mb: number}> {
    const model = this.models.find(m => m.id === modelId);
    if (!model) return {exists: false, bytes: 0, mb: 0};
    
    const modelPath = `${RNFS.DocumentDirectoryPath}/models/${model.filename}`;
    const exists = await RNFS.exists(modelPath);
    
    if (exists) {
      const stat = await RNFS.stat(modelPath);
      const bytes = parseInt(stat.size, 10);
      const mb = bytes / 1024 / 1024;
      
      // Verify it's actually partial (not complete)
      if (bytes < model.size && bytes > 0) {
        console.log(`Found partial download: ${mb.toFixed(1)} MB`);
        return {exists: true, bytes, mb};
      }
    }
    
    return {exists: false, bytes: 0, mb: 0};
  }

  /**
   * Delete a downloaded model
   */
  async deleteModel(modelId: string): Promise<void> {
    const model = this.models.find(m => m.id === modelId);
    if (!model) throw new Error('Model not found');

    // Unload if currently loaded
    if (this.activeModelId === modelId) {
      await this.unloadModel();
    }

    // Delete file
    if (model.localPath) {
      try {
        await RNFS.unlink(model.localPath);
      } catch (error) {
        console.error('Error deleting model file:', error);
      }
    }

    runInAction(() => {
      const modelIndex = this.models.findIndex(m => m.id === modelId);
      if (modelIndex !== -1) {
        this.models[modelIndex].isDownloaded = false;
        this.models[modelIndex].localPath = undefined;
      }
    });
  }

  /**
   * Set streaming state
   */
  setIsStreaming(isStreaming: boolean): void {
    runInAction(() => {
      this.isStreaming = isStreaming;
    });
  }

  /**
   * Update completion parameters
   */
  updateCompletionParams(params: Partial<CompletionParams>): void {
    runInAction(() => {
      this.defaultCompletionParams = {
        ...this.defaultCompletionParams,
        ...params,
      };
    });
  }

  /**
   * Stop current completion
   */
  async stopCompletion(): Promise<void> {
    if (this.context && this.isStreaming) {
      try {
        await this.context.stopCompletion();
        runInAction(() => {
          this.isStreaming = false;
        });
      } catch (error) {
        console.error('Error stopping completion:', error);
      }
    }
  }
}

export const modelStore = new ModelStore();

