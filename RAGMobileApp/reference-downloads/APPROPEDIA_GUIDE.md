# Appropedia Integration Guide

## What is Appropedia?

**Appropedia** (appropedia.org) is a wiki for collaborative solutions in:
- **Sustainability** - renewable energy, permaculture, eco-living
- **Appropriate Technology** - simple, practical solutions for real problems
- **International Development** - aid, poverty reduction, clean water
- **Disaster Relief** - emergency response, preparedness
- **Self-Sufficiency** - homesteading, off-grid living, DIY

**Perfect for your survival/preparedness RAG app!**

## License & Legal

### License: CC BY-SA 4.0 (Share-Alike)

**What you CAN do:**
- ✅ Use commercially (in your paid app/product)
- ✅ Modify and adapt content
- ✅ Redistribute content
- ✅ Combine with other content

**What you MUST do:**
- ✅ **Provide attribution** to Appropedia
- ✅ **License your derivative work under CC BY-SA 4.0** (Share-Alike requirement)
- ✅ Include link to license

**Critical Difference from Public Domain:**
Unlike your USDA/military manuals (public domain), Appropedia's **CC BY-SA 4.0** has a **"Share-Alike"** clause. This means:

⚠️ **If you distribute Appropedia content, that content (and modifications to it) must also be CC BY-SA 4.0**

### How This Affects Your App

**Option 1: Separate Licensing (Recommended)**
```
Your App Structure:
├── Public Domain Content (USDA, Military manuals)
│   └── Can be used however you want
│
├── CC BY 4.0 Content (Catalogue of Life)
│   └── Requires attribution only
│
└── CC BY-SA 4.0 Content (Appropedia)
    └── Must remain CC BY-SA 4.0 AND provide attribution
```

**In your app, clearly mark which content is which:**
- Include a "Licenses" section in app settings
- Mark each article with its source and license
- Provide attribution in-app

**Required Attribution:**
```
Appropedia content is from Appropedia.org, licensed under 
Creative Commons Attribution-ShareAlike 4.0 International License.
To view a copy of this license, visit:
https://creativecommons.org/licenses/by-sa/4.0/

Original content available at: [article URL]
```

**Option 2: Make Entire App CC BY-SA 4.0**
If you want to avoid licensing complexity, make your entire app CC BY-SA 4.0. This is simpler legally but means all your content must be share-able.

### Commercial Use - Is It Legal?

**YES!** CC BY-SA 4.0 explicitly allows commercial use.

You can:
- ✅ Sell an app containing Appropedia content
- ✅ Charge for the hardware (USB drive, etc.)
- ✅ Monetize with ads (if app-based)
- ✅ Charge for curation, packaging, search software

The Share-Alike requirement doesn't prevent commercial use—it just requires you to share the Appropedia content under the same license.

## Data Overview

**File:** `Critical Priority/current-text.xml.gz`
- **Size:** 97 MB compressed, ~573 MB uncompressed
- **Format:** MediaWiki XML dump
- **Estimated Pages:** ~50,000+ total pages
- **Estimated Useful Articles:** ~10,000-20,000 (after filtering)

## Processing Strategy

### Step 1: Quick Stats (Optional)

Get a quick overview without full processing:

```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/parse-appropedia-dump.js --stats
```

This will count pages and give you estimates.

### Step 2: Full Parsing

Extract and filter relevant articles:

```bash
node scripts/parse-appropedia-dump.js
```

**What it does:**
1. ✅ Streams through compressed file (memory efficient)
2. ✅ Filters for main articles only (skips talk pages, user pages)
3. ✅ Skips redirects
4. ✅ Converts wikitext → plain text
5. ✅ Filters for survival/preparedness keywords
6. ✅ Chunks text for RAG (1000 chars per chunk)
7. ✅ Outputs JSONL files

**Output files:**
- `appropedia-articles.jsonl` - Article metadata
- `appropedia-chunks.jsonl` - Text chunks for RAG
- `processing-stats.json` - Processing statistics

### Processing Time

- **Quick stats:** ~2-5 minutes
- **Full parsing:** ~10-30 minutes (depending on your CPU)
- **Memory usage:** ~200-500 MB (streaming, not loading all at once)

## Filtering Strategy

The parser automatically filters for content relevant to:

**High Priority:**
- Food & Agriculture (permaculture, gardening, livestock)
- Water (purification, rainwater collection)
- Energy (solar, wind, off-grid power)
- Shelter (natural building, heating, cooling)
- Medical & Health (herbal medicine, sanitation)
- Survival & Emergency (disaster prep, resilience)

**Medium Priority:**
- Tools & Repair
- Communication
- Education & Skills
- Cooking (rocket stoves, emergency cooking)

**Articles must match at least 2 keywords to be included.**

You can adjust this in the script by modifying the `RELEVANT_CATEGORIES` array.

## Output Format

### Article Metadata (appropedia-articles.jsonl)

```json
{
  "index": 1,
  "id": 12345,
  "title": "Solar cooker design",
  "url": "https://www.appropedia.org/Solar_cooker_design",
  "wordCount": 1250,
  "chunkCount": 3,
  "source": "Appropedia",
  "license": "CC BY-SA 4.0",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Text Chunks (appropedia-chunks.jsonl)

```json
{
  "articleIndex": 1,
  "articleId": 12345,
  "articleTitle": "Solar cooker design",
  "chunkIndex": 0,
  "chunkCount": 3,
  "content": "A solar cooker is a device which uses the energy...",
  "source": "Appropedia",
  "license": "CC BY-SA 4.0",
  "url": "https://www.appropedia.org/Solar_cooker_design"
}
```

## Integration with Your RAG System

### Step 1: Add to WatermelonDB Schema

```typescript
// src/database/models/ApropediaArticle.ts
import { Model } from '@nozbe/watermelondb';
import { field, text, readonly, date } from '@nozbe/watermelondb/decorators';

