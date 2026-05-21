# @react-native-ai/llama Integration Requirements

## Implementation Status: ✅ COMPLETE & VERIFIED

**Date:** 2026-05-21
**Status:** All components implemented and verified on physical device
**Build Verification:** TypeScript ✅ | Lint ✅ | Web Export ✅ | Device Test ✅
**Verified On:** Samsung Galaxy S22 (SM-S901E)

See `IMPLEMENTATION_STATUS.md` for detailed implementation report.

---

## Project Context

**Application:** ai-expo (Expo 55, React Native 0.83.6, React 19)
**AI Provider:** @react-native-ai/llama (Callstack React Native AI)
**LLM Engine:** llama.cpp via llama.rn
**AI SDK:** Vercel AI SDK v5
**Model Format:** GGUF (from HuggingFace)

---

## 1. System Requirements

### 1.1 Compatibility Matrix

| Requirement | Current Status | Minimum Required | Notes |
|-------------|----------------|------------------|-------|
| React Native | ✅ 0.83.6 | >= 0.76.0 | New Architecture enabled by default in 0.83 |
| Expo SDK | ✅ 55.0.25 | Any with CNG support | Requires expo-build-properties plugin |
| React | ✅ 19.2.0 | >= 18.0 | Compatible |
| TypeScript | ✅ 5.9.2 | Any | Strict mode enabled |
| New Architecture | ✅ Enabled | Required | Default in RN 0.83+ |

### 1.2 Device Requirements

| Requirement | Specification | Notes |
|-------------|---------------|-------|
| **Platform** | iOS or Android (physical only) | Simulators/emulators NOT supported |
| **RAM** | 4GB+ recommended | Model shares RAM with OS and app |
| **Storage** | 1-4GB per model | Depends on quantization level |
| **iOS Acceleration** | Metal | Automatic, no config needed |
| **Android Acceleration** | OpenCL (GPU) or CPU | OpenCL requires plugin config |

### 1.3 Platform Support

| Platform | LLM Support | Notes |
|----------|-------------|-------|
| iOS (Physical Device) | ✅ Full | Metal GPU acceleration |
| Android (Physical Device) | ✅ Full | OpenCL GPU acceleration via plugin |
| iOS Simulator | ❌ Not Supported | Will fail at runtime |
| Android Emulator | ❌ Not Supported | Will fail at runtime |
| Web | ❌ Not Supported | Features must be hidden/disabled |

---

## 2. Dependencies

### 2.1 Required Packages

| Package | Version | Purpose | Installation |
|---------|---------|---------|--------------|
| `@react-native-ai/llama` | Latest | Llama provider for React Native AI | `npm install @react-native-ai/llama` |
| `llama.rn` | >= 0.10.0 | Underlying llama.cpp bindings (peer dependency) | `npm install llama.rn` |
| `ai` | v5 | Vercel AI SDK for unified API & streaming | `npm install ai` |
| `@ungap/structured-clone` | Latest | Polyfill for structuredClone | `npm install @ungap/structured-clone` |
| `@stardazed/streams-text-encoding` | Latest | Polyfill for TextEncoder/DecoderStream | `npm install @stardazed/streams-text-encoding` |
| `expo-build-properties` | Latest | Required for llama.rn Expo plugin | `npm install expo-build-properties` |

### 2.2 Recommended Packages

| Package | Version | Purpose | Installation |
|---------|---------|---------|--------------|
| `zod` | Latest | Schema validation for tool calling & structured outputs | `npm install zod` |
| `@react-native-async-storage/async-storage` | Latest | Persistent storage for chat history & preferences | `npm install @react-native-async-storage/async-storage` |

---

## 3. Configuration Requirements

### 3.1 Expo Plugin Configuration (app.json)

The `llama.rn` plugin must be added to the `plugins` array in `app.json`:

```json
{
  "expo": {
    "plugins": [
      "expo-router",
      [
        "llama.rn",
        {
          "enableEntitlements": true,
          "entitlementsProfile": "production",
          "forceCxx20": true,
          "enableOpenCL": true
        }
      ],
      ["expo-splash-screen", { ... }]
    ]
  }
}
```

