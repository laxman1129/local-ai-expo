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

## Build & Deploy

> **Important:** This app uses custom native modules (`llama.rn`) and cannot run in Expo Go. You must create a development build or production build.

### Prerequisites

| Requirement | iOS | Android |
|-------------|-----|---------|
| OS | macOS | macOS / Linux / Windows |
| Node.js | 18+ | 18+ |
| Xcode | 15+ | — |
| Android Studio | — | Required |
| Java JDK | — | 17+ |
| Physical device | Required | Required |

> Emulators/simulators are **not supported** — LLM inference requires a physical device with GPU acceleration.

### Environment Setup

```bash
# Java (Android builds on macOS)
export JAVA_HOME=/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=$HOME/Library/Android/sdk

# Add to ~/.zshrc for persistence
```

### 1. Install Dependencies

```bash
npm install
```

### 2. Development Build (Run on Device)

Build and install the native app directly on your connected device:

```bash
# Android
npx expo run:android

# iOS
npx expo run:ios
```

**First build takes 5–15 minutes.** After the initial build, use hot reloading:

```bash
npx expo start --dev-client
```

### 3. Production Build (EAS Build)

Use [EAS Build](https://docs.expo.dev/build/introduction/) for cloud-based production builds (no local Xcode/Android Studio required).

#### Install EAS CLI

```bash
npm install -g eas-cli
eas login
```

#### Configure EAS

Create `eas.json` at the project root:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "android": {
        "buildType": "apk"
      },
      "ios": {
        "buildType": "release"
      }
    },
    "production": {}
  }
}
```

#### Build Commands

```bash
# Development build (internal testing)
eas build --platform android --profile development
eas build --platform ios --profile development

# Preview APK/IPA (side-loading)
eas build --platform android --profile preview
eas build --platform ios --profile preview

# Production build (App Store / Play Store)
eas build --platform android --profile production
eas build --platform ios --profile production
```

### 4. Submit to App Stores

#### Android (Google Play)

```bash
# Generate AAB and submit
eas build --platform android --profile production
eas submit --platform android
```

#### iOS (App Store)

```bash
# Build and submit
eas build --platform ios --profile production
eas submit --platform ios
```

### 5. OTA Updates (EAS Update)

Push JavaScript-only updates without rebuilding the native app:

```bash
npx eas update --branch production --message "Fix: improve error handling"
```

> Only JS/asset changes can be OTA-updated. Native module changes require a new build.

### Troubleshooting Builds

| Error | Fix |
|-------|-----|
| `getConstants of null` | Running in Expo Go. Use `npx expo run:android` instead. |
| `No connected device` | Connect a physical device via USB and enable USB debugging. |
| Build fails after dependency change | Run `npx expo prebuild --clean` then rebuild. |
| Java heap space | Set `org.gradle.jvmargs=-Xmx4g` in `android/gradle.properties`. |
| CocoaPods error (iOS) | Run `cd ios && pod install && cd ..` then rebuild. |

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
