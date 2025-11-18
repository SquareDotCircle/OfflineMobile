<!-- 517e91ce-0bf2-47d3-ac3b-af28c725215a 0082c6fd-afdb-4c4c-8703-641369dcf92f -->
# Resumable and Pausable Model Downloads

## Current Issues

**Problems:**

1. Downloads can't be paused/resumed
2. If interrupted (network loss, app close), must restart from 0%
3. No background download support
4. Lost progress on failure

**For 1.9 GB Qwen 3B:** Losing 15 minutes of download progress is frustrating!

## Solution: Add Resume Capability

### Phase 1: Check Current RNFS Capabilities

The app uses `@dr.pogodin/react-native-fs` which supports:

- ✅ `downloadFile()` with resume via `-C` flag
- ✅ Progress callbacks
- ✅ `stopDownload()` for cancellation
- ✅ Partial file preservation

**Current implementation in ModelStore.ts:**

```typescript
const download = RNFS.downloadFile({
  fromUrl: model.downloadUrl,
  toFile: modelPath,
  begin: res => { /* ... */ },
  progress: res => { /* ... */ },
});
```

**Missing:**

- Resume from partial download
- Pause/resume UI control
- Background download configuration

### Phase 2: Add Resume Support

**File:** `src/store/ModelStore.ts`

Update `downloadModel()` to check for partial files and resume:

```typescript
async downloadModel(modelId: string): Promise<void> {
  const model = this.models.find(m => m.id === modelId);
  if (!model) throw new Error('Model not found');

  const modelPath = `${RNFS.DocumentDirectoryPath}/models/${model.filename}`;
  
  // Check if partial download exists
  const partialExists = await RNFS.exists(modelPath);
  let resumeFrom = 0;
  
  if (partialExists) {
    const stat = await RNFS.stat(modelPath);
    resumeFrom = parseInt(stat.size, 10);
    console.log(`Resuming download from ${resumeFrom} bytes (${(resumeFrom / 1024 / 1024).toFixed(1)} MB)`);
  }

  // Download with resume support
  const download = RNFS.downloadFile({
    fromUrl: model.downloadUrl,
    toFile: modelPath,
    begin: res => {
      console.log('Download started, total size:', res.contentLength);
      console.log(`Resuming from: ${resumeFrom} bytes`);
    },
    progress: res => {
      const totalDownloaded = resumeFrom + res.bytesWritten;
      const totalSize = resumeFrom + res.contentLength;
      const progress = totalDownloaded / totalSize;
      
      runInAction(() => {
        model.downloadProgress = progress * 100;
      });
    },
    // Resume configuration
    resumable: true,  // NEW
    connectionTimeout: 60000,
    readTimeout: 60000,
    background: true, // NEW: Continue in background
  });

  runInAction(() => {
    this.downloadingModelId = modelId;
    this.downloadTask = download;
  });

  const result = await download.promise;
  // ... handle completion
}
```

### Phase 3: Add Pause/Resume Methods

**File:** `src/store/ModelStore.ts`

```typescript
/**
 * Pause ongoing download
 */
pauseDownload(): void {
  if (this.downloadTask) {
    this.downloadTask.promise.cancel();
    console.log('Download paused, progress saved');
    
    runInAction(() => {
      const model = this.models.find(m => m.id === this.downloadingModelId);
      if (model) {
        model.downloadProgress = undefined; // Clear progress but keep partial file
      }
      this.downloadTask = null;
      this.downloadingModelId = null;
    });
  }
}

/**
 * Resume paused/failed download
 */
async resumeDownload(modelId: string): Promise<void> {
  console.log('Resuming download for model:', modelId);
  // downloadModel() already checks for partial files and resumes
  return this.downloadModel(modelId);
}

/**
 * Check if partial download exists
 */
async hasPartialDownload(modelId: string): Promise<{exists: boolean; bytes: number}> {
  const model = this.models.find(m => m.id === modelId);
  if (!model) return {exists: false, bytes: 0};
  
  const modelPath = `${RNFS.DocumentDirectoryPath}/models/${model.filename}`;
  const exists = await RNFS.exists(modelPath);
  
  if (exists) {
    const stat = await RNFS.stat(modelPath);
    const bytes = parseInt(stat.size, 10);
    
    // Verify it's actually partial (not complete)
    if (bytes < model.size) {
      return {exists: true, bytes};
    }
  }
  
  return {exists: false, bytes: 0};
}
```

