# Reference Materials Collection - Current Status

**Date:** October 22, 2025  
**Project:** RAG Mobile App - Offline Knowledge Base

---

## 📁 What's Been Set Up

### Folder Structure ✅
```
reference-downloads/
├── survival/           (0 files - Target: 15)
├── medical/            (0 files - Target: 15)
├── food-production/    (0 files - Target: 12)
├── technical/          (0 files - Target: 10)
├── security/           (0 files - Target: 8)
├── communication/      (1 file - Target: 5)
├── reference-skills/   (0 files - Target: 10)
├── README.md
├── QUICK_START.md      ⭐ START HERE
├── DOWNLOAD_GUIDE.md
└── STATUS.md (this file)
```

### Scripts Created ✅
```
scripts/
├── download-reference-materials.js   (automated - has URL issues)
├── download-verified-sources.sh      (automated - has URL issues)
├── curate-reference-sources.js       (validator & progress tracker) ⭐
└── process-reference-pdfs.js         (RAG processor) ⭐
```

---

## 🎯 Current Status

**Collection Progress:** 1 / 75 documents (1%)

**Why so few?**
- Automated downloads fail due to changing URLs
- Archive.org links are unstable
- Manual downloading is more reliable

**Recommended Approach:**
1. ✅ Manual download from Archive.org (most reliable)
2. ✅ Start with 10-15 critical documents
3. ✅ Test RAG system before collecting all 75
4. ✅ Gradually expand collection

---

## 🚀 Next Steps (In Order)

### Step 1: Download Critical Documents (30 min)
Open `QUICK_START.md` and download the top 10 documents using Archive.org search links.

**Priority downloads:**
- FM 21-76 Survival Manual
- Where There Is No Doctor
- FM 4-25.11 First Aid
- Ranger Handbook
- USDA Home Canning guides

### Step 2: Validate Collection (1 min)
```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/curate-reference-sources.js
```

This shows:
- File count per category
- Total collection size
- Progress toward targets

### Step 3: Process for RAG (5 min)
```bash
node scripts/process-reference-pdfs.js
```

This creates:
- Text extraction metadata
- Database schema (SQL)
- TypeScript types
- Processing manifest

### Step 4: Generate Embeddings
- Use your embedding model (OpenAI, local, etc.)
- Create vector embeddings for each chunk
- Store in SQLite with vector extension or separate index

### Step 5: Integrate with Mobile App
- Import processed documents into app database
- Connect to existing RAG system
- Test search functionality
- Deploy to device

---

## 📊 Collection Goals

Based on `referencearticles.md`:

**$7 Starter Pack:** 75 PDFs (~500MB-1GB)
- Immediate survival value
- Emergency medical
- Food production basics
- Essential technical skills
- Security fundamentals
- Communication basics
- Reference skills

**$237 Full Package:** 3,500+ PDFs + Wikipedia + Maps
- Complete knowledge base
- Offline Wikipedia
- OpenStreetMap data
- Full military manual library
- Complete medical library
- Comprehensive technical guides

**Current Focus:** Build the $7 starter pack first!

---

## 🛠️ Tools Available

### Validator & Progress Tracker
```bash
node scripts/curate-reference-sources.js
```
- Scans collection
- Shows progress
- Generates reports
- Downloads verified sources

### PDF Processor for RAG
```bash
node scripts/process-reference-pdfs.js
```
- Scans PDFs
- Creates metadata
- Generates SQL schema
- Prepares for embedding

### Manual Download Guide
- `QUICK_START.md` - Top 10 essentials with direct links
- `DOWNLOAD_GUIDE.md` - Comprehensive 75-document guide
- All organized by priority

---

## 💡 Key Insights

### What Works ✅
- Archive.org search (manual browsing)
- Government websites (USDA, NCHFP, etc.)
- Hesperian free health guides
- Manual curation approach

### What Doesn't Work ❌
- Direct Archive.org download URLs (404s)
- Automated scraping (rate limits)
- Old PDF URLs (change frequently)
- Bulk downloading scripts

### Recommended Workflow ✅
1. Use search links in `QUICK_START.md`
2. Browse Archive.org results
3. Download manually (5-10 min per doc)
4. Save to appropriate category folder
5. Run validator to check progress
6. Process batch when you have 10+ docs

---

## 🎓 Reference Materials Categories

### 1. Survival (15 docs) - CRITICAL
- US Army survival manuals
- Ranger handbook
- Navigation guides
- Weather survival
- Emergency shelter

### 2. Medical (15 docs) - CRITICAL  
- First aid manuals
- Emergency surgery
- Field medicine
- Herbal alternatives
- Dental care

### 3. Food Production (12 docs) - HIGH
- USDA canning guides
- Victory gardens
- Livestock basics
- Food preservation
- Seed saving

### 4. Technical (10 docs) - MEDIUM
- Electronics repair
- Small engine maintenance
- Solar power
- Tool maintenance
- Knot work

### 5. Security (8 docs) - HIGH
- Home security
- Firearms maintenance
- Tactical procedures
- OPSEC fundamentals

### 6. Communication (5 docs) - HIGH
- Ham radio basics
- Emergency protocols
- Antenna construction
- Signal procedures

### 7. Reference Skills (10 docs) - MEDIUM
- Traditional skills
- Primitive technology
- Blacksmithing
- Woodworking
- General education

---

## 📱 Integration with Mobile App

Your RAG Mobile App already has:
- SQLite database (`src/database/`)
- Vector search capabilities
- Offline functionality
- Wikipedia integration (from demo)

Add reference materials:
1. Process PDFs → text chunks
2. Generate embeddings
3. Store in SQLite
4. Wire up search UI
5. Test offline queries

**Intelligence Layer:**
- Local LLM (llama.rn - already in codebase)
- RAG retrieval from reference docs
- Wikipedia fallback
- Offline inference

---

## 📞 Support

If you need help:
1. Check `QUICK_START.md` for immediate guidance
2. Run validator to see current status
3. Search Archive.org directly
4. Verify PDF quality after download

---

## ✅ Success Criteria

**Minimum Viable Collection:** 10-15 documents
- 3-5 survival manuals
- 3-5 medical guides
- 2-3 food production
- 2-3 technical/skills

**Full $7 Starter Pack:** 75 documents
- Complete across all categories
- Tested and validated
- Processed for RAG
- Integrated with app

**Ultimate Goal:** Intelligence layer working
- Reference docs searchable
- LLM can query and cite sources
- Works 100% offline
- Fast semantic search

---

**Current Recommendation:** Start with manual downloads from `QUICK_START.md`. Get 10 quality docs working in your RAG system before collecting all 75.





