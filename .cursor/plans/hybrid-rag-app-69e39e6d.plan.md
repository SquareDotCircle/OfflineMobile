<!-- 69e39e6d-2f60-4e2d-a44f-263e67178a55 0158a233-6e39-4e65-baf2-04ec22eb59ff -->
# Hybrid RAG Mobile App - Complete Production Build

## Overview

Build a **complete, production-ready** mobile app that combines pocketpal-ai's polished UI/UX with RAGMobileApp's RAG capabilities, featuring:

- Multiple selectable knowledge bases (Wikipedia + Critical Priority survival documents)
- Pre-computed embeddings for fast retrieval
- Full-featured chat interface with RAG-enhanced responses
- Complete model management system
- Android build configuration with generated APK

**End Goal**: `SurvivalRAG-debug.apk` ready to install on Android devices (2020+)

## Document Inventory

**Critical Priority Knowledge Base** (~73,622 lines, ~3-4MB):

- `completeguidetoh00unit_djvu.txt` - Complete Guide to Home Canning (14,716 lines)
- `FM21-76_SurvivalManual_djvu.txt` - US Army Survival Manual (17,058 lines)
- `FM4-25.11_djvu.txt` - First Aid Manual (12,428 lines)
- `sh_21-76_ranger_handbook_2000_djvu.txt` - Ranger Handbook (15,996 lines)
- `CAT10947094_djvu.txt` - Victory Garden Manual (13,424 lines)

## Implementation Phases

### Phase 1: Document Processing Pipeline

**Create preprocessing script** (`scripts/prepare-critical-priority-db.js`):

1. Parse 5 djvu text files from Critical Priority folder
2. Clean OCR artifacts (page numbers, formatting errors)
3. Chunk documents (~500 tokens, 50 token overlap)
4. Generate embeddings using `@xenova/transformers` (MiniLM-L6-v2)
5. Build BM25 term-document index
6. Create SQLite database with multi-KB schema
7. Output: `android/app/src/main/assets/knowledge.db` (~50-100MB)

### Phase 2: React Native App Scaffold

**Initialize new app** (`SurvivalRAG/`):

1. Create new React Native project with TypeScript
2. Install dependencies (llama.rn, MobX, React Native Paper, WatermelonDB, etc.)
3. Configure Android build.gradle (minSdk 24, NDK, asset compression)
4. Set up folder structure (src/components, screens, services, store, database)
5. Configure navigation (drawer + stack navigators)
6. Set up MobX stores with persistence

### Phase 3: Core Services Implementation

**RAG Engine** (from RAGMobileApp):

- `src/services/rag/BM25Search.ts` - Keyword search with TF-IDF
- `src/services/rag/SemanticSearch.ts` - Embedding similarity
- `src/services/rag/HybridRetriever.ts` - Combined BM25 + semantic
- `src/services/rag/ContextAssembler.ts` - Format chunks for LLM
- `src/services/DatabaseService.ts` - SQLite operations for knowledge.db

**Multi-KB Support**:

- `src/store/KnowledgeBaseStore.ts` - KB selection and state management
- `src/services/rag/MultiKBRetriever.ts` - KB-filtered retrieval

**LLM Management** (from pocketpal-ai):

- `src/store/ModelStore.ts` - Model download, load, inference
- `src/services/ModelService.ts` - llama.rn wrapper

### Phase 4: UI Implementation

**Main Screens**:

- `src/screens/ChatScreen.tsx` - Chat interface with streaming, RAG toggle, KB selector
- `src/screens/ModelsScreen.tsx` - Model download/management (from pocketpal-ai)
- `src/screens/KnowledgeBaseScreen.tsx` - KB selection and info
- `src/screens/SettingsScreen.tsx` - App settings and RAG configuration

**Components**:

- `src/components/chat/MessageBubble.tsx` - Chat messages
- `src/components/chat/SourceAttribution.tsx` - Retrieved document chips
- `src/components/chat/StreamingIndicator.tsx` - Typing indicator
- `src/components/KnowledgeBaseChip.tsx` - Active KB indicator
- `src/components/KBSelectorBottomSheet.tsx` - KB picker modal
- `src/components/ModelCard.tsx` - Model list item (from pocketpal-ai)

