import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { type ModelInfo } from '@/constants/models'
import { useTheme } from '@/hooks/use-theme'

interface ModelCardProps {
  model: ModelInfo
  isDownloaded: boolean
  isSelected: boolean
  onDownload: () => void
  onSelect: () => void
}

export function ModelCard({
  model,
  isDownloaded,
  isSelected,
  onDownload,
  onSelect,
}: ModelCardProps) {
  const theme = useTheme()

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: isSelected ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: isSelected ? '#007AFF' : 'transparent',
        },
      ]}
      onPress={onSelect}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={[styles.name, { color: theme.text }]}>{model.name}</Text>
          {model.recommended && (
            <View style={[styles.badge, { backgroundColor: '#007AFF' }]}>
              <Text style={styles.badgeText}>Recommended</Text>
            </View>
          )}
        </View>
        <Text style={[styles.size, { color: theme.textSecondary }]}>{model.size}</Text>
      </View>

      <Text style={[styles.description, { color: theme.textSecondary }]}>
        {model.description}
      </Text>

      <View style={styles.footer}>
        <Text style={[styles.quantization, { color: theme.textSecondary }]}>
          Quantization: {model.quantization}
        </Text>
        {isDownloaded ? (
          <View style={[styles.statusBadge, { backgroundColor: '#34C759' }]}>
            <Text style={styles.statusText}>Downloaded</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: '#007AFF' }]}
            onPress={onDownload}
            activeOpacity={0.8}
          >
            <Text style={styles.downloadButtonText}>Download</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  name: {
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
  size: {
    fontSize: 14,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quantization: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  downloadButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
})