#### Plugin Options Reference

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enableEntitlements` | boolean | `true` | Adds required iOS entitlements for model storage |
| `entitlementsProfile` | string | `"production"` | Signing profile: `"production"` or `"development"` |
| `forceCxx20` | boolean | `true` | Forces C++20 compilation (required by llama.cpp) |
| `enableOpenCL` | boolean | `true` | Enables GPU acceleration on Android via OpenCL |

### 3.2 Polyfills Configuration

#### 3.2.1 File Location

Create `polyfills.js` at the **project root** (NOT in `src/` directory):

```
ai-expo/
├── polyfills.js          # ← Must be at root level
├── app.json
├── package.json
└── src/
    └── app/
        └── _layout.tsx   # ← Import polyfills here
```

#### 3.2.2 Polyfills Code (Expo-specific)

```javascript
import { Platform } from 'react-native'
import structuredClone from '@ungap/structured-clone'

if (Platform.OS !== 'web') {
  const setupPolyfills = async () => {
    const { polyfillGlobal } =
      await import('react-native/Libraries/Utilities/PolyfillFunctions')

    const { TextEncoderStream, TextDecoderStream } =
      await import('@stardazed/streams-text-encoding')

    if (!('structuredClone' in global)) {
      polyfillGlobal('structuredClone', () => structuredClone)
    }

    polyfillGlobal('TextEncoderStream', () => TextEncoderStream)
    polyfillGlobal('TextDecoderStream', () => TextDecoderStream)
  }

  setupPolyfills()
}

export {}
```

#### 3.2.3 Import Requirement

Polyfills MUST be imported at the very top of the app entry point (`src/app/_layout.tsx`):

```typescript
import '../../polyfills'  // ← MUST be first import, before any other code