export class ApropediaArticle extends Model {
  static table = 'appropedia_articles';
  
  @text('title') title;
  @text('url') url;
  @field('word_count') wordCount;
  @field('chunk_count') chunkCount;
  @text('source') source;
  @text('license') license;
  @readonly @date('created_at') createdAt;
}

export class ApropediaChunk extends Model {
  static table = 'appropedia_chunks';
  
  @field('article_id') articleId;
  @text('article_title') articleTitle;
  @field('chunk_index') chunkIndex;
  @text('content') content;
  @text('url') url;
  @text('license') license;
  // For vector search:
  @text('embedding') embedding; // JSON stringified vector
}
```

### Step 2: Import Script

Create `scripts/import-appropedia-to-db.js`:

```javascript
const fs = require('fs');
const readline = require('readline');

async function importApropedia() {
  const chunksFile = './reference-downloads/appropedia/appropedia-chunks.jsonl';
  
  const fileStream = fs.createReadStream(chunksFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });
  
  for await (const line of rl) {
    const chunk = JSON.parse(line);
    
    // TODO: Insert into WatermelonDB
    // await database.write(async () => {
    //   await chunksCollection.create(chunk => {
    //     chunk.articleId = chunk.articleId;
    //     chunk.content = chunk.content;
    //     // ... etc
    //   });
    // });
    
    // TODO: Generate embedding for chunk.content
    // chunk.embedding = await generateEmbedding(chunk.content);
  }
}
```

### Step 3: RAG Search

Your RAG system can now search Appropedia content alongside your PDFs!

**Example queries:**
- "How to build a solar cooker?"
- "Water purification methods"
- "Growing food in small spaces"
- "Off-grid power systems"
- "Natural building techniques"

## File Size Optimization

**Expected output sizes:**

| Content | Estimated Size | Articles |
|---------|---------------|----------|
| All filtered articles | 50-100 MB | 10,000-20,000 |
| High-priority only | 20-40 MB | 3,000-5,000 |
| Curated essentials | 5-10 MB | 500-1,000 |

**For mobile, recommend:**
1. Start with filtered output (~50MB)
2. Review most relevant articles
3. Manually curate top 500-1000 articles (~10MB)
4. Prioritize offline-survival relevant content

## Customizing the Filter

Edit `scripts/parse-appropedia-dump.js`:

**Make filter more strict (fewer articles):**
```javascript
// Line ~260: Change from 2 to 3 keyword matches
return matches.length >= 3;
```

**Add specific topics:**
```javascript
// Add to RELEVANT_CATEGORIES array:
'beekeeping', 'chickens', 'aquaponics', 'composting toilet'
```

**Exclude topics:**
```javascript
// Add after relevance check:
const excludeTerms = ['academic', 'research paper', 'thesis'];
if (excludeTerms.some(term => combined.includes(term))) return false;
```

## Next Steps

1. **Run the parser** (see commands above)
2. **Review output** - Check `appropedia-articles.jsonl` for quality
3. **Adjust filters** if needed
4. **Import to WatermelonDB** (you'll need to create import script)
5. **Generate embeddings** for vector search
6. **Add attribution UI** in your app
7. **Test RAG queries** with Appropedia content

## Legal Compliance Checklist

Before distributing your app with Appropedia content:

- [ ] Include "Licenses" section in app
- [ ] Display CC BY-SA 4.0 attribution for Appropedia content
- [ ] Each Appropedia article links to original URL
- [ ] Include copy of CC BY-SA 4.0 license text
- [ ] Make it clear which content is Appropedia (vs public domain)
- [ ] Consider making your app's Appropedia section CC BY-SA 4.0

**Recommended attribution in app:**
```
"[Article Title]" content from Appropedia.org
Licensed under CC BY-SA 4.0
[Link to original] [Link to license]
```

## Appropedia vs Other Sources

| Source | License | Size | Content Focus |
|--------|---------|------|---------------|
| **Appropedia** | CC BY-SA 4.0 | ~50MB | Practical DIY sustainability |
| USDA Manuals | Public Domain | ~50MB | Official procedures |
| Military Manuals | Public Domain | ~100MB | Survival, tactics |
| Catalogue of Life | CC BY 4.0 | ~10MB | Species data |

**Appropedia's unique value:**
- ✅ Community-tested DIY solutions
- ✅ Appropriate technology (simple, practical)
- ✅ Photos and diagrams (in original wiki)
- ✅ Real-world projects and case studies
- ✅ International development perspective

## Troubleshooting

**"Out of memory" error:**
- The parser streams data, so this shouldn't happen
- If it does, reduce `maxChunkSize` or process in batches

**"Too many articles" (output too large):**
- Increase keyword match requirement (line 260)
- Add more specific filtering
- Process in categories (run multiple times with different filters)

**"Too few articles":**
- Decrease keyword match requirement
- Add more keywords to `RELEVANT_CATEGORIES`
- Check `processing-stats.json` to see what was filtered out

**XML parsing errors:**
- Make sure you downloaded the complete dump
- Verify file isn't corrupted: `gunzip -t current-text.xml.gz`

## Support & Updates

- **Appropedia dumps:** https://www.appropedia.org/Appropedia:Copyrights
- **Latest dump:** Check Appropedia's data exports page
- **License details:** https://creativecommons.org/licenses/by-sa/4.0/

---

**Ready to parse?**

```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/parse-appropedia-dump.js
```

This will take 10-30 minutes. Go get coffee! ☕

