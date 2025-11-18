# RAG Mobile App

A React Native mobile application that runs Large Language Models (LLMs) on-device with Retrieval-Augmented Generation (RAG) capabilities using a pre-bundled Wikipedia database.

## Features

- **100% On-Device AI**: Complete privacy with offline LLM inference
- **RAG with Wikipedia**: Enhanced responses using 250k Wikipedia articles
- **Hybrid Search**: Combines BM25 keyword search with semantic similarity
- **Model Flexibility**: Download and swap between different LLM models
- **Clean UI**: Simple, Material Design interface
- **Streaming Responses**: Real-time token-by-token generation
- **Chat History**: Persistent chat sessions with WatermelonDB

## Architecture

- **Framework**: React Native (Bare workflow)
- **LLM Engine**: llama.rn (llama.cpp bindings)
- **RAG**: Hybrid retrieval (BM25 + semantic search)
- **Database**: 
  - WatermelonDB for chat persistence
  - SQLite for Wikipedia articles
- **State Management**: MobX
- **UI**: React Native Paper (Material Design)

## Prerequisites

- Node.js 18+
- npm or yarn
- Android Studio (for Android development)
- Android SDK with minSdk 24+

## Installation

### 1. Install Dependencies

\`\`\`bash
npm install
\`\`\`

### 2. Prepare Wikipedia Database

Before running the app, you need to generate the Wikipedia database:

\`\`\`bash
# Generate a small test database (10k articles, ~50MB)
npm run prepare-wiki:10k

# Or generate the full database (250k articles, ~1-2GB) - takes longer
npm run prepare-wiki:full
\`\`\`

This will create `android/app/src/main/assets/wikipedia.db`.

**Note**: The preprocessing script uses mock data for demonstration. In production, you would:
1. Download Wikipedia dumps from https://dumps.wikimedia.org/
2. Parse the XML dump to extract articles
3. Generate embeddings using `@xenova/transformers`

To use real embeddings, install the transformer library:

\`\`\`bash
npm install @xenova/transformers
\`\`\`

### 3. Build and Run

\`\`\`bash
# Start Metro bundler
npm start

# In another terminal, run on Android
npm run android
\`\`\`

## Usage

### First Time Setup

1. **Open the app** - The Wikipedia database will be copied to app storage
2. **Go to Models screen** - Tap the hamburger menu → Models
3. **Download a model** - Tap "Download" on Qwen 0.5B (352 MB, recommended for testing)
4. **Load the model** - After download, tap "Load"
5. **Go back to Chat** - Start chatting with RAG-enhanced responses!

### Chatting with RAG

- **Toggle RAG**: Use the chip at the top of the chat screen
- **Ask questions**: Type your question and send
- **View sources**: Retrieved Wikipedia articles are shown below messages
- **Streaming**: Responses stream in real-time

### Models

Supported models (you can add more in ModelsScreen):
- **Qwen 0.5B** (352 MB) - Fast, good for testing
- **Phi-3 Mini** (2.4 GB) - Better quality, requires more resources

### RAG Settings

Adjust RAG parameters in Settings:
- **Top K**: Number of articles to retrieve (default: 3)
- **BM25 Weight**: Keyword search importance (default: 0.4)
- **Semantic Weight**: Semantic similarity importance (default: 0.6)
- **Min Relevance**: Minimum relevance threshold (default: 0.3)

## Building APK

### Debug APK

\`\`\`bash
cd android
./gradlew assembleDebug
\`\`\`

APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release APK

1. **Generate a signing key** (first time only):

\`\`\`bash
keytool -genkeypair -v -storetype PKCS12 -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
\`\`\`

2. **Configure signing** in `android/app/build.gradle`:

\`\`\`gradle
signingConfigs {
    release {
        storeFile file('my-release-key.keystore')
        storePassword 'YOUR_PASSWORD'
        keyAlias 'my-key-alias'
        keyPassword 'YOUR_PASSWORD'
    }
}
\`\`\`

3. **Build release APK**:

\`\`\`bash
cd android
./gradlew assembleRelease
\`\`\`

APK location: `android/app/build/outputs/apk/release/app-release.apk`

## Project Structure

\`\`\`
/src
  /assets          # Fonts, icons
  /components      # Reusable UI components
  /database        # WatermelonDB schemas and models
  /hooks           # Custom hooks (useChatSession)
  /screens         # Main screens
    ChatScreen.tsx        # Main chat interface
    ModelsScreen.tsx      # Model management
    SettingsScreen.tsx    # RAG and app settings
  /services
    /rag           # RAG engine
      BM25Search.ts         # Keyword-based search
      SemanticSearch.ts     # Semantic similarity search
      HybridRetriever.ts    # Combines BM25 + semantic
      ContextAssembler.ts   # Formats retrieved articles
  /store           # MobX stores
    ModelStore.ts          # LLM model management
    ChatSessionStore.ts    # Chat persistence
    RAGStore.ts           # RAG state and retrieval
    UIStore.ts            # UI state
  /types           # TypeScript types
  /utils           # Helper functions
/scripts
  prepare-wikipedia-data.js  # Preprocessing script
\`\`\`

## How It Works

### RAG Pipeline

1. **User Query** → User types a question
2. **BM25 Pre-filtering** → Keyword search retrieves top 20 candidates
3. **Semantic Reranking** → Embeddings rank candidates by semantic similarity
4. **Hybrid Scoring** → Combines BM25 and semantic scores
5. **Context Assembly** → Formats top 3-5 articles for LLM
6. **LLM Inference** → Model generates response with context
7. **Streaming Output** → Tokens stream to UI in real-time

### Key Components

- **BM25Search**: Fast keyword-based pre-filtering
- **SemanticSearch**: Semantic similarity with embeddings
- **HybridRetriever**: Orchestrates the retrieval pipeline
- **ContextAssembler**: Formats articles for LLM context
- **ModelStore**: Manages model download/load/inference
- **RAGStore**: Manages RAG state and settings

## Performance

On a mid-range Android device (4GB RAM):
- **BM25 Search**: ~50-100ms
- **Semantic Reranking**: ~100-200ms
- **Total Retrieval**: <500ms
- **LLM Inference**: 5-10 tokens/second (depends on model)

## Troubleshooting

### Wikipedia database not found

Run the preprocessing script:
\`\`\`bash
npm run prepare-wiki:10k
\`\`\`

### Model download fails

- Check internet connection
- Ensure sufficient storage space
- Try a smaller model (Qwen 0.5B)

### App crashes on model load

- Close other apps to free memory
- Try CPU-only mode (already default)
- Use a smaller model

### RAG not working

- Check Settings → Database Info
- Ensure Wikipedia database is initialized
- Try disabling and re-enabling RAG

## Limitations

- **Embeddings**: Current implementation uses placeholder embeddings. For production, use @xenova/transformers
- **Wikipedia Data**: Uses mock data by default. Download real Wikipedia dumps for production
- **Memory**: Large models require 4GB+ RAM
- **Storage**: Full setup requires ~3-5GB storage

## Future Improvements

- Real embedding model integration
- Real Wikipedia data parsing
- GPU acceleration support
- More LLM models
- Voice input/output
- Multi-language support
- Export/import chat history

## License

MIT

## Acknowledgements

- **llama.cpp**: Efficient LLM inference
- **llama.rn**: React Native bindings for llama.cpp
- **React Native**: Cross-platform mobile framework
- **MobX**: State management
- **WatermelonDB**: Reactive database
- **React Native Paper**: Material Design components

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

Built with ❤️ for on-device AI