// ... rest of imports
```

**CRITICAL:** This import must execute before any AI SDK or Llama code runs.

### 3.3 Android ProGuard Rules (if enabled)

Add to `android/app/proguard-rules.pro`:

```proguard
# llama.rn
-keep class com.rnllama.** { *; }
```

### 3.4 Android OpenCL Manifest Entry (if using GPU acceleration)

Add to Android manifest:

```xml
<uses-native-library android:name="libOpenCL.so" android:required="false" />
```

---

## 4. Model Management Requirements

### 4.1 Model Storage

| Property | Value |
|----------|-------|
| **Storage Location** | `${DocumentDir}/llama-models/` |
| **Persistence** | Models persist across app sessions |
| **Management** | Manual download/delete via API |
| **Format** | GGUF only |

### 4.2 Model ID Format

All models use HuggingFace repository format:

```
owner/repo/filename.gguf
```

**Examples:**
- `ggml-org/SmolLM3-3B-GGUF/SmolLM3-Q4_K_M.gguf`
- `Qwen/Qwen2.5-3B-Instruct-GGUF/qwen2.5-3b-instruct-q3_k_m.gguf`
- `lmstudio-community/gemma-2-2b-it-GGUF/gemma-2-2b-it-Q3_K_M.gguf`

**Finding Models:** Browse at https://huggingface.co/models?library=gguf

### 4.3 Recommended Models for Mobile

| Model ID | Size | Quantization | Best For |
|----------|------|--------------|----------|
| `ggml-org/SmolLM3-3B-GGUF/SmolLM3-Q4_K_M.gguf` | ~1.8GB | Q4_K_M | Balanced performance and quality (Recommended) |
| `Qwen/Qwen2.5-3B-Instruct-GGUF/qwen2.5-3b-instruct-q3_k_m.gguf` | ~1.9GB | Q3_K_M | General conversations |
| `lmstudio-community/gemma-2-2b-it-GGUF/gemma-2-2b-it-Q3_K_M.gguf` | ~2.3GB | Q3_K_M | High quality responses |

### 4.4 Quantization Guidelines

| Quantization | Size | Quality | Use Case |
|--------------|------|---------|----------|
| Q2_K | Smallest | Lower | Resource-constrained devices |
| Q3_K_M | Small | Good | General mobile use |
| Q4_K_M | Medium | Very Good | **Recommended balance** |
| Q5_K_M | Larger | Excellent | High-end devices |
| Q6_K | Large | Near-original | Maximum quality (if storage allows) |

### 4.5 Model Lifecycle API

#### 4.5.1 Storage Functions

| Function | Signature | Returns | Description |
|----------|-----------|---------|-------------|
| `downloadModel` | `(modelId: string, progressCallback?: (progress: { percentage: number }) => void) => Promise<string>` | Model file path | Downloads model from HuggingFace with optional progress tracking |
| `getModelPath` | `(modelId: string) => string` | Model file path | Gets local path without downloading |
| `isModelDownloaded` | `(modelId: string) => Promise<boolean>` | Boolean | Checks if model is already downloaded |

#### 4.5.2 Model Instance Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `prepare()` | `() => Promise<void>` | Loads model into memory (REQUIRED before first use) |
| `unload()` | `() => Promise<void>` | Releases model from memory (frees RAM) |
| `getContext()` | `() => LlamaContext \| null` | Returns underlying native context (advanced usage) |

#### 4.5.3 Model Creation Options

```typescript
const model = llama.languageModel(modelPath, {
  projectorPath?: string,        // Path to multimodal projector (for vision/audio)
  projectorUseGpu?: boolean,     // Use GPU for multimodal (default: true)
  contextParams: {
    n_ctx?: number,              // Context window size (default: 2048, 4096 for multimodal)
    n_gpu_layers?: number,       // GPU layers for acceleration (default: 99)
  },
})
```

### 4.6 Model Lifecycle Flow

```
1. Check if downloaded → isModelDownloaded(modelId)
2. If not downloaded → downloadModel(modelId, progressCallback)
3. Create instance → llama.languageModel(modelPath, options?)
4. Prepare model → model.prepare()
5. Use for inference → generateText() / streamText()
6. When done → model.unload()
```

**IMPORTANT:** 
- `prepare()` should be called explicitly before first use
- If not called, model auto-prepares on first use but logs a warning
- Always `unload()` when done to free memory

---

## 5. Inference Capabilities

### 5.1 Supported Model Types

| Model Type | Method | Use Case |
|------------|--------|----------|
| Language Model | `llama.languageModel()` | Text generation, chat, reasoning |
| Embedding Model | `llama.textEmbeddingModel()` | Text embeddings for RAG, similarity search |
| Speech Model | `llama.speechModel()` | Text-to-speech with vocoder |
| Rerank Model | `llama.rerankModel()` | Document ranking for search/RAG |

### 5.2 Text Generation

#### 5.2.1 Non-Streaming (generateText)

```typescript
import { generateText } from 'ai'

const result = await generateText({
  model,
  prompt: 'Explain quantum computing in simple terms',
})

console.log(result.text)
```

#### 5.2.2 Streaming (streamText)

```typescript
import { streamText } from 'ai'

const { textStream } = streamText({
  model,
  prompt: 'Write a short story about a robot learning to paint',
})

for await (const delta of textStream) {
  console.log(delta)  // Token-by-token output
}
```

#### 5.2.3 Chat with Messages

```typescript
import { streamText } from 'ai'

const { textStream } = streamText({
  model,
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Hello!' },
  ],
})
```

### 5.3 Generation Options

| Option | Type | Range | Default | Description |
|--------|------|-------|---------|-------------|
| `temperature` | number | 0-1 | Model default | Controls randomness (0=deterministic, 1=creative) |
| `maxTokens` | number | 1+ | Model default | Maximum tokens to generate |
| `topP` | number | 0-1 | Model default | Nucleus sampling threshold |
| `topK` | number | 1+ | Model default | Top-K sampling parameter |
| `presencePenalty` | number | -2 to 2 | 0 | Penalize tokens based on presence in text |
| `frequencyPenalty` | number | -2 to 2 | 0 | Penalize tokens based on frequency in text |
| `stopSequences` | string[] | Any | [] | Stop generation when these sequences appear |
| `seed` | number | Any | Random | Random seed for reproducible outputs |

### 5.4 Tool Calling

#### 5.4.1 Tool Definition

```typescript
import { tool } from 'ai'
import { z } from 'zod'

