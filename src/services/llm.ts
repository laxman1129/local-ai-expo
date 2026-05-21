import { streamText, generateText } from 'ai'
import { DEFAULT_MODEL, DEFAULT_MODEL_CONFIG, type ModelConfig } from '@/constants/models'
import { getLlamaModule, isLLMAvailable } from '@/utils/llm-platform'
import * as FileSystem from 'expo-file-system/legacy'

export type ModelStatus = 'not-downloaded' | 'downloading' | 'downloaded' | 'preparing' | 'ready' | 'error'

export interface DownloadProgress {
  percentage: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
}

export interface ChatOptions {
  modelConfig?: ModelConfig
  onToken?: (token: string) => void
  onError?: (error: Error) => void
}

class LLMService {
  private model: any = null
  private currentModelId: string | null = null
  private status: ModelStatus = 'not-downloaded'
  private downloadProgress: number = 0
  private statusListeners: ((status: ModelStatus) => void)[] = []
  private progressListeners: ((progress: number) => void)[] = []

  getStatus(): ModelStatus {
    return this.status
  }

  getDownloadProgress(): number {
    return this.downloadProgress
  }

  getCurrentModelId(): string | null {
    return this.currentModelId
  }

  onStatusChange(listener: (status: ModelStatus) => void): () => void {
    this.statusListeners.push(listener)
    return () => {
      this.statusListeners = this.statusListeners.filter((l) => l !== listener)
    }
  }

  onProgressChange(listener: (progress: number) => void): () => void {
    this.progressListeners.push(listener)
    return () => {
      this.progressListeners = this.progressListeners.filter((l) => l !== listener)
    }
  }

  private notifyStatus(status: ModelStatus): void {
    this.status = status
    this.statusListeners.forEach((listener) => listener(status))
  }

  private notifyProgress(progress: number): void {
    this.downloadProgress = progress
    this.progressListeners.forEach((listener) => listener(progress))
  }

  async checkModelStatus(modelId: string = DEFAULT_MODEL): Promise<ModelStatus> {
    if (!isLLMAvailable()) {
      this.notifyStatus('error')
      return 'error'
    }

    try {
      const mod = await getLlamaModule()
      if (!mod || !mod.isModelDownloaded) {
        this.notifyStatus('error')
        return 'error'
      }

      const downloaded = await mod.isModelDownloaded(modelId)
      if (downloaded) {
        this.notifyStatus('downloaded')
        return 'downloaded'
      }
      this.notifyStatus('not-downloaded')
      return 'not-downloaded'
    } catch {
      this.notifyStatus('error')
      return 'error'
    }
  }

