import React, { useState } from 'react'
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { useTheme } from '@/hooks/use-theme'

interface ChatInputProps {
  onSend: (message: string) => void
  isLoading: boolean
  isStreaming: boolean
  onStop: () => void
}

export function ChatInput({ onSend, isLoading, isStreaming, onStop }: ChatInputProps) {
  const [text, setText] = useState('')
  const theme = useTheme()

  const handleSend = () => {
    if (text.trim() && !isLoading) {
      onSend(text.trim())
      setText('')
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundElement }]}>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.background,
            color: theme.text,
          },
        ]}
        value={text}
        onChangeText={setText}
        placeholder="Type a message..."
        placeholderTextColor={theme.textSecondary}
        multiline
        maxLength={1000}
        editable={!isLoading}
      />
      {isStreaming ? (
        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#FF3B30' }]}
          onPress={onStop}
        >
          <View style={styles.stopIcon} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor: text.trim() ? '#007AFF' : theme.backgroundSelected,
            },
          ]}
          onPress={handleSend}
          disabled={!text.trim() || isLoading}
        >
          <View style={styles.sendIcon} />
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    maxHeight: 100,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#FFFFFF',
    marginLeft: 2,
  },
  stopIcon: {
    width: 14,
    height: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
})
