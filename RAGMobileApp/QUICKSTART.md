# Quick Start Guide

Get your RAG Mobile App running in 5 minutes!

## 1. Prerequisites Check

Make sure you have:
- ✅ Node.js 18+ installed
- ✅ Android Studio installed
- ✅ Android SDK (API 24+)
- ✅ An Android device or emulator

## 2. Install Dependencies

\`\`\`bash
cd RAGMobileApp
npm install
\`\`\`

## 3. Generate Wikipedia Database

The database has already been generated! Check:
\`\`\`bash
ls -lh android/app/src/main/assets/wikipedia.db
\`\`\`

If it's missing, regenerate it:
\`\`\`bash
npm run prepare-wiki:10k
\`\`\`

## 4. Start the App

### Start Metro Bundler
\`\`\`bash
npm start
\`\`\`

### Run on Android (in a new terminal)
\`\`\`bash
npm run android
\`\`\`

The app will build and install on your device/emulator.

## 5. First Time Setup

### a) Load a Model
1. Open the app
2. Tap the **☰ menu** icon (top-left)
3. Select **Models**
4. Tap **Download** on **Qwen 0.5B** (352 MB - recommended for testing)
5. Wait for download to complete
6. Tap **Load** to load the model into memory
7. Wait ~10-30 seconds for model to load

### b) Start Chatting
1. Go back to **Chat** screen
2. You should see:
   - ✓ Model loaded
   - ✓ RAG enabled
3. Type a question: "What is artificial intelligence?"
4. Hit send and watch the response stream in!

## 6. Test RAG Functionality

Try these questions to see RAG in action:

- "What is machine learning?"
- "Tell me about quantum computing"
- "Explain neural networks"
- "What is cryptography?"

You'll see "📚 Using X Wikipedia articles" below the chat input when RAG retrieves context.

## 7. Toggle RAG

- Tap the **RAG: ON** chip at the top to disable RAG
- Ask the same question again
- Notice the difference in responses!

## Common Issues

### "No model loaded"
→ Go to Models screen and download + load a model

### "Wikipedia database not found"
→ Run `npm run prepare-wiki:10k`

### App crashes during model load
→ Close other apps to free memory. Try using an emulator with 4GB+ RAM

### Build fails
→ Try: `cd android && ./gradlew clean && cd .. && npm run android`

## Building APK for Testing

### Debug APK (easiest)
\`\`\`bash
cd android
./gradlew assembleDebug
\`\`\`

APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

Install on device:
\`\`\`bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
\`\`\`

### Release APK (optimized)

1. Generate signing key (first time only):
\`\`\`bash
keytool -genkeypair -v -storetype PKCS12 -keystore android/app/my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
\`\`\`

2. Update `android/app/build.gradle` with signing config

3. Build:
\`\`\`bash
cd android
./gradlew assembleRelease
\`\`\`

## Next Steps

- **Try different models**: Download Phi-3 Mini for better quality
- **Adjust RAG settings**: Go to Settings → RAG Settings
- **Customize parameters**: Change temperature, top-k, etc. in Settings
- **Test performance**: Check tokens/second in chat

## Performance Tips

- **For testing**: Use Qwen 0.5B (fast, lower quality)
- **For production**: Use Phi-3 Mini (slower, higher quality)
- **Enable RAG**: For fact-based questions
- **Disable RAG**: For creative/conversational responses
- **Adjust top-k**: Lower = faster but less context

## Troubleshooting

### Metro bundler issues
\`\`\`bash
npm start -- --reset-cache
\`\`\`

### Android build issues
\`\`\`bash
cd android
./gradlew clean
cd ..
npm run android
\`\`\`

### Database issues
\`\`\`bash
# Regenerate database
npm run prepare-wiki:10k

# Check if it exists
ls -lh android/app/src/main/assets/
\`\`\`

## Success Checklist

- ✅ App installs and opens
- ✅ Wikipedia database initialized (check Settings)
- ✅ Model downloaded and loaded
- ✅ Can send messages and receive responses
- ✅ RAG retrieves Wikipedia articles
- ✅ Responses stream in real-time

You're all set! Enjoy your on-device RAG assistant! 🚀

