import React from 'react'
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native'
import { type ModelStatus } from '@/services/llm'
import { useTheme } from '@/hooks/use-theme'

interface ModelStatusProps {
  status: ModelStatus
  progress: number
}

export function ModelStatusBar({ status, progress }: ModelStatusProps) {
  const theme = useTheme()

  const getStatusText = () => {
    switch (status) {
      case 'not-downloaded':
        return 'Model not downloaded'
      case 'downloading':
        return `Downloading model: ${Math.round(progress)}%`
      case 'downloaded':
        return 'Model downloaded (not loaded)'
      case 'preparing':
        return 'Loading model into memory...'
      case 'ready':
        return 'Model ready'
      case 'error':
        return 'Model error'
      default:
        return ''
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'not-downloaded':
        return theme.textSecondary
      case 'downloading':
        return '#FF9500'
      case 'downloaded':
        return '#5856D6'
      case 'preparing':
        return '#FF9500'
      case 'ready':
        return '#34C759'
      case 'error':
        return '#FF3B30'
      default:
        return theme.textSecondary
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundElement }]}>
      {(status === 'downloading' || status === 'preparing') && (
        <ActivityIndicator size="small" color={getStatusColor()} style={styles.spinner} />
      )}
      {(status === 'ready' || status === 'downloaded') && <View style={[styles.dot, { backgroundColor: getStatusColor() }]} />}
      <Text style={[styles.text, { color: getStatusColor() }]}>{getStatusText()}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  spinner: {
    marginRight: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
})