const getWeather = tool({
  description: 'Get current weather information',
  inputSchema: z.object({
    city: z.string(),
  }),
  execute: async ({ city }) => {
    return `Weather in ${city}: Sunny, 25°C`
  },
})
```

#### 5.4.2 Usage

```typescript
const result = await generateText({
  model,
  prompt: 'What is the weather in Paris?',
  tools: {
    getWeather,
  },
})
```

**Note:** Tool calling requires models trained for function calling (e.g., Qwen2.5-Instruct series).

### 5.5 Structured JSON Output

```typescript
import { generateObject } from 'ai'
import { z } from 'zod'

const { object } = await generateObject({
  model,
  schema: z.object({
    name: z.string(),
    age: z.number(),
    hobbies: z.array(z.string()),
  }),
  prompt: 'Generate a fictional person profile',
})

console.log(object)
// { name: 'Alice', age: 28, hobbies: ['reading', 'hiking'] }
```

### 5.6 Reasoning Models

Models like DeepSeek-R1 support reasoning with automatic `<think>` tag handling:

```typescript
const result = await generateText({
  model,
  prompt: 'Solve this math problem step by step: 2x + 5 = 13',
})

console.log(result.text)       // Main response
console.log(result.reasoning)  // Separated reasoning content
```

**Streaming events for reasoning:**
- `reasoning-start`
- `reasoning-delta`
- `reasoning-end`

### 5.7 Multimodal (Vision & Audio)

#### 5.7.1 Setup

```typescript
const model = llama.languageModel(modelPath, {
  projectorPath: '/path/to/mmproj-model.gguf',  // Required for multimodal
  projectorUseGpu: true,                         // Use GPU for multimodal processing
  contextParams: {
    n_ctx: 4096,  // Larger context for multimodal
    n_gpu_layers: 99,
  },
})
```

#### 5.7.2 Usage

```typescript
const result = await generateText({
  model,
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'What do you see in this image?' },
        {
          type: 'file',
          mediaType: 'image/jpeg',
          data: 'file:///path/to/image.jpg',  // or base64 data URL
        },
      ],
    },
  ],
})
```

#### 5.7.3 Supported Formats

| Media Type | Formats |
|------------|---------|
| Images | JPEG, PNG, BMP, GIF, TGA, HDR, PIC, PNM |
| Audio | WAV, MP3 |

#### 5.7.4 Supported URL Patterns

| Pattern | Support |
|---------|---------|
| `file://` | ✅ Local file paths |
| `data:` | ✅ Base64 data URLs |
| `http://` or `https://` | ❌ Not yet supported |

### 5.8 Embeddings

#### 5.8.1 Single Embedding

```typescript
import { embed } from 'ai'

const embeddingModel = llama.textEmbeddingModel(modelPath, {
  normalize: -1,
  contextParams: {
    n_ctx: 2048,
    n_gpu_layers: 99,
    n_parallel: 8,
  },
})

await embeddingModel.prepare()

const { embedding } = await embed({
  model: embeddingModel,
  value: 'What is machine learning?',
})

console.log(embedding)  // [0.123, -0.456, ...]
```

#### 5.8.2 Batch Embeddings

```typescript
import { embedMany } from 'ai'

const { embeddings } = await embedMany({
  model: embeddingModel,
  values: [
    'Machine learning is a type of AI',
    'Deep learning uses neural networks',
    'Natural language processing handles text',
  ],
})

console.log(embeddings.length)       // 3
console.log(embeddings[0].length)    // Embedding dimension (e.g., 384, 768)
```

#### 5.8.3 Embedding Model Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `normalize` | number | -1 | Embedding normalization mode |
| `contextParams.n_ctx` | number | 2048 | Context window size |
| `contextParams.n_gpu_layers` | number | 99 | GPU layers for acceleration |
| `contextParams.n_parallel` | number | 8 | Number of parallel embeddings |

