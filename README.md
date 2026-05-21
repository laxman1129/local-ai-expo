# AI Expo - On-Device AI Chat App

An Expo React Native app with on-device LLM inference using `llama.rn` and `@react-native-ai/llama`. Runs GGUF models entirely on-device — no API calls, no network required.

## Features

- **On-Device LLM Inference**: Runs GGUF models locally using llama.cpp via `llama.rn`
- **Dynamic Model Discovery**: Fetches available GGUF models from HuggingFace API
- **Device-Aware Filtering**: Filters models based on device RAM capacity
- **Model Management**: Download, select, load, unload, and delete models
- **GPU Acceleration**: Metal (iOS) and OpenCL (Android) support
- **Dark/Light Theme**: Automatic theme switching
- **Cross-Platform**: iOS and Android support

## Model Management

### Home Screen
- Shows current model status in the header
- Chat interface with streaming responses
- "Models" button navigates to Explore tab

### Explore Tab
- **Browse Models**: Full-screen model selector with search and filter
- **Download**: Tap "Download" on any model (one at a time)
- **Select & Load**: Tap "Select & Load" on downloaded models to switch and load into memory
- **Load**: Tap "Load" on the currently selected downloaded model
- **Unload**: Tap "Unload" on a loaded model to free RAM
- **Delete**: Tap "Delete" on any downloaded model to remove it from storage
- **Compatible Filter**: Toggle to show only models that fit your device's RAM

### Model Selection Flow
1. Open Explore tab
2. Downloaded models appear at the top of the list
3. Tap "Select & Load" on any downloaded model to switch and load it
4. Home screen automatically updates to use the newly selected model

## Get Started

### Prerequisites
- Node.js 18+
- Java JDK 17+ (for Android builds)
- Xcode (for iOS builds) or Android Studio (for Android builds)
- Physical device recommended (emulators may not support GPU acceleration)

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the app:
   ```bash
   npx expo start
   ```

3. Run on device:
   ```bash
   # Android
   npx expo run:android

   # iOS
   npx expo run:ios
   ```

### Environment Setup

If you encounter Java-related build errors:
```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=$HOME/Library/Android/sdk
```

## Tech Stack

| Category | Package |
|----------|---------|
| Framework | Expo SDK 55 |
| LLM Runtime | `llama.rn` + `@react-native-ai/llama` |
| AI SDK | `ai` (Vercel AI SDK v5) |
| Routing | `expo-router` |
| Device Info | `expo-device` |
| File System | `expo-file-system` |
| Theme | Built-in (dark/light) |

## Model Format

Models must be in GGUF format. The model ID format is: `owner/repo/filename.gguf`

Examples:
- `ggml-org/SmolLM3-3B-GGUF/SmolLM3-Q4_K_M.gguf`
- `Qwen/Qwen2.5-3B-Instruct-GGUF/qwen2.5-3b-instruct-q3_k_m.gguf`

## Project Structure

```
src/
├── app/
│   ├── _layout.tsx          # Tab navigation setup
│   ├── index.tsx            # Home/Chat screen
│   └── explore.tsx          # Model management screen
├── components/
│   ├── chat/
│   │   ├── chat-input.tsx
│   │   ├── message-list.tsx
│   │   └── model-status.tsx
│   └── models/
│       ├── model-card.tsx
│       └── model-selector.tsx
├── constants/
│   ├── models.ts            # ModelInfo interface & defaults
│   └── theme.ts
├── hooks/
│   ├── use-chat.ts          # Chat logic hook
│   └── use-theme.ts
├── services/
│   ├── huggingface.ts       # HuggingFace API service
│   └── llm.ts               # LLM service (download, load, delete)
├── stores/
│   └── model-store.ts       # Cross-screen model state
└── utils/
    ├── device-memory.ts     # Device RAM detection
    └── llm-platform.ts      # Platform-specific LLM loading
```

## Learn More

- [Expo Documentation](https://docs.expo.dev/)
- [llama.rn GitHub](https://github.com/mybigday/llama.rn)
- [React Native AI Docs](https://www.react-native-ai.dev/docs/llama/getting-started)
- [HuggingFace GGUF Models](https://huggingface.co/models?library=gguf)
