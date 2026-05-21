import { DEFAULT_MODEL } from '@/constants/models'

let selectedModelId = DEFAULT_MODEL
const listeners = new Set<(id: string) => void>()

export function getSelectedModelId(): string {
  return selectedModelId
}

export function setSelectedModelId(id: string): void {
  selectedModelId = id
  listeners.forEach((fn) => fn(id))
}

export function onModelChange(listener: (id: string) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
