import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/hooks/use-theme'
import { type ModelInfo } from '@/constants/models'
import { fetchGGUFModels, filterModelsByMemory } from '@/services/huggingface'
import { getDeviceMemoryInfo } from '@/utils/device-memory'
import { llmService, type ModelStatus } from '@/services/llm'

interface ModelSelectorProps {
  onSelectModel: (model: ModelInfo) => void
  onSelectAndLoadModel: (model: ModelInfo) => void
  onLoadModel: () => void
  onUnloadModel: () => void
  onDownloadModel: (model: ModelInfo, onProgress: (p: number) => void) => Promise<void>
  onDeleteModel: (model: ModelInfo) => Promise<void>
  onDownloadProgress: (progress: number) => void
  currentModelId?: string
  modelStatus: ModelStatus
  downloadProgress: number
  onClose: () => void
}

export function ModelSelector({
  onSelectModel,
  onSelectAndLoadModel,
  onLoadModel,
  onUnloadModel,
  onDownloadModel,
  onDeleteModel,
  onDownloadProgress,
  currentModelId,
  modelStatus,
  downloadProgress,
  onClose,
}: ModelSelectorProps) {
  const insets = useSafeAreaInsets()
  const theme = useTheme()
  const [models, setModels] = useState<ModelInfo[]>([])
  const [filteredModels, setFilteredModels] = useState<ModelInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [deviceMemory, setDeviceMemory] = useState<{ tier: string; totalGB: number } | null>(null)
  const [filterMode, setFilterMode] = useState<'all' | 'compatible'>('compatible')
  const [downloadedModels, setDownloadedModels] = useState<Set<string>>(new Set())
  const [downloadingModelId, setDownloadingModelId] = useState<string | null>(null)
  const [isPreparing, setIsPreparing] = useState(false)

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadData = async () => {
    try {
      const [fetchedModels, memoryInfo] = await Promise.all([
        fetchGGUFModels(),
        getDeviceMemoryInfo(),
      ])

      setDeviceMemory({
        tier: memoryInfo.tier,
        totalGB: memoryInfo.totalMemoryBytes / (1024 * 1024 * 1024),
      })

      const downloaded = new Set<string>()
      for (const model of fetchedModels) {
        const isDownloaded = await llmService.isModelDownloaded(model.id)
        if (isDownloaded) {
          downloaded.add(model.id)
        }
      }
      setDownloadedModels(downloaded)

      setModels(fetchedModels)
      applyFilters(fetchedModels, '', 'compatible', memoryInfo.availableMemoryBytes, downloaded)
    } catch {
      Alert.alert('Error', 'Failed to fetch models. Please check your internet connection.')
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = useCallback(
    (modelList: ModelInfo[], query: string, mode: 'all' | 'compatible', availableMemory: number, downloaded: Set<string>) => {
      let filtered = modelList

      if (mode === 'compatible') {
        filtered = filterModelsByMemory(filtered, availableMemory)
      }

      if (query.trim()) {
        const lowerQuery = query.toLowerCase()
        filtered = filtered.filter(
          (m) =>
            m.name.toLowerCase().includes(lowerQuery) ||
            m.description.toLowerCase().includes(lowerQuery) ||
            m.quantization.toLowerCase().includes(lowerQuery)
        )
      }

      const downloadedList = filtered.filter((m) => downloaded.has(m.id))
      const notDownloadedList = filtered.filter((m) => !downloaded.has(m.id))
      setFilteredModels([...downloadedList, ...notDownloadedList])
    },
    []
  )

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    getDeviceMemoryInfo().then((mem) => {
      applyFilters(models, query, filterMode, mem.availableMemoryBytes, downloadedModels)
    })
  }

  const toggleFilterMode = async () => {
    const newMode = filterMode === 'all' ? 'compatible' : 'all'
    setFilterMode(newMode)
    const mem = await getDeviceMemoryInfo()
    applyFilters(models, searchQuery, newMode, mem.availableMemoryBytes, downloadedModels)
  }

  const handleDeleteModel = async (model: ModelInfo) => {
    Alert.alert(
      'Delete Model',
      `Are you sure you want to delete ${model.name}? This will free up ${model.size} of storage.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await onDeleteModel(model)
              setDownloadedModels((prev) => {
                const next = new Set(prev)
                next.delete(model.id)
                return next
              })
            } catch {
              Alert.alert('Error', 'Failed to delete model')
            }
          },
        },
      ]
    )
  }

  const handleDownload = async (model: ModelInfo) => {
    if (downloadingModelId) {
      Alert.alert('Download in Progress', 'Please wait for the current download to finish.')
      return
    }

    setDownloadingModelId(model.id)
    try {
      await onDownloadModel(model, (progress) => {
        onDownloadProgress(progress)
      })
      setDownloadedModels((prev) => new Set(prev).add(model.id))
    } catch {
      // Error handled by parent
    } finally {
      setDownloadingModelId(null)
    }
  }

  const handleLoadModel = async () => {
    setIsPreparing(true)
    try {
      await onLoadModel()
    } finally {
      setIsPreparing(false)
    }
  }

  const handleSelectAndLoad = async (model: ModelInfo) => {
    setIsPreparing(true)
    try {
      await onSelectAndLoadModel(model)
    } finally {
      setIsPreparing(false)
    }
  }

  const renderModel = ({ item }: { item: ModelInfo }) => {
    const isCurrentModel = item.id === currentModelId
    const isDownloaded = downloadedModels.has(item.id)
    const isDownloading = downloadingModelId === item.id
    const isCompatible = deviceMemory
      ? (item.sizeBytes || 0) <= deviceMemory.totalGB * 1024 * 1024 * 1024 * 0.4
      : true
    const isDownloadingOther = downloadingModelId !== null && !isDownloading

    return (
      <View
        style={[
          styles.modelCard,
          {
            backgroundColor: isCurrentModel ? theme.backgroundSelected : theme.backgroundElement,
            borderColor: isCurrentModel ? '#007AFF' : 'transparent',
            opacity: isDownloadingOther ? 0.5 : 1,
          },
        ]}
      >
        <View style={styles.modelContent}>
          <View style={styles.modelHeader}>
            <View style={styles.titleRow}>
              <Text style={[styles.modelName, { color: theme.text }]}>{item.name}</Text>
              {isCurrentModel && (
                <View style={[styles.badge, { backgroundColor: '#007AFF' }]}>
                  <Text style={styles.badgeText}>Selected</Text>
                </View>
              )}
            </View>
            <Text style={[styles.modelSize, { color: theme.textSecondary }]}>{item.size}</Text>
          </View>

          <Text style={[styles.modelDesc, { color: theme.textSecondary }]}>{item.description}</Text>

          <View style={styles.modelFooter}>
            <View style={styles.footerLeft}>
              <Text style={[styles.quantBadge, { color: theme.textSecondary }]}>
                {item.quantization}
              </Text>
              {item.downloads && (
                <Text style={[styles.downloadCount, { color: theme.textSecondary }]}>
                  {(item.downloads / 1000).toFixed(0)}k downloads
                </Text>
              )}
            </View>
            {!isCompatible && (
              <View style={[styles.incompatibleBadge, { backgroundColor: '#FF950020' }]}>
                <Text style={[styles.incompatibleText, { color: '#FF9500' }]}>May not fit</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.modelActions}>
          {isDownloading ? (
            <View style={[styles.actionButton, { backgroundColor: theme.backgroundSelected }]}>
              <Text style={[styles.actionButtonText, { color: theme.textSecondary }]}>
                Downloading... {Math.round(downloadProgress)}%
              </Text>
            </View>
          ) : isPreparing ? (
            <View style={[styles.actionButton, { backgroundColor: theme.backgroundSelected }]}>
              <ActivityIndicator size="small" color="#007AFF" style={styles.spinner} />
              <Text style={[styles.actionButtonText, { color: theme.textSecondary }]}>
                Loading...
              </Text>
            </View>
          ) : isDownloaded ? (
            <>
              {isCurrentModel && modelStatus === 'downloaded' && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: '#34C759' }]}
                  onPress={handleLoadModel}
                >
                  <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Load</Text>
                </TouchableOpacity>
              )}
              {!isCurrentModel && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: '#34C759' }]}
                  onPress={() => handleSelectAndLoad(item)}
                >
                  <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Select & Load</Text>
                </TouchableOpacity>
              )}
              {isCurrentModel && modelStatus === 'ready' && (
                <>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#FF9500' }]}
                    onPress={onUnloadModel}
                  >
                    <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Unload</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#FF3B3020' }]}
                    onPress={() => handleDeleteModel(item)}
                  >
                    <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>Delete</Text>
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#FF3B3020' }]}
                onPress={() => handleDeleteModel(item)}
              >
                <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>Delete</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: isDownloadingOther ? theme.backgroundSelected : '#007AFF',
                },
              ]}
              onPress={() => !isDownloadingOther && handleDownload(item)}
              disabled={isDownloadingOther}
            >
              <Text
                style={[
                  styles.actionButtonText,
                  {
                    color: isDownloadingOther ? theme.textSecondary : '#FFFFFF',
                  },
                ]}
              >
                {isDownloadingOther ? 'Downloading...' : 'Download'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          Fetching models from HuggingFace...
        </Text>
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Choose Model</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Text style={[styles.closeButtonText, { color: '#007AFF' }]}>Close</Text>
        </TouchableOpacity>
      </View>

      {isPreparing && (
        <View style={styles.preparingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={[styles.preparingText, { color: theme.text }]}>Loading model into memory...</Text>
          <Text style={[styles.preparingSubtext, { color: theme.textSecondary }]}>This may take a moment</Text>
        </View>
      )}

      {deviceMemory && (
        <View style={[styles.memoryInfo, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.memoryText, { color: theme.textSecondary }]}>
            Device: {deviceMemory.tier.toUpperCase()} tier ({deviceMemory.totalGB.toFixed(1)} GB RAM)
          </Text>
        </View>
      )}

      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: theme.backgroundElement, color: theme.text }]}
          placeholder="Search models..."
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          onChangeText={handleSearch}
        />
        <TouchableOpacity
          style={[
            styles.filterButton,
            {
              backgroundColor: filterMode === 'compatible' ? '#007AFF' : theme.backgroundElement,
            },
          ]}
          onPress={toggleFilterMode}
        >
          <Text
            style={[
              styles.filterButtonText,
              {
                color: filterMode === 'compatible' ? '#FFFFFF' : theme.textSecondary,
              },
            ]}
          >
            Compatible
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.resultCount, { color: theme.textSecondary }]}>
        {filteredModels.length} models found
      </Text>

      <FlatList
        data={filteredModels}
        keyExtractor={(item) => item.id}
        renderItem={renderModel}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No models match your search
            </Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  memoryInfo: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 8,
    borderRadius: 8,
  },
  memoryText: {
    fontSize: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: 'center',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  resultCount: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  modelCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
  },
  modelContent: {
    marginBottom: 12,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modelName: {
    fontSize: 18,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  modelSize: {
    fontSize: 14,
    fontWeight: '500',
  },
  modelDesc: {
    fontSize: 14,
    marginBottom: 12,
  },
  modelFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantBadge: {
    fontSize: 12,
    fontWeight: '500',
  },
  downloadCount: {
    fontSize: 12,
  },
  incompatibleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  incompatibleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modelActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  spinner: {
    marginRight: 2,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
  loadingText: {
    fontSize: 16,
  },
  preparingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    zIndex: 100,
  },
  preparingText: {
    fontSize: 18,
    fontWeight: '600',
  },
  preparingSubtext: {
    fontSize: 14,
  },
})
