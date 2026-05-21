import React, { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert, Platform, ActivityIndicator } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useChat } from '@/hooks/use-chat'
import { MessageList } from '@/components/chat/message-list'
import { ChatInput } from '@/components/chat/chat-input'
import { ModelStatusBar } from '@/components/chat/model-status'
import { ModelSelector } from '@/components/models/model-selector'
import { DEFAULT_MODEL, type ModelInfo } from '@/constants/models'
import { useTheme } from '@/hooks/use-theme'
import { checkLLMReady } from '@/utils/llm-platform'
import { llmService, type DownloadProgress } from '@/services/llm'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const theme = useTheme()
  const [llmInitializing, setLlmInitializing] = useState(true)
  const [showModelSelector, setShowModelSelector] = useState(true)
  const [selectedModel, setSelectedModel] = useState<ModelInfo | null>(null)
  const {
    messages,
    isLoading,
    isStreaming,
    error,
    modelStatus,
    downloadProgress,
    sendMessage,
    stopGeneration,
    prepareModel,
  } = useChat(selectedModel?.id || DEFAULT_MODEL)

  useEffect(() => {
    checkLLMReady().then((ready) => {
      setLlmInitializing(false)
    })
  }, [])

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error.message, [{ text: 'OK' }])
    }
  }, [error])

  const handleDownloadModel = async (model: ModelInfo, onProgress: (p: number) => void) => {
    await llmService.downloadModel(model.id, (progress: DownloadProgress) => {
      onProgress(progress.percentage)
    })
  }

  const handleDeleteModel = async (model: ModelInfo) => {
    await llmService.deleteModel(model.id)
  }

  const handleLoadModel = async () => {
    try {
      await prepareModel()
      setShowModelSelector(false)
    } catch {
      // Error handled by hook
    }
  }

  const handleSelectModel = (model: ModelInfo) => {
    setSelectedModel(model)
  }

  if (showModelSelector) {
    return (
      <ModelSelector
        onSelectModel={handleSelectModel}
        onLoadModel={handleLoadModel}
        onDownloadModel={handleDownloadModel}
        onDeleteModel={handleDeleteModel}
        onDownloadProgress={(progress) => {
          // Progress is tracked via llmService listeners in useChat
        }}
        currentModelId={selectedModel?.id || DEFAULT_MODEL}
        modelStatus={modelStatus}
        downloadProgress={downloadProgress}
        onClose={() => {
          if (selectedModel || modelStatus === 'ready') {
            setShowModelSelector(false)
          }
        }}
      />
    )
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <View style={styles.webMessage}>
          <Text style={styles.icon}>🚫</Text>
          <Title text="On-Device AI Not Available" />
          <Subtitle text="On-device LLM inference is not supported on web. Please use the iOS or Android app to access AI features." />
        </View>
      </View>
    )
  }

  if (llmInitializing) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Title text="AI Chat" />
        <Subtitle text="Initializing on-device AI..." />
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.headerBar}>
        <ModelStatusBar status={modelStatus} progress={downloadProgress} />
        <TouchableOpacity
          style={styles.changeModelButton}
          onPress={() => setShowModelSelector(true)}
        >
          <Text style={styles.changeModelButtonText}>Models</Text>
        </TouchableOpacity>
      </View>

      {messages.length === 0 && modelStatus === 'ready' && (
        <View style={styles.welcome}>
          <Title text="AI Chat" />
          <Subtitle text="Model loaded and ready" />
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: '#007AFF' }]}
              onPress={() => sendMessage('Hello! Introduce yourself.')}
            >
              <Text style={styles.startButtonText}>Start Chatting</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {messages.length === 0 && modelStatus === 'preparing' && (
        <View style={styles.welcome}>
          <Title text="AI Chat" />
          <Subtitle text="Loading model into memory..." />
          <View style={styles.buttonContainer}>
            <View style={[styles.startButton, { backgroundColor: theme.backgroundSelected }]}>
              <Text style={styles.startButtonText}>Preparing...</Text>
            </View>
          </View>
        </View>
      )}

      {messages.length === 0 && modelStatus === 'error' && (
        <View style={styles.welcome}>
          <Title text="AI Chat" />
          <Subtitle text="Failed to initialize LLM. Please restart the app." />
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: '#FF9500' }]}
              onPress={() => {
                setLlmInitializing(true)
                setTimeout(() => {
                  checkLLMReady().then((ready) => {
                    setLlmInitializing(false)
                  })
                }, 1000)
              }}
            >
              <Text style={styles.startButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {messages.length > 0 && <MessageList messages={messages} />}

      {modelStatus === 'ready' && (
        <ChatInput
          onSend={sendMessage}
          isLoading={isLoading}
          isStreaming={isStreaming}
          onStop={stopGeneration}
        />
      )}
    </View>
  )
}

function Title({ text }: { text: string }) {
  const theme = useTheme()
  return <Text style={[styles.title, { color: theme.text }]}>{text}</Text>
}

function Subtitle({ text }: { text: string }) {
  const theme = useTheme()
  return <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{text}</Text>
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeModelButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#007AFF20',
    marginRight: 8,
  },
  changeModelButtonText: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  webMessage: {
    alignItems: 'center',
    padding: 32,
    maxWidth: 400,
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  welcome: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  buttonContainer: {
    marginTop: 16,
  },
  startButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
})
