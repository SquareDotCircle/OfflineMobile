# Testing New UI Features - RAGMobileApp

## ✨ New Features to Test

### 1. Simplified RAG Toolbar
**Location:** Top of Chat screen

**What you'll see:**
```
┌─────────────────────────────────────────┐
│ MODEL                    │ RAG          │
│ Qwen 1.5B (Recommended) │ ● Enabled    │
└─────────────────────────────────────────┘
```

**Features:**
- **Left side**: Shows the currently loaded model name
- **Right side**: RAG status with colored indicator dot
  - Green dot (●) = RAG Enabled
  - Gray dot (●) = RAG Disabled
- **Tap the RAG section** to toggle RAG on/off
- Clean dark theme with minimal design

### 2. Animated Loading Dots
**Location:** Chat bubbles before text streams

**What you'll see:**
Instead of static `...`, you'll see **three animated dots** that:
- Pulse smoothly with scale and opacity
- Animate in sequence (wave effect)
- Show before AI response starts streaming
- 60fps smooth animation

```
┌──────────────────────┐
│  ● ● ●              │  ← Animated pulsing dots
└──────────────────────┘
```

## 📱 How to Test

### Step 1: Load a Model
1. **Open the app** (already running on emulator)
2. **Tap the hamburger menu** (☰) in top-left
3. **Select "Models"** from the navigation drawer
4. **Choose a model** to download:
   - **Qwen 1.5B** - Recommended (934 MB) - Best balance
   - **Qwen 0.5B** - Fastest (352 MB) - Quick testing
   - **Qwen 3B** - Highest quality (1.9 GB) - Requires download

### Step 2: Download the Model
1. **Tap "Download"** button on your chosen model
2. Watch the progress bar
3. Wait for "Downloaded" badge to appear
4. **Tap "Load"** button to load the model into memory

**Note:** If a model is bundled in the APK (Qwen 1.5B), it will copy instantly from assets!

### Step 3: Test the New Chat UI
1. **Go back to Chat screen** (hamburger menu → Chat)
2. **Check the simplified toolbar** at the top:
   - You should see the model name on the left
   - RAG status with indicator dot on the right
3. **Tap the RAG section** to toggle it on/off - watch the dot color change

### Step 4: Test the Loading Animation
1. **Type a message** in the chat input
2. **Press send** (→ icon)
3. **Watch for the animated dots** in the assistant's bubble
4. The dots should pulse smoothly before text starts streaming
5. Once text begins, dots disappear and text streams in

## 🎨 UI Details

### Dark Theme Color Palette
```
Background:      #000000 (pure black)
Status Bar:      #1a1a1a (dark gray)
Borders:         #2a2a2a (subtle gray)
Labels:          #888    (medium gray)
Values:          #e0e0e0 (light gray)
RAG Enabled:     #4CAF50 (green)
RAG Disabled:    #999    (gray)
Loading Dots:    #888    (medium gray)
```

### Typography
- **Labels:** 11px, uppercase, 600 weight
- **Values:** 14px, medium weight
- Clean, readable spacing

## 🧪 Test Scenarios

### Scenario 1: Basic Chat with RAG
1. Load model
2. Ensure RAG is enabled (green dot)
3. Send message: "Tell me about survival techniques"
4. Watch loading animation → text streams → source citations appear

### Scenario 2: Chat without RAG
1. Tap RAG section to disable (gray dot)
2. Send message: "Tell me a joke"
3. Watch loading animation → text streams → no sources

### Scenario 3: Toggle RAG During Conversation
1. Start with RAG enabled
2. Send a question
3. Toggle RAG off
4. Send another question
5. Compare responses

### Scenario 4: Loading Animation Edge Cases
1. Very fast responses (small models)
2. Slow responses (large models)
3. Network delays during RAG retrieval
4. Pausing/resuming generation

## 📊 Performance Notes

**Loading Animation:**
- Uses native driver for 60fps
- No UI thread blocking
- Minimal memory footprint
- Automatically cleans up on unmount

**Simplified Toolbar:**
- Removed 4 chips → 2 sections
- Reduced complexity
- Cleaner visual hierarchy
- Better touch targets

## ✅ Expected Behavior

### When App Starts:
- Toolbar shows "No model loaded"
- RAG indicator shows current state
- Clean, minimal appearance

### When Model Loads:
- Model name appears in toolbar
- Can toggle RAG on/off
- Ready to chat

### When Sending Message:
- Loading dots appear immediately
- Dots animate smoothly
- Text replaces dots when streaming starts
- Sources appear below (if RAG enabled)

### When Toggling RAG:
- Indicator dot changes color instantly
- Green = enabled, Gray = disabled
- Tap feedback (opacity change)

## 🐛 What to Watch For

### Potential Issues:
- [ ] Loading animation doesn't start
- [ ] Dots don't disappear when text streams
- [ ] RAG toggle doesn't work
- [ ] Model name truncated if too long
- [ ] Status bar alignment issues
- [ ] Animation stuttering

### Good Signs:
- ✅ Smooth 60fps animation
- ✅ Clean, readable text
- ✅ Instant RAG toggle response
- ✅ Proper color changes
- ✅ No layout shifts

## 📸 Screenshots Checklist

Capture these moments:
1. Empty chat with toolbar
2. Loading animation in action
3. Text streaming replacing dots
4. RAG enabled (green dot)
5. RAG disabled (gray dot)
6. Complete message with sources

---

**Ready to test!** The app is running on your emulator. Navigate to Models → load a model → return to Chat → send a message and watch the magic! ✨