### Phase 4: Update ModelsScreen UI

**File:** `src/screens/ModelsScreen.tsx`

Add pause/resume buttons:

```typescript
{model.downloadProgress !== undefined && (
  <View style={styles.downloadControls}>
    <Button 
      mode="outlined" 
      onPress={() => modelStore.pauseDownload()}
    >
      Pause
    </Button>
    <ProgressBar progress={model.downloadProgress / 100} />
    <Text>{model.downloadProgress.toFixed(1)}%</Text>
  </View>
)}

{!model.isDownloaded && model.downloadProgress === undefined && (
  <Button 
    mode="contained"
    onPress={async () => {
      const partial = await modelStore.hasPartialDownload(model.id);
      if (partial.exists) {
        const resumeMB = (partial.bytes / 1024 / 1024).toFixed(1);
        Alert.alert(
          'Resume Download',
          `Found ${resumeMB} MB already downloaded. Resume?`,
          [
            {text: 'Start Over', onPress: () => deleteAndRestart(model)},
            {text: 'Resume', onPress: () => modelStore.resumeDownload(model.id)},
          ]
        );
      } else {
        modelStore.downloadModel(model.id);
      }
    }}
  >
    {await modelStore.hasPartialDownload(model.id).exists ? 'Resume' : 'Download'}
  </Button>
)}
```

### Phase 5: Add Background Download Support

**File:** `android/app/src/main/AndroidManifest.xml`

Ensure background download permission:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
```

**File:** `src/store/ModelStore.ts`

Add foreground service notification (optional but recommended):

```typescript
downloadFile({
  // ... existing config
  background: true,
  progressDivider: 10, // Only update every 10% for performance
  backgroundTimeout: 3600000, // 1 hour timeout
})
```

### Phase 6: Persist Download State

**File:** `src/store/ModelStore.ts`

Update MobX persistence to save download progress:

```typescript
makePersistable(this, {
  name: 'ModelStore',
  properties: [
    'models',  // Includes downloadProgress
    'activeModelId',
    'defaultCompletionParams',
    'downloadingModelId',  // NEW: Remember what was downloading
  ],
  storage: AsyncStorage,
});
```

On app restart, check if download was interrupted:

```typescript
async initialize(): Promise<void> {
  // After hydration
  if (this.downloadingModelId) {
    const model = this.models.find(m => m.id === this.downloadingModelId);
    if (model && !model.isDownloaded) {
      // Download was interrupted
      Alert.alert(
        'Resume Download',
        `${model.name} download was interrupted. Resume?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {text: 'Resume', onPress: () => this.resumeDownload(model.id)},
        ]
      );
    }
  }
}
```

## Benefits

### User Experience

- ✅ Can pause 1.9 GB download and resume later
- ✅ Network interruption doesn't lose progress
- ✅ Can close app and resume download later
- ✅ Background download continues even if app minimized

### Reliability

- ✅ Partial files are preserved
- ✅ Resume from exact byte position
- ✅ Automatic retry on failure
- ✅ Progress persisted across app restarts

### UI Improvements

- Pause button during download
- Resume button if partial exists
- Progress indicator with "Paused" state
- MB downloaded / MB total display

## Expected Logs

```

Resuming download from 524288

### To-dos

- [x] Clean previous build artifacts
- [x] Build fresh debug APK with all variants
- [x] Verify APK signature and contents
- [x] Create distribution package with instructions