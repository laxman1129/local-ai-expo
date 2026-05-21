# How to Run This App

## ⚠️ You Cannot Use `expo start`

This app uses **custom native modules** (`llama.rn`, `react-native-blob-util`) that are not available in Expo Go.

## First Time Setup (Required)

Run ONE of these commands to build and install the native app:

### Android
```bash
npx expo run:android
```

### iOS
```bash
npx expo run:ios
```

**This takes 5-15 minutes** depending on your machine. It builds the native app with all required modules.

## After First Build

Once the native app is installed on your device, you can use hot reloading:

```bash
npx expo start --dev-client
```

## Why This Happens

| Command | What it uses | Native modules? |
|---------|--------------|-----------------|
| `expo start` | Expo Go | ❌ No |
| `npx expo run:android` | Custom native build | ✅ Yes |
| `npx expo run:ios` | Custom native build | ✅ Yes |
| `npx expo start --dev-client` | Custom dev client | ✅ Yes |

## Requirements

- **Physical device** - LLM won't work on simulators
- **USB debugging enabled** (Android) or **device connected** (iOS)
- **2-4GB free storage** - For model downloads

## Troubleshooting

### "getConstants of null" error
You're running `expo start`. Run `npx expo run:android` instead.

### "No connected device" error
Connect a physical device via USB and enable USB debugging.

### Build fails
Run `npx expo prebuild --clean` then try again.
