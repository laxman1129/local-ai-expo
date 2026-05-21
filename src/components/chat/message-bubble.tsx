import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { useTheme } from '@/hooks/use-theme'

interface MessageBubbleProps {
  content: string
  isUser: boolean
  timestamp: number
}

export function MessageBubble({ content, isUser, timestamp }: MessageBubbleProps) {
  const theme = useTheme()

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.assistantContainer]}>
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isUser ? theme.backgroundSelected : theme.backgroundElement,
          },
        ]}
      >
        <Text style={[styles.text, { color: theme.text }]}>{content}</Text>
        <Text style={[styles.timestamp, { color: theme.textSecondary }]}>
          {new Date(timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  assistantContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  text: {
    fontSize: 16,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    textAlign: 'right',
  },
})
