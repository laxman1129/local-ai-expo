import React from 'react'
import { FlatList, StyleSheet } from 'react-native'
import { MessageBubble } from './message-bubble'
import { type Message } from '@/services/llm'
import { useTheme } from '@/hooks/use-theme'

interface MessageListProps {
  messages: Message[]
}

export function MessageList({ messages }: MessageListProps) {
  const theme = useTheme()

  return (
    <FlatList
      data={messages}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <MessageBubble
          content={item.content}
          isUser={item.role === 'user'}
          timestamp={item.timestamp}
        />
      )}
      contentContainerStyle={[
        styles.listContent,
        { backgroundColor: theme.background },
      ]}
      inverted={false}
      keyboardShouldPersistTaps="handled"
    />
  )
}

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 16,
    flexGrow: 1,
  },
})
