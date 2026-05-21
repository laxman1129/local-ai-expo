import React, { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert, Platform, ActivityIndicator } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useChat } from '@/hooks/use-chat'
import { MessageList } from '@/components/chat/message-list'
import { ChatInput } from '@/components/chat/chat-input'
import { ModelStatusBar } from '@/components/chat/model-status'
import { useTheme } from '@/hooks/use-theme'
import { checkLLMReady, resetLlamaModule } from '@/utils/llm-platform'
import { getSelectedModelId, onModelChange } from '@/stores/model-store'
import { llmService } from '@/services/llm'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const theme = useTheme()
  const router = useRouter()
  const [llmInitializing, setLlmInitializing] = useState(true)
  const [modelId, setModelId] = useState(getSelectedModelId())
  const {
    messages,
    isLoading,
    isStreaming,
    error,
    modelStatus,
    downloadProgress,
    sendMessage,
    stopGeneration,
  } = useChat(modelId)

  useEffect(() => {
    checkLLMReady().then((ready) => {
      setLlmInitializing(false)
    })

    const unsubscribe = onModelChange((id) => {
      setModelId(id)
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error.message, [{ text: 'OK' }])
    }
  }, [error])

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
        <View style={styles.headerRight}>
          {modelStatus === 'ready' && (
            <Text style={[styles.modelName, { color: theme.textSecondary }]}>
              {modelId.split('/').pop()?.replace('.gguf', '')}
            </Text>
          )}
          <TouchableOpacity
            style={styles.changeModelButton}
            onPress={() => router.push('/explore')}
          >
            <Text style={styles.changeModelButtonText}>Models</Text>
          </TouchableOpacity>
        </View>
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

      {messages.length === 0 && modelStatus === 'downloaded' && (
        <View style={styles.welcome}>
          <Title text="AI Chat" />
          <Subtitle text="Model downloaded. Go to Explore to load it." />
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: '#007AFF' }]}
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.startButtonText}>Go to Explore</Text>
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
              onPress={async () => {
                setLlmInitializing(true)
                resetLlamaModule()
                await new Promise((resolve) => setTimeout(resolve, 1000))
                await checkLLMReady()
                await llmService.checkModelStatus(modelId)
                setLlmInitializing(false)
              }}
            >
              <Text style={styles.startButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {messages.length === 0 && (modelStatus === 'not-downloaded' || modelStatus === 'downloading') && (
        <View style={styles.welcome}>
          <Title text="AI Chat" />
          <Subtitle text="Download a model to get started" />
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: '#007AFF' }]}
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.startButtonText}>
                {modelStatus === 'downloading'
                  ? `Downloading... ${Math.round(downloadProgress)}%`
                  : 'Download Model'}
              </Text>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modelName: {
    fontSize: 11,
    fontWeight: '500',
    maxWidth: 120,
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
