# Appropedia Content for RAG Mobile App

## Quick Stats from Your Dump

**File:** `../../Critical Priority/current-text.xml.gz`
- **Total pages:** ~50,580
- **Main articles:** ~48,547
- **Redirects (skip):** ~12,916
- **Estimated useful articles:** ~35,631

After keyword filtering (survival/sustainability focus):
- **Expected relevant articles:** 5,000 - 15,000
- **Estimated output size:** 20-80 MB

## Quick Start

### 1. Parse the Dump

```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/parse-appropedia-dump.js
```

**Time:** 10-30 minutes  
**Output:** 
- `appropedia-articles.jsonl` - Article metadata
- `appropedia-chunks.jsonl` - Text chunks for RAG
- `processing-stats.json` - Stats

### 2. Review Output

```bash
# See how many articles were extracted
cat appropedia-articles.jsonl | wc -l

# View first article
head -1 appropedia-articles.jsonl | jq .

# Check stats
cat processing-stats.json | jq .
```

### 3. Next Steps

- Import chunks into WatermelonDB
- Generate embeddings for vector search
- Add attribution UI in app
- Test RAG queries!

## Example Content You'll Get

Topics include:
- ✅ Solar cookers and renewable energy
- ✅ Permaculture and gardening
- ✅ Water purification systems
- ✅ Natural building techniques
- ✅ Off-grid power systems
- ✅ Food preservation methods
- ✅ Composting and waste management
- ✅ Appropriate technology for disasters
- ✅ Rainwater harvesting
- ✅ And thousands more practical solutions!

## License

**CC BY-SA 4.0** (Share-Alike)

✅ Commercial use allowed  
⚠️ Must provide attribution  
⚠️ Derivatives must be same license  

See: `../APPROPEDIA_GUIDE.md` for full details

## Commands Cheat Sheet

```bash
# Quick stats only (no parsing)
node scripts/parse-appropedia-dump.js --stats

# Full parse (creates output files)
node scripts/parse-appropedia-dump.js

# Check what was extracted
ls -lh reference-downloads/appropedia/

# View sample article
head -5 reference-downloads/appropedia/appropedia-articles.jsonl | jq .

# Count chunks
wc -l reference-downloads/appropedia/appropedia-chunks.jsonl

# Search for specific topic in chunks
grep -i "solar" reference-downloads/appropedia/appropedia-chunks.jsonl | head -5 | jq .
```

## Troubleshooting

**Parser runs out of memory?**
- Shouldn't happen (it streams), but if it does, process in batches

**Too many articles?**
- Edit `scripts/parse-appropedia-dump.js`
- Change line ~260: `matches.length >= 3` (increase from 2 to 3)

**Too few articles?**
- Add more keywords to `RELEVANT_CATEGORIES` array
- Decrease match threshold to 1

**Need specific topics?**
- Customize the `RELEVANT_CATEGORIES` array in the parser

---

For full documentation, see: `../APPROPEDIA_GUIDE.md`

