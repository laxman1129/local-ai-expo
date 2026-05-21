import { Platform } from 'react-native'

const isNative = Platform.OS !== 'web'

let llamaModule: any = null
let loadPromise: Promise<any | null> | null = null
let loadAttempted = false
let loadFailed = false
let retryCount = 0
const MAX_RETRIES = 3

async function tryLoadModule(): Promise<any | null> {
  try {
    const mod = await import('@react-native-ai/llama')

    if (!mod || typeof mod.isModelDownloaded !== 'function') {
      return null
    }

    return mod
  } catch {
    return null
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getLlamaModule(): Promise<any | null> {
  if (!isNative) {
    return null
  }

  if (llamaModule) {
    return llamaModule
  }

  if (loadFailed) {
    return null
  }

  if (loadAttempted) {
    return loadPromise
  }

  loadAttempted = true

  loadPromise = (async () => {
    while (retryCount < MAX_RETRIES) {
      retryCount++

      await delay(retryCount * 1000)

      try {
        const result = await tryLoadModule()
        if (result) {
          llamaModule = result
          return result
        }
      } catch {
        // Continue retrying
      }
    }

    loadFailed = true
    return null
  })()

  return loadPromise
}

export function isLLMAvailable(): boolean {
  return isNative
}

export async function checkLLMReady(): Promise<boolean> {
  if (!isNative) {
    return false
  }

  const mod = await getLlamaModule()
  return mod !== null
}

export function resetLlamaModule(): void {
  llamaModule = null
  loadPromise = null
  loadAttempted = false
  loadFailed = false
  retryCount = 0
}
