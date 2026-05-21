import React, { Component, type ErrorInfo, type ReactNode } from 'react'
import { View, Text, StyleSheet, ScrollView } from 'react-native'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <View style={styles.container}>
          <Text style={styles.icon}>⚠️</Text>
          <Text style={styles.title}>Something went wrong</Text>
          <ScrollView style={styles.errorContainer}>
            <Text style={styles.errorText}>{this.state.error?.message}</Text>
            <Text style={styles.hint}>
              If you see native module errors, please run:{'\n\n'}
              npx expo run:android{'\n\n'}
              or{'\n\n'}
              npx expo run:ios{'\n\n'}
              to build the native app with LLM support.
            </Text>
          </ScrollView>
        </View>
      )
    }

    return this.props.children
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#000',
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  errorContainer: {
    maxWidth: 400,
    width: '100%',
  },
  errorText: {
    fontSize: 14,
    color: '#ff6b6b',
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  hint: {
    fontSize: 14,
    color: '#aaa',
    lineHeight: 20,
  },
})
