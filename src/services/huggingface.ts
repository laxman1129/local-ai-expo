import { type ModelInfo } from '@/constants/models'

const HF_API_BASE = 'https://huggingface.co/api'
const CACHE_KEY = 'hf_models_cache'
const CACHE_TIMESTAMP_KEY = 'hf_models_cache_timestamp'
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000

interface HFSibling {
  rfilename: string
  size?: number
}

interface HFModel {
  id: string
  modelId: string
  downloads: number
  likes: number
  tags: string[]
  siblings?: HFSibling[]
  createdAt: string
  lastModified: string
}

const QUANTIZATION_PRIORITY = ['Q4_K_M', 'Q4_K_S', 'Q3_K_M', 'Q5_K_M', 'Q3_K_S', 'Q4_0', 'Q2_K', 'Q5_K_S', 'Q6_K', 'Q8_0']

const MOBILE_UNFRIENDLY_PATTERNS = [
  /70B/i, /65B/i, /34B/i, /30B/i, /13B/i, /7B/i,
  /-f16\.gguf$/, /-f32\.gguf$/, /-bf16\.gguf$/,
  /imatrix/, /\.dat$/, /config\.json$/, /README\.md$/,
  /tokenizer/, /special_tokens/,
]

function estimateSizeFromQuant(params: number, quant: string): number {
  const bitsPerWeight: Record<string, number> = {
    'Q2_K': 2.5,
    'Q3_K_S': 3.1,
    'Q3_K_M': 3.3,
    'Q3_K_L': 3.5,
    'Q4_0': 4.0,
    'Q4_K_S': 4.2,
    'Q4_K_M': 4.5,
    'Q5_K_S': 5.1,
    'Q5_K_M': 5.5,
    'Q6_K': 6.5,
    'Q8_0': 8.5,
  }
  const bits = bitsPerWeight[quant] || 4.5
  return (params * 1e9 * bits) / 8
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `~${(bytes / (1024 * 1024 * 1024)).toFixed(1)}GB`
  }
  return `~${(bytes / (1024 * 1024)).toFixed(0)}MB`
}

function extractQuantization(filename: string): string | null {
  const patterns = ['Q8_0', 'Q6_K', 'Q5_K_M', 'Q5_K_S', 'Q4_K_M', 'Q4_K_S', 'Q4_0', 'Q3_K_L', 'Q3_K_M', 'Q3_K_S', 'Q2_K', 'IQ4_XS', 'IQ4_NL', 'IQ3_XXS', 'IQ3_XS', 'IQ2_XXS', 'IQ2_M', 'IQ1_S', 'IQ1_M']
  const upper = filename.toUpperCase()
  for (const pattern of patterns) {
    if (upper.includes(pattern.toUpperCase())) {
      return pattern
    }
  }
  return null
}

function extractParamsFromId(id: string): number {
  const match = id.match(/(\d+(?:\.\d+)?)B/i)
  if (match) {
    return parseFloat(match[1])
  }
  return 0
}

function isMobileFriendly(sibling: HFSibling): boolean {
  const filename = sibling.rfilename
  if (!filename.endsWith('.gguf')) return false
  if (filename.includes('mmproj')) return false
  for (const pattern of MOBILE_UNFRIENDLY_PATTERNS) {
    if (pattern.test(filename)) return false
  }
  return true
}

function hfToModelInfo(hfModel: HFModel): ModelInfo[] {
  const results: ModelInfo[] = []
  const params = extractParamsFromId(hfModel.id)
  const modelName = hfModel.id.split('/')[1]
    .replace(/-GGUF$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const ggufFiles = (hfModel.siblings || []).filter(isMobileFriendly)

  const quantFiles = new Map<string, HFSibling>()
  for (const file of ggufFiles) {
    const quant = extractQuantization(file.rfilename)
    if (quant) {
      const existing = quantFiles.get(quant)
      if (!existing || file.rfilename.length < existing.rfilename.length) {
        quantFiles.set(quant, file)
      }
    }
  }

  const sortedQuants = QUANTIZATION_PRIORITY.filter(q => quantFiles.has(q))

  for (const quant of sortedQuants.slice(0, 2)) {
    const file = quantFiles.get(quant)!
    const sizeBytes = file.size || estimateSizeFromQuant(params, quant)
    const sizeStr = formatBytes(sizeBytes)

    const descriptions: Record<string, string> = {
      'Q2_K': 'Smallest size, lower quality',
      'Q3_K_S': 'Small size, acceptable quality',
      'Q3_K_M': 'Small size, good quality',
      'Q4_K_M': 'Balanced size and quality',
      'Q4_K_S': 'Slightly smaller, good quality',
      'Q5_K_M': 'Larger, high quality',
      'Q6_K': 'Very large, very high quality',
      'Q8_0': 'Largest, near-lossless quality',
    }

    results.push({
      id: `${hfModel.id}/${file.rfilename}`,
      name: modelName,
      size: sizeStr,
      description: descriptions[quant] || `${quant} quantization`,
      quantization: quant,
      downloads: hfModel.downloads,
      sizeBytes,
      paramsB: params,
    })
  }

  return results
}

export async function fetchGGUFModels(options?: { forceRefresh?: boolean }): Promise<ModelInfo[]> {
  if (!options?.forceRefresh) {
    try {
      const cached = await getCachedModels()
      if (cached) return cached
    } catch {
      // Cache read failed, fetch fresh
    }
  }

  const url = `${HF_API_BASE}/models?filter=gguf&sort=downloads&direction=-1&limit=30&full=true`

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`HuggingFace API error: ${response.status}`)
  }

  const data: HFModel[] = await response.json()

  const allModels: ModelInfo[] = []
  for (const hfModel of data) {
    const models = hfToModelInfo(hfModel)
    allModels.push(...models)
  }

  allModels.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))

  try {
    await cacheModels(allModels)
  } catch {
    // Cache write failed, non-critical
  }

  return allModels
}

async function getCachedModels(): Promise<ModelInfo[] | null> {
  const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default
  const timestampStr = await AsyncStorage.getItem(CACHE_TIMESTAMP_KEY)
  if (!timestampStr) return null

  const timestamp = parseInt(timestampStr, 10)
  if (Date.now() - timestamp > CACHE_DURATION_MS) {
    await AsyncStorage.removeItem(CACHE_KEY)
    await AsyncStorage.removeItem(CACHE_TIMESTAMP_KEY)
    return null
  }

  const cachedStr = await AsyncStorage.getItem(CACHE_KEY)
  if (!cachedStr) return null

  return JSON.parse(cachedStr) as ModelInfo[]
}

async function cacheModels(models: ModelInfo[]): Promise<void> {
  const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(models))
  await AsyncStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString())
}

export function filterModelsByMemory(models: ModelInfo[], availableMemoryBytes: number): ModelInfo[] {
  const maxModelSize = availableMemoryBytes * 0.4
  return models.filter(m => (m.sizeBytes || 0) <= maxModelSize)
}

export function getRecommendedModels(models: ModelInfo[], availableMemoryBytes: number): ModelInfo[] {
  const filtered = filterModelsByMemory(models, availableMemoryBytes)
  return filtered.slice(0, 5)
}