  async downloadModel(
    modelId: string = DEFAULT_MODEL,
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<string> {
    if (!isLLMAvailable()) {
      throw new Error('LLM requires a native build. Run: npx expo run:android or npx expo run:ios')
    }

    try {
      this.notifyStatus('downloading')

      const mod = await getLlamaModule()
      if (!mod || !mod.isModelDownloaded || !mod.downloadModel || !mod.getModelPath) {
        throw new Error('LLM native module not loaded. Please run: npx expo run:android')
      }

      const alreadyDownloaded = await mod.isModelDownloaded(modelId)
      if (alreadyDownloaded) {
        this.notifyStatus('downloaded')
        return mod.getModelPath(modelId)
      }

      const modelPath = await mod.downloadModel(modelId, (progress: { percentage: number }) => {
        this.notifyProgress(progress.percentage)
        onProgress?.(progress)
      })

      this.currentModelId = modelId
      this.notifyStatus('downloaded')
      return modelPath
    } catch (error) {
      this.notifyStatus('error')
      throw error instanceof Error ? error : new Error('Failed to download model')
    }
  }

  async prepareModel(
    modelId: string = DEFAULT_MODEL,
    config: ModelConfig = DEFAULT_MODEL_CONFIG
  ): Promise<void> {
    if (!isLLMAvailable()) {
      throw new Error('LLM requires a native build. Run: npx expo run:android or npx expo run:ios')
    }

    try {
      this.notifyStatus('preparing')

      const mod = await getLlamaModule()
      if (!mod || !mod.llama || !mod.isModelDownloaded || !mod.getModelPath) {
        throw new Error('LLM native module not loaded. Please run: npx expo run:android')
      }

      const modelPath = mod.getModelPath(modelId)
      const downloaded = await mod.isModelDownloaded(modelId)

      if (!downloaded) {
        throw new Error('Model not downloaded. Call downloadModel first.')
      }

      let instance
      try {
        instance = mod.llama.languageModel(modelPath, {
          contextParams: {
            n_ctx: config.nCtx,
            n_gpu_layers: config.nGpuLayers,
          },
        })
      } catch (e) {
        throw new Error(
          `Failed to create model instance from ${modelPath}: ${e instanceof Error ? e.message : String(e)}`
        )
      }

      try {
        await instance.prepare()
      } catch (e) {
        throw new Error(
          `Failed to load model into memory: ${e instanceof Error ? e.message : String(e)}. This may indicate insufficient RAM or a corrupted model file.`
        )
      }

      this.model = instance
      this.currentModelId = modelId
      this.notifyStatus('ready')
    } catch (error) {
      this.notifyStatus('error')
      throw error instanceof Error ? error : new Error('Failed to prepare model')
    }
  }

  async streamChat(
    messages: Message[],
    options: ChatOptions = {}
  ): Promise<{ textStream: AsyncIterable<string>; abort: AbortController }> {
    if (!this.model) {
      throw new Error('Model not prepared. Call prepareModel first.')
    }

    const { modelConfig = DEFAULT_MODEL_CONFIG, onError } = options
    const abortController = new AbortController()

    try {
      const formattedMessages = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

      const result = streamText({
        model: this.model,
        messages: formattedMessages,
        temperature: modelConfig.temperature,
        topP: modelConfig.topP,
        topK: modelConfig.topK,
        presencePenalty: modelConfig.presencePenalty,
        frequencyPenalty: modelConfig.frequencyPenalty,
        abortSignal: abortController.signal,
      })

      return {
        textStream: result.textStream,
        abort: abortController,
      }
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Failed to stream chat'))
      throw error
    }
  }

  async generateResponse(
    messages: Message[],
    options: ChatOptions = {}
  ): Promise<string> {
    if (!this.model) {
      throw new Error('Model not prepared. Call prepareModel first.')
    }

    const { modelConfig = DEFAULT_MODEL_CONFIG, onError } = options

    try {
      const formattedMessages = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

      const result = await generateText({
        model: this.model,
        messages: formattedMessages,
        temperature: modelConfig.temperature,
        topP: modelConfig.topP,
        topK: modelConfig.topK,
        presencePenalty: modelConfig.presencePenalty,
        frequencyPenalty: modelConfig.frequencyPenalty,
      })

      return result.text
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Failed to generate response'))
      throw error
    }
  }

  async unloadModel(): Promise<void> {
    if (this.model) {
      try {
        await this.model.unload()
      } catch {
        // Ignore unload errors
      }
      this.model = null
    }
  }

  async isModelDownloaded(modelId: string = DEFAULT_MODEL): Promise<boolean> {
    if (!isLLMAvailable()) {
      return false
    }

    try {
      const mod = await getLlamaModule()
      if (!mod || !mod.isModelDownloaded) {
        return false
      }
      return mod.isModelDownloaded(modelId)
    } catch {
      return false
    }
  }

  async deleteModel(modelId: string = DEFAULT_MODEL): Promise<void> {
    try {
      const mod = await getLlamaModule()
      if (!mod || !mod.getModelPath) {
        throw new Error('LLM native module not loaded')
      }

      const modelPath = mod.getModelPath(modelId)
      if (!modelPath) {
        throw new Error('Model path not found')
      }

      const fileInfo = await FileSystem.getInfoAsync(modelPath)
      if (!fileInfo.exists) {
        throw new Error('Model file not found')
      }

      await FileSystem.deleteAsync(modelPath)

      if (this.currentModelId === modelId) {
        this.currentModelId = null
        this.model = null
      }

      this.notifyStatus('not-downloaded')
    } catch (error) {
      throw error instanceof Error ? error : new Error('Failed to delete model')
    }
  }
}

export const llmService = new LLMService()
