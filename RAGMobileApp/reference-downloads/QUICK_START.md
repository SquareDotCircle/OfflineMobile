# Quick Start: Manual Download Guide

**Reality Check:** Automated downloads fail because URLs change constantly. Manual downloading is actually faster and more reliable.

## 🎯 Start Here: Top 10 Essential Documents

Click these Archive.org search links, then click the first good result and download the PDF:

### Critical Priority (Do These First)

1. **FM 21-76 US Army Survival Manual**
   - Click: https://archive.org/search.php?query=FM%2021-76%20survival%20manual
   - Look for: "FM 21-76 Survival Manual" or "US Army Survival"
   - Save to: `survival/FM_21-76_Survival.pdf`

2. **Where There Is No Doctor** 
   - Click: https://hesperian.org/books-and-resources/
   - Find "Where There Is No Doctor" and request free PDF
   - Alternative search: https://archive.org/search.php?query=where+there+is+no+doctor
   - Save to: `medical/Where_There_Is_No_Doctor.pdf`

   https://en.hesperian.org/hhg/Where_There_Is_No_Dentist:Copyright_Information

Need to ask permission


3. **FM 4-25.11 First Aid**
   - Click: https://archive.org/search.php?query=FM%204-25.11%20first%20aid
   - Look for: Army First Aid manual
   - Save to: `medical/FM_4-25.11_First_Aid.pdf`

4. **Ranger Handbook**
   - Click: https://archive.org/search.php?query=ranger%20handbook%20army
   - Look for: SH 21-76 or Ranger Handbook
   - Save to: `survival/Ranger_Handbook.pdf`

5. **USDA Complete Guide to Home Canning**
   - Archive.org Search: https://archive.org/search?query=USDA+Complete+Guide+Home+Canning
   - Look for: "USDA Complete Guide to Home Canning" (Agriculture Information Bulletin No. 539)
   - Alternative: Browse NCHFP directly at https://nchfp.uga.edu/ (navigate to Canning section)
   - Get all 7 guides: Principles, Fruits, Tomatoes, Vegetables, Meats, Fermented Foods, Jams/Jellies
   - Note: NCHFP redesigned their site in 2024-2025, so use search or browse from homepage
   - Save to: `food-production/USDA_Canning_Guide_*.pdf`

### High Value (Do These Next)

6. **Victory Garden Manual**
   - Click: https://archive.org/search.php?query=victory%20garden%20manual
   - Look for WWII-era garden guides
   - Save to: `food-production/Victory_Garden.pdf`

7. **Map Reading (FM 3-25.26)**
   - Click: https://archive.org/search.php?query=FM%203-25.26%20map%20reading
   - Alternative: https://archive.org/search.php?query=FM%2021-26%20map%20reading
   - Save to: `survival/Map_Reading.pdf`

8. **Emergency War Surgery**
   - Click: https://archive.org/search.php?query=emergency%20war%20surgery%20handbook
   - Look for military medical manuals
   - Save to: `medical/Emergency_War_Surgery.pdf`

9. **Ham Radio License Guide**
   - Click: https://archive.org/search.php?query=ham%20radio%20license%20manual
   - Look for ARRL or amateur radio guides
   - Save to: `communication/Ham_Radio.pdf`

10. **Foxfire Book 1**
    - Click: https://archive.org/search.php?query=foxfire%20book%201
    - Traditional Appalachian skills
    - Save to: `reference-skills/Foxfire_1.pdf`

### Bonus: Species Identification Databases

**11. USDA PLANTS Database** (Recommended - Public Domain)
   - Website: https://plants.usda.gov/data
   - Download "National Plants Dataset" (CSV format)
   - ~30,000 North American plant species
   - Includes edible/poisonous/medicinal info
   - License: Public Domain (US Government)
   - See: `SPECIES_DATA_GUIDE.md` for integration instructions

**12. Catalogue of Life** (Optional - Requires Attribution)
   - Website: https://www.catalogueoflife.org/data/download
   - 4M+ species worldwide (use curated lists only!)
   - License: CC BY 4.0 (commercial OK with attribution)
   - Recommended: Query API for specific survival species
   - See: `SPECIES_DATA_GUIDE.md` for details

---

## 📖 How to Download from Archive.org

1. **Click the search link**
2. **Look at results** - Check year, file size, quality indicators
3. **Click on a promising result**
4. **On the book page:** Look for "PDF" button on right side
5. **Click "PDF"** to download
6. **Save to the folder** specified above

### Tips:
- ✅ Prefer "PDF" over "PDF with Text" (smaller)
- ✅ Check file size (should be 1-50MB for most)
- ✅ Look for government/military sources (public domain)
- ✅ Older scans are often better quality
- ❌ Avoid files under 100KB (usually broken)

---

## ✅ Check Your Progress

After downloading files, run:

```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/curate-reference-sources.js
```

This will show you:
- How many documents you have
- What categories need more content
- File sizes and validation

---

## 🚀 Process for RAG Database

Once you have 5-10 PDFs, process them:

```bash
node scripts/process-reference-pdfs.js
```

This will:
- Extract text from PDFs
- Create chunks for embedding
- Generate database schema
- Prepare for RAG integration

---

## 📊 Target Collection

| Category | Target | Priority |
|----------|--------|----------|
| Survival | 15 | Critical |
| Medical | 15 | Critical |
| Food Production | 12 | High |
| Technical | 10 | Medium |
| Security | 8 | High |
| Communication | 5 | High |
| Reference Skills | 10 | Medium |
| Species Data | 1-2 databases | High |
| **TOTAL** | **75 PDFs + Species DBs** | |

**But start with 10-15 of the best documents first!**

---

## 💡 Pro Tips

1. **Start small** - Get 10 quality docs before collecting 75
2. **Test the RAG system** with a small collection first
3. **Prioritize official sources** - Government docs are always public domain
4. **Check file integrity** - Open each PDF to verify it's readable
5. **Use Archive.org's download button** - More reliable than direct links

---

## 🆘 If You Get Stuck

The most reliable sources:
- **Archive.org** - Search by manual name (most reliable for PDFs)
- **NCHFP (USDA)** - https://nchfp.uga.edu/ (Note: redesigned 2024-2025, browse from homepage)
- **Hesperian** - https://hesperian.org/ (free health guides)
- **Army Publishing** - Browse and search directly

Remember: Manual > Automated for this task!

