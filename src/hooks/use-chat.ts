import { useState, useEffect, useCallback, useRef } from 'react'
import { llmService, type Message, type ModelStatus, type DownloadProgress } from '@/services/llm'
import { DEFAULT_MODEL, DEFAULT_MODEL_CONFIG, type ModelConfig } from '@/constants/models'
import { isLLMAvailable, checkLLMReady } from '@/utils/llm-platform'

export interface UseChatReturn {
  messages: Message[]
  isLoading: boolean
  isStreaming: boolean
  error: Error | null
  modelStatus: ModelStatus
  downloadProgress: number
  sendMessage: (content: string) => Promise<void>
  stopGeneration: () => void
  clearChat: () => void
  downloadModel: () => Promise<void>
  prepareModel: (config?: ModelConfig) => Promise<void>
  deleteModel: () => Promise<void>
}

export function useChat(modelId: string = DEFAULT_MODEL): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [modelStatus, setModelStatus] = useState<ModelStatus>('not-downloaded')
  const [downloadProgress, setDownloadProgress] = useState(0)

  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    console.log('[useChat] Initializing, isLLMAvailable:', isLLMAvailable())
    checkLLMReady().then((ready) => {
      console.log('[useChat] LLM ready:', ready)
    })

    llmService.checkModelStatus(modelId).then(setModelStatus)

    const unsubscribeStatus = llmService.onStatusChange(setModelStatus)
    const unsubscribeProgress = llmService.onProgressChange(setDownloadProgress)

    return () => {
      unsubscribeStatus()
      unsubscribeProgress()
    }
  }, [modelId])

  const downloadModel = useCallback(async () => {
    try {
      setError(null)
      await llmService.downloadModel(modelId, (progress: DownloadProgress) => {
        setDownloadProgress(progress.percentage)
      })
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to download model'))
      throw err
    }
  }, [modelId])

  const prepareModel = useCallback(async (config?: ModelConfig) => {
    try {
      setError(null)
      await llmService.prepareModel(modelId, config || DEFAULT_MODEL_CONFIG)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to prepare model'))
      throw err
    }
  }, [modelId])

  const deleteModel = useCallback(async () => {
    try {
      setError(null)
      await llmService.deleteModel(modelId)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete model'))
      throw err
    }
  }, [modelId])

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return

      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: content.trim(),
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, userMessage])
      setIsLoading(true)
      setIsStreaming(true)
      setError(null)

      const assistantMessageId = (Date.now() + 1).toString()
      setMessages((prev) => [
        ...prev,
        {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
        },
      ])

      try {
        const allMessages = [...messages, userMessage]

        const { textStream, abort } = await llmService.streamChat(allMessages)

        abortRef.current = abort

        let assistantContent = ''
        for await (const delta of textStream) {
          assistantContent += delta
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: assistantContent }
                : msg
            )
          )
        }

        abortRef.current = null
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to generate response'))
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                  ...msg,
                  content: msg.content || 'Sorry, something went wrong. Please try again.',
                }
              : msg
          )
        )
      } finally {
        setIsLoading(false)
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [messages, isLoading]
  )

  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
      setIsStreaming(false)
      setIsLoading(false)
    }
  }, [])

  const clearChat = useCallback(() => {
    setMessages([])
    setError(null)
    stopGeneration()
  }, [stopGeneration])

  return {
    messages,
    isLoading,
    isStreaming,
    error,
    modelStatus,
    downloadProgress,
    sendMessage,
    stopGeneration,
    clearChat,
    downloadModel,
    prepareModel,
    deleteModel,
  }
}