### 5.9 Reranking

```typescript
import { rerank } from 'ai'

const rerankModel = llama.rerankModel(modelPath, {
  normalize: 1,
  contextParams: {
    n_ctx: 2048,
    n_gpu_layers: 99,
  },
})

await rerankModel.prepare()

const { ranking } = await rerank({
  model: rerankModel,
  query: 'What is artificial intelligence?',
  documents: [
    'AI is a branch of computer science.',
    'The weather is nice today.',
    'Machine learning is a subset of AI.',
    'I like pizza.',
  ],
  topN: 3,  // Optional: limit results
})

// Results sorted by relevance (highest first)
ranking.forEach((result, rank) => {
  console.log(`Rank ${rank + 1}:`, {
    relevanceScore: result.relevanceScore,
    index: result.index,  // Original index in documents array
  })
})
```

#### 5.9.1 Rerank Result Format

| Property | Type | Description |
|----------|------|-------------|
| `relevanceScore` | number | Relevance score (higher = more relevant) |
| `index` | number | Index of document in original input array |

---

## 6. Architecture Requirements

### 6.1 File Structure

```
ai-expo/
├── polyfills.js                          # NEW: AI SDK polyfills (MUST be at root)
├── app.json                              # MODIFY: Add llama.rn plugin
├── package.json                          # MODIFY: Add dependencies
│
└── src/
    ├── app/
    │   ├── _layout.tsx                   # MODIFY: Import polyfills first
    │   ├── index.tsx                     # MODIFY/REPLACE: Chat interface
    │   └── explore.tsx                   # MODIFY/REPLACE: Model settings
    │
    ├── components/
    │   ├── chat/                         # NEW: Chat UI components
    │   │   ├── message-bubble.tsx        # User/AI message display
    │   │   ├── message-list.tsx          # Scrollable message list
    │   │   └── chat-input.tsx            # Text input + send button
    │   │
    │   └── models/                       # NEW: Model management components
    │       ├── model-card.tsx            # Model selection card
    │       └── download-progress.tsx     # Download progress indicator
    │
    ├── services/
    │   └── llm.ts                        # NEW: LLM service layer
    │       ├── ModelManager              # Singleton for model lifecycle
    │       ├── downloadModelWithProgress # Download wrapper
    │       ├── streamChat                # Streaming chat wrapper
    │       └── error handling            # Error types & handlers
    │
    ├── hooks/
    │   └── use-chat.ts                   # NEW: Chat state management hook
    │       ├── messages state            # Message history
    │       ├── streaming state           # Streaming response handling
    │       ├── loading state             # Loading/error states
    │       └── model status              # Model ready/downloading/error
    │
    └── constants/
        ├── theme.ts                      # EXISTING: Keep as-is
        └── models.ts                     # NEW: Model configurations
            ├── AVAILABLE_MODELS          # List of supported models
            ├── DEFAULT_MODEL             # Default model ID
            └── MODEL_CONFIGS             # Per-model settings
```

### 6.2 Service Layer Requirements

#### 6.2.1 ModelManager (Singleton)

**Responsibilities:**
- Track model state (not downloaded, downloading, ready, error)
- Handle model lifecycle (download → prepare → use → unload)
- Manage download progress callbacks
- Prevent duplicate downloads
- Handle errors gracefully

**State Machine:**
```
[Not Downloaded] → [Downloading] → [Downloaded] → [Preparing] → [Ready]
                        ↓              ↓              ↓
                   [Error]        [Error]        [Error]
                                                          ↓
                                                     [Unloading] → [Not Loaded]
```

#### 6.2.2 Error Handling

**Error Types to Handle:**
- Download failures (network, storage, interrupted)
- Model preparation failures (insufficient memory, corrupted model)
- Inference failures (context overflow, OOM)
- Platform incompatibility (web, simulator)

### 6.3 Hook Requirements

#### 6.3.1 useChat Hook

**State:**
```typescript
interface ChatState {
  messages: Message[]
  isLoading: boolean
  isStreaming: boolean
  error: Error | null
  modelStatus: 'not-downloaded' | 'downloading' | 'ready' | 'error'
  downloadProgress: number  // 0-100
}
```

