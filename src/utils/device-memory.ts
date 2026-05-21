import * as Device from 'expo-device'
import { Platform } from 'react-native'

export interface DeviceMemoryInfo {
  totalMemoryBytes: number
  availableMemoryBytes: number
  tier: 'low' | 'medium' | 'high'
  maxRecommendedModelBytes: number
}

export async function getDeviceMemoryInfo(): Promise<DeviceMemoryInfo> {
  const totalMemoryBytes = Device.totalMemory || 4 * 1024 * 1024 * 1024

  let availableMemoryBytes: number
  if (Platform.OS === 'ios') {
    availableMemoryBytes = Math.floor(totalMemoryBytes * 0.6)
  } else {
    try {
      const maxMemory = await Device.getMaxMemoryAsync()
      availableMemoryBytes = Math.min(maxMemory, Math.floor(totalMemoryBytes * 0.6))
    } catch {
      availableMemoryBytes = Math.floor(totalMemoryBytes * 0.6)
    }
  }

  const totalGB = totalMemoryBytes / (1024 * 1024 * 1024)
  let tier: 'low' | 'medium' | 'high'
  if (totalGB <= 4) {
    tier = 'low'
  } else if (totalGB <= 6) {
    tier = 'medium'
  } else {
    tier = 'high'
  }

  const maxRecommendedModelBytes = availableMemoryBytes * 0.4

  return {
    totalMemoryBytes,
    availableMemoryBytes,
    tier,
    maxRecommendedModelBytes,
  }
}

export function formatMemory(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`
}