### Phase 5: Integration & Polish

1. Integrate RAG with LLM inference
2. Implement chat history persistence (WatermelonDB)
3. Add loading states and error handling
4. Implement RAG settings (topK, weights, threshold)
5. Add source attribution UI (show which document chunks were used)
6. Test on Android emulator

### Phase 6: Build & APK Generation

1. Configure release signing (optional, use debug for testing)
2. Run `cd android && ./gradlew assembleDebug`
3. Generate `app-debug.apk` (~150-200MB with database)
4. Test installation on physical device

## Key Technical Decisions

**Database Schema**:

```sql
CREATE TABLE knowledge_bases (
  id TEXT PRIMARY KEY,
  name TEXT,
  description TEXT,
  doc_count INTEGER
);

CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  kb_id TEXT,
  title TEXT,
  source_file TEXT,
  chunk_index INTEGER,
  content TEXT,
  word_count INTEGER,
  FOREIGN KEY (kb_id) REFERENCES knowledge_bases(id)
);

CREATE TABLE embeddings (
  doc_id TEXT PRIMARY KEY,
  embedding BLOB,
  FOREIGN KEY (doc_id) REFERENCES documents(id)
);

CREATE TABLE bm25_index (
  kb_id TEXT,
  term TEXT,
  doc_frequencies TEXT,
  PRIMARY KEY (kb_id, term)
);
```

**App Architecture**:

- Framework: React Native 0.76+ (Bare workflow)
- State: MobX with persistence
- UI: React Native Paper (Material Design)
- Navigation: React Navigation (Drawer + Stack)
- LLM: llama.rn (@pocketpalai/llama.rn)
- Database: SQLite (react-native-sqlite-storage) + WatermelonDB
- Embeddings: Pre-computed with MiniLM-L6-v2

**Android Configuration**:

- minSdkVersion: 24
- targetSdkVersion: 35
- NDK: 27.3.13750724
- Asset no-compress: db, gguf, bin
- Heap size: 4g

## Success Criteria

✅ All 5 Critical Priority documents processed and embedded

✅ Knowledge database generated (~50-100MB)

✅ App compiles without errors

✅ Chat screen functional with streaming responses

✅ RAG retrieval working (query → chunks → LLM)

✅ KB selection UI functional

✅ Model download/load working

✅ APK generated and installs on Android device

✅ End-to-end test: Ask question → retrieve docs → generate answer

## Deliverables

1. `scripts/prepare-critical-priority-db.js` - Working preprocessing script
2. `SurvivalRAG/` - Complete React Native app
3. `SurvivalRAG/android/app/src/main/assets/knowledge.db` - Knowledge base
4. `SurvivalRAG/android/app/build/outputs/apk/debug/app-debug.apk` - Installable APK

## Technical Specifications

- **Embedding Model**: Xenova/all-MiniLM-L6-v2 (384-dim, ~80MB)
- **Chunk Size**: 500 tokens (~400 words)
- **Chunk Overlap**: 50 tokens
- **Database Size**: 50-100MB (Critical Priority only)
- **Expected Chunks**: ~5,000-8,000
- **APK Size**: ~150-200MB (with database, without models)
- **Target Devices**: Android 8.0+ (API 24+), 6GB+ RAM recommended

### To-dos

- [ ] Analyze djvu text file structure to identify chapter/section boundaries and OCR artifacts
- [ ] Create prepare-critical-priority-db.js with document parsing, chunking, and embedding generation
- [ ] Test embedding generation with @xenova/transformers on sample chunks
- [ ] Implement SQLite database schema for multi-KB architecture
- [ ] Run preprocessing script and verify database generation with proper embeddings
- [ ] Set up new SurvivalRAG app with base dependencies and folder structure
- [ ] Create KnowledgeBaseStore for managing multiple knowledge bases
- [ ] Implement MultiKBRetriever with BM25 + semantic search for selected KB
- [ ] Build KB selector UI component and integrate into chat screen
- [ ] Test end-to-end: query retrieval, source attribution, and UI display