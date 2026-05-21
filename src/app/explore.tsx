import React, { useState, useCallback } from 'react'
import { ModelSelector } from '@/components/models/model-selector'
import { type ModelInfo } from '@/constants/models'
import { llmService, type DownloadProgress, type ModelStatus } from '@/services/llm'
import { useTheme } from '@/hooks/use-theme'
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect } from 'expo-router'
import { setSelectedModelId, getSelectedModelId } from '@/stores/model-store'

export default function ExploreScreen() {
  const insets = useSafeAreaInsets()
  const theme = useTheme()
  const [currentModelId, setCurrentModelId] = useState(getSelectedModelId())
  const [modelStatus, setModelStatus] = useState<ModelStatus>('not-downloaded')
  const [downloadProgress, setDownloadProgress] = useState(0)
  const [showSelector, setShowSelector] = useState(true)

  useFocusEffect(
    useCallback(() => {
      setShowSelector(true)
      const id = getSelectedModelId()
      setCurrentModelId(id)
      llmService.checkModelStatus(id).then(setModelStatus).catch(() => setModelStatus('not-downloaded'))
    }, [])
  )

  const handleSelectModel = async (model: ModelInfo) => {
    setCurrentModelId(model.id)
    setSelectedModelId(model.id)
    const status = await llmService.checkModelStatus(model.id)
    setModelStatus(status)
  }

  const handleSelectAndLoadModel = async (model: ModelInfo) => {
    setCurrentModelId(model.id)
    setSelectedModelId(model.id)
    try {
      await llmService.prepareModel(model.id)
      const status = llmService.getStatus()
      setModelStatus(status)
    } catch {
      // Error handled by service
    }
  }

  const handleLoadModel = async () => {
    try {
      await llmService.prepareModel(currentModelId)
      const status = llmService.getStatus()
      setModelStatus(status)
    } catch (err) {
      setModelStatus('error')
      Alert.alert(
        'Failed to Load Model',
        err instanceof Error ? err.message : 'An unknown error occurred while loading the model.'
      )
    }
  }

  const handleUnloadModel = async () => {
    try {
      await llmService.unloadModel()
      const status = await llmService.checkModelStatus(currentModelId)
      setModelStatus(status)
    } catch {
      // Error handled by service
    }
  }

  const handleDownloadModel = async (model: ModelInfo, onProgress: (p: number) => void) => {
    await llmService.downloadModel(model.id, (progress: DownloadProgress) => {
      onProgress(progress.percentage)
    })
    const status = await llmService.checkModelStatus(model.id)
    setModelStatus(status)
  }

  const handleDeleteModel = async (model: ModelInfo) => {
    await llmService.deleteModel(model.id)
    const status = await llmService.checkModelStatus(currentModelId)
    setModelStatus(status)
  }

  if (!showSelector) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Explore</Text>
          <TouchableOpacity
            style={styles.openButton}
            onPress={() => setShowSelector(true)}
          >
            <Text style={styles.openButtonText}>Browse Models</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statusContainer}>
          <Text style={[styles.statusText, { color: theme.textSecondary }]}>
            Current: {currentModelId.split('/').pop()?.replace('.gguf', '')}
          </Text>
          <Text style={[styles.statusBadge, { color: getStatusColor(modelStatus) }]}>
            {formatStatus(modelStatus)}
          </Text>
          {downloadProgress > 0 && modelStatus === 'downloading' && (
            <Text style={[styles.progressText, { color: theme.textSecondary }]}>
              {Math.round(downloadProgress)}%
            </Text>
          )}
        </View>

        {modelStatus === 'downloaded' && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#34C759' }]}
            onPress={async () => {
              await handleLoadModel()
            }}
          >
            <Text style={styles.actionButtonText}>Load Model</Text>
          </TouchableOpacity>
        )}

        {modelStatus === 'ready' && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
            onPress={async () => {
              await llmService.unloadModel()
              const status = await llmService.checkModelStatus(currentModelId)
              setModelStatus(status)
            }}
          >
            <Text style={styles.actionButtonText}>Unload Model</Text>
          </TouchableOpacity>
        )}
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ModelSelector
        onSelectModel={handleSelectModel}
        onSelectAndLoadModel={handleSelectAndLoadModel}
        onLoadModel={handleLoadModel}
        onUnloadModel={handleUnloadModel}
        onDownloadModel={handleDownloadModel}
        onDeleteModel={handleDeleteModel}
        onDownloadProgress={setDownloadProgress}
        currentModelId={currentModelId}
        modelStatus={modelStatus}
        downloadProgress={downloadProgress}
        onClose={() => setShowSelector(false)}
      />
    </View>
  )
}

function formatStatus(status: ModelStatus): string {
  const map: Record<ModelStatus, string> = {
    'not-downloaded': 'Not Downloaded',
    'downloading': 'Downloading',
    'downloaded': 'Downloaded',
    'preparing': 'Loading',
    'ready': 'Ready',
    'error': 'Error',
  }
  return map[status]
}

function getStatusColor(status: ModelStatus): string {
  const map: Record<ModelStatus, string> = {
    'not-downloaded': '#8E8E93',
    'downloading': '#FF9500',
    'downloaded': '#5856D6',
    'preparing': '#FF9500',
    'ready': '#34C759',
    'error': '#FF3B30',
  }
  return map[status]
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
  },
  openButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#007AFF',
  },
  openButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  statusContainer: {
    marginTop: 40,
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 16,
  },
  statusBadge: {
    fontSize: 18,
    fontWeight: '600',
  },
  progressText: {
    fontSize: 14,
  },
  actionButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
})
