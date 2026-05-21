export interface ModelInfo {
  id: string
  name: string
  size: string
  description: string
  quantization: string
  recommended?: boolean
  downloads?: number
  sizeBytes?: number
  paramsB?: number
}

export const AVAILABLE_MODELS: ModelInfo[] = [
  {
    id: 'ggml-org/SmolLM3-3B-GGUF/SmolLM3-Q4_K_M.gguf',
    name: 'SmolLM3 3B',
    size: '~1.8GB',
    description: 'Balanced performance and quality',
    quantization: 'Q4_K_M',
    recommended: true,
  },
  {
    id: 'Qwen/Qwen2.5-3B-Instruct-GGUF/qwen2.5-3b-instruct-q3_k_m.gguf',
    name: 'Qwen 2.5 3B Instruct',
    size: '~1.9GB',
    description: 'General conversations, tool calling support',
    quantization: 'Q3_K_M',
  },
  {
    id: 'lmstudio-community/gemma-2-2b-it-GGUF/gemma-2-2b-it-Q3_K_M.gguf',
    name: 'Gemma 2 2B Instruct',
    size: '~2.3GB',
    description: 'High quality responses',
    quantization: 'Q3_K_M',
  },
]

export const DEFAULT_MODEL = AVAILABLE_MODELS[0].id

export interface ModelConfig {
  temperature: number
  maxTokens: number
  topP: number
  topK: number
  presencePenalty: number
  frequencyPenalty: number
  nCtx: number
  nGpuLayers: number
}

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  temperature: 0.7,
  maxTokens: 512,
  topP: 0.9,
  topK: 40,
  presencePenalty: 0,
  frequencyPenalty: 0,
  nCtx: 2048,
  nGpuLayers: 99,
}