**Methods:**
```typescript
interface ChatActions {
  sendMessage: (content: string) => Promise<void>
  stopGeneration: () => void
  clearChat: () => void
  retryLastMessage: () => Promise<void>
}
```

### 6.4 Platform Detection

**Web Platform Handling:**
```typescript
import { Platform } from 'react-native'

const isLLMSupported = Platform.OS !== 'web'

// Conditionally render LLM features
{isLLMSupported ? (
  <ChatInterface />
) : (
  <WebNotSupportedMessage />
)}
```

**Physical Device Detection:**
```typescript
import * as Device from 'expo-device'

const isPhysicalDevice = !Device.isDevice
  // Additional checks for simulator/emulator
```

---

## 7. Performance Requirements

### 7.1 Expected Performance

| Metric | Value | Notes |
|--------|-------|-------|
| Token generation speed | 25-40 tokens/sec | On modern devices with 3B Q4 model |
| Model load time | 2-5 seconds | Depends on model size and device |
| Download time | Variable | ~1.8GB on WiFi: 2-5 minutes |
| Memory usage | 1.5-3GB | During inference (model + context) |

### 7.2 Optimization Guidelines

1. **GPU Layers:** Set `n_gpu_layers: 99` to maximize GPU offloading
2. **Context Size:** Use smallest `n_ctx` that fits use case (default 2048)
3. **Model Unloading:** Always call `model.unload()` when navigating away or app backgrounding
4. **Pre-warming:** Call `model.prepare()` during app idle time for faster first response
5. **Memory Monitoring:** Monitor device memory and unload model if low

### 7.3 Memory Management

**Critical Rules:**
- Only ONE model should be loaded in memory at a time
- Unload model before loading a different model
- Unload model when app goes to background
- Consider auto-unload after period of inactivity

---

## 8. Build & Deployment Requirements

### 8.1 Development Workflow

```bash
# 1. Install dependencies
npm install

# 2. Add llama.rn plugin to app.json

# 3. Create polyfills.js at project root

# 4. Import polyfills in _layout.tsx (first import)

# 5. Prebuild with native modules (REQUIRED)
npx expo prebuild --clean

# 6. Build and run on PHYSICAL device
npx expo run:ios     # or
npx expo run:android
```

### 8.2 Build Requirements

| Requirement | iOS | Android |
|-------------|-----|---------|
| Xcode version | 15+ | N/A |
| Android NDK | N/A | Required |
| C++20 support | Required | Required |
| CocoaPods | Required | N/A |
| Gradle | N/A | Required |

### 8.3 Post-Install Behavior

**llama.rn postinstall script:**
- Downloads pre-built `ios/rnllama.xcframework` from GitHub releases
- Downloads pre-built `android/src/main/jniLibs` from GitHub releases
- Reuses existing downloads if present
- Verifies archives with SHA-256

**Bun users:** Must add to `trustedDependencies` or run downloader manually:
```bash
node ./node_modules/llama.rn/install/download-native-artifacts.js
```

---

## 9. Testing Requirements

### 9.1 Testing Constraints

| Constraint | Details |
|------------|---------|
| Physical device required | Cannot test LLM on simulator/emulator |
| Model download needed | Must download model before testing inference |
| Storage space | Ensure device has 2-4GB free |
| Network connection | Required for initial model download |

### 9.2 Test Scenarios

1. **Model Download Flow**
   - Start download
   - Track progress
   - Handle interruption
   - Resume/retry on failure
   - Verify completion

2. **Model Lifecycle**
   - Prepare model
   - Run inference
   - Unload model
   - Reload model
   - Switch between models

3. **Inference**
   - Non-streaming generation
   - Streaming generation
   - Chat with message history
   - Tool calling (if supported by model)
   - Structured output
   - Error handling (context overflow, OOM)

4. **Platform Detection**
   - Web platform shows fallback
   - Physical device shows LLM features
   - Simulator shows appropriate error

