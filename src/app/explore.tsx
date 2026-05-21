import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AVAILABLE_MODELS, DEFAULT_MODEL, DEFAULT_MODEL_CONFIG, type ModelConfig } from '@/constants/models'
import { ModelCard } from '@/components/models/model-card'
import { llmService } from '@/services/llm'
import { useTheme } from '@/hooks/use-theme'
import { isLLMAvailable } from '@/utils/llm-platform'

export default function ModelSettingsScreen() {
  const insets = useSafeAreaInsets()
  const theme = useTheme()
  const [selectedModel, setSelectedModel] = useState(DEFAULT_MODEL)
  const [downloadedModels, setDownloadedModels] = useState<Set<string>>(new Set())
  const [modelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG)
  const [autoPrepare, setAutoPrepare] = useState(true)

  useEffect(() => {
    checkDownloadedModels()
  }, [])

  const checkDownloadedModels = async () => {
    if (!isLLMAvailable()) {
      return
    }

    const downloaded = new Set<string>()
    for (const model of AVAILABLE_MODELS) {
      const isDownloaded = await llmService.isModelDownloaded(model.id)
      if (isDownloaded) {
        downloaded.add(model.id)
      }
    }
    setDownloadedModels(downloaded)
  }

  const handleDownload = async (modelId: string) => {
    try {
      await llmService.downloadModel(modelId, (progress) => {
        console.log(`Downloading ${modelId}: ${progress.percentage}%`)
      })
      setDownloadedModels((prev) => new Set([...prev, modelId]))
      Alert.alert('Success', 'Model downloaded successfully')
    } catch (error) {
      Alert.alert(
        'Download Failed',
        error instanceof Error ? error.message : 'Failed to download model'
      )
    }
  }

  const handleClearChat = () => {
    Alert.alert('Clear Chat', 'This feature will be available from the chat screen', [
      { text: 'OK' },
    ])
  }

  const handleUnloadModel = async () => {
    try {
      await llmService.unloadModel()
      Alert.alert('Success', 'Model unloaded from memory')
    } catch {
      Alert.alert('Error', 'Failed to unload model')
    }
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={styles.icon}>⚙️</Text>
        <Title text="Settings" />
        <Subtitle text="Model management is not available on web. Please use the iOS or Android app." />
      </View>
    )
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentInset={{ bottom: insets.bottom }}
    >
      <View style={styles.header}>
        <Title text="Model Settings" />
        <Subtitle text="Manage your on-device AI models" />
      </View>

      <View style={styles.section}>
        <SectionTitle text="Available Models" />
        {AVAILABLE_MODELS.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            isDownloaded={downloadedModels.has(model.id)}
            isSelected={selectedModel === model.id}
            onDownload={() => handleDownload(model.id)}
            onSelect={() => setSelectedModel(model.id)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <SectionTitle text="Generation Settings" />

        <SettingRow label="Temperature" value={modelConfig.temperature.toString()}>
          <View style={styles.sliderPlaceholder}>
            <Text style={[styles.sliderText, { color: theme.textSecondary }]}>
              {modelConfig.temperature.toFixed(1)} (0.0 - 1.0)
            </Text>
          </View>
        </SettingRow>

        <SettingRow label="Max Tokens" value={modelConfig.maxTokens.toString()}>
          <View style={styles.sliderPlaceholder}>
            <Text style={[styles.sliderText, { color: theme.textSecondary }]}>
              {modelConfig.maxTokens}
            </Text>
          </View>
        </SettingRow>

        <SettingRow label="Context Size" value={modelConfig.nCtx.toString()}>
          <View style={styles.sliderPlaceholder}>
            <Text style={[styles.sliderText, { color: theme.textSecondary }]}>
              {modelConfig.nCtx} tokens
            </Text>
          </View>
        </SettingRow>

        <SettingRow label="GPU Layers" value={modelConfig.nGpuLayers.toString()}>
          <View style={styles.sliderPlaceholder}>
            <Text style={[styles.sliderText, { color: theme.textSecondary }]}>
              {modelConfig.nGpuLayers} (max GPU offloading)
            </Text>
          </View>
        </SettingRow>
      </View>

      <View style={styles.section}>
        <SectionTitle text="Options" />

        <View style={[styles.optionRow, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.optionLeft}>
            <Text style={[styles.optionLabel, { color: theme.text }]}>Auto-prepare Model</Text>
            <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
              Automatically load model into memory when ready
            </Text>
          </View>
          <Switch
            value={autoPrepare}
            onValueChange={setAutoPrepare}
            trackColor={{ false: theme.backgroundSelected, true: '#34C759' }}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle text="Actions" />

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.backgroundElement }]}
          onPress={handleUnloadModel}
          activeOpacity={0.7}
        >
          <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>Unload Model from Memory</Text>
          <Text style={[styles.actionButtonDescription, { color: theme.textSecondary }]}>
            Free up RAM by unloading the current model
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.backgroundElement }]}
          onPress={handleClearChat}
          activeOpacity={0.7}
        >
          <Text style={[styles.actionButtonText, { color: '#FF9500' }]}>Clear Chat History</Text>
          <Text style={[styles.actionButtonDescription, { color: theme.textSecondary }]}>
            Remove all messages from current conversation
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.textSecondary }]}>
          Models are stored in your app&apos;s document directory.
        </Text>
          <Text style={[styles.footerText, { color: theme.textSecondary }]}>
            On-device AI runs entirely on your device. No data is sent to any server.
          </Text>
      </View>
    </ScrollView>
  )
}

function SectionTitle({ text }: { text: string }) {
  const theme = useTheme()
  return <Text style={[styles.sectionTitle, { color: theme.text }]}>{text}</Text>
}

function Title({ text }: { text: string }) {
  const theme = useTheme()
  return <Text style={[styles.title, { color: theme.text }]}>{text}</Text>
}

function Subtitle({ text }: { text: string }) {
  const theme = useTheme()
  return <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{text}</Text>
}

function SettingRow({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children?: React.ReactNode
}) {
  const theme = useTheme()
  return (
    <View style={[styles.settingRow, { backgroundColor: theme.backgroundElement }]}>
      <View>
        <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.settingValue, { color: theme.textSecondary }]}>{value}</Text>
      </View>
      {children}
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
    padding: 32,
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  settingRow: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingValue: {
    fontSize: 14,
  },
  sliderPlaceholder: {
    padding: 8,
  },
  sliderText: {
    fontSize: 14,
  },
  optionRow: {
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionLeft: {
    flex: 1,
    marginRight: 16,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
  },
  actionButton: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  actionButtonDescription: {
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
})