5. **Memory Management**
   - Load model, use, unload
   - Switch models (unload old, load new)
   - Background/foreground behavior

---

## 10. Security & Privacy Considerations

### 10.1 Privacy Benefits

- **All processing happens on-device** - No data leaves the device
- **No API keys required** - No external service dependencies
- **Offline capable** - Works without internet after model download
- **No server costs** - No cloud infrastructure needed

### 10.2 Storage Considerations

- Models stored in app's document directory
- Models persist across app sessions
- User should be informed of storage usage
- Provide option to delete downloaded models

### 10.3 iOS Entitlements

The llama.rn plugin adds required entitlements automatically when `enableEntitlements: true`:
- File system access for model storage
- Required for iOS App Store compliance

---

## 11. Known Limitations

| Limitation | Details | Workaround |
|------------|---------|------------|
| No simulator support | LLM won't run on iOS Simulator or Android Emulator | Test on physical devices only |
| No web support | On-device LLM doesn't work in browsers | Hide/disable features on web platform |
| Large model files | 1-4GB per model | Inform users, provide download progress UI |
| Memory constraints | Limited by device RAM | Use smaller quantized models, unload when not in use |
| HTTP URLs not supported | Multimodal only supports `file://` and `data:` URLs | Convert HTTP to local files or base64 |
| First download time | 1-4GB download can take several minutes | Show progress, allow background download |
| Model compatibility | Not all GGUF models work optimally on mobile | Test models, recommend known-good models |

---

## 12. Dependencies Graph

```
ai-expo
├── @react-native-ai/llama
│   └── llama.rn (peer dependency)
│       └── llama.cpp (native)
│
├── ai (Vercel AI SDK v5)
│   ├── Requires polyfills:
│   │   ├── @ungap/structured-clone
│   │   └── @stardazed/streams-text-encoding
│   └── Optional:
│       └── zod (for structured outputs & tool calling)
│
└── expo-build-properties
    └── Required for llama.rn Expo plugin
```

---

## 13. Quick Reference Checklist

### Pre-Implementation

- [ ] Verify React Native >= 0.76.0 (✅ Current: 0.83.6)
- [ ] Verify New Architecture enabled (✅ Default in RN 0.83)
- [ ] Confirm physical device available for testing
- [ ] Ensure 2-4GB free storage on test device

### Setup

- [ ] Install all required dependencies
- [ ] Create `polyfills.js` at project root
- [ ] Add llama.rn plugin to `app.json`
- [ ] Import polyfills in `_layout.tsx` (first import)
- [ ] Run `npx expo prebuild --clean`

### Implementation

- [ ] Create model constants/configuration
- [ ] Implement LLM service layer
- [ ] Implement useChat hook
- [ ] Build chat UI components
- [ ] Build model management UI
- [ ] Add platform detection & fallbacks
- [ ] Implement error handling
- [ ] Add persistence (optional)

### Testing

- [ ] Test on physical iOS device
- [ ] Test on physical Android device
- [ ] Verify web platform shows fallback
- [ ] Test model download flow
- [ ] Test streaming inference
- [ ] Test memory management (load/unload)
- [ ] Test error scenarios

---

## 14. References

- **React Native AI Documentation:** https://www.react-native-ai.dev
- **Llama Provider Getting Started:** https://www.react-native-ai.dev/docs/llama/getting-started
- **Model Management:** https://www.react-native-ai.dev/docs/llama/model-management
- **Generating Text:** https://www.react-native-ai.dev/docs/llama/generating
- **Embeddings:** https://www.react-native-ai.dev/docs/llama/embeddings
- **Reranking:** https://www.react-native-ai.dev/docs/llama/reranking
- **Polyfills:** https://www.react-native-ai.dev/docs/polyfills
- **llama.rn GitHub:** https://github.com/mybigday/llama.rn
- **HuggingFace GGUF Models:** https://huggingface.co/models?library=gguf
- **Vercel AI SDK:** https://sdk.vercel.ai/docs

---

*Document generated: Based on official @react-native-ai/llama documentation*
*Last updated: Current session*
