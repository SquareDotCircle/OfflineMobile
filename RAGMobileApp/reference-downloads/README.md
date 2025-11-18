# Reference Materials Download

This directory contains public domain reference materials for the RAG Mobile App, based on the survival and preparedness content outlined in `referencearticles.md`.

## Categories

- **survival/** - Critical survival manuals (water, fire, shelter, navigation)
- **medical/** - Emergency medical and first aid guides
- **food-production/** - Gardening, livestock, and food preservation
- **technical/** - Repair, maintenance, and technical skills
- **security/** - Defense, firearms, and security procedures
- **communication/** - Radio and emergency communication guides
- **reference-skills/** - General skills and field guides

## How to Download

### Automated Download

Run the download script from the project root:

```bash
cd /Users/jordanrogan/OfflineMobile/RAGMobileApp
node scripts/download-reference-materials.js
```

This will:
- Download all available public domain documents
- Organize them into categorized folders
- Generate a manifest of successful/failed downloads
- Skip files that already exist

### Manual Downloads

Some materials require manual download due to:
- Multi-part documents (e.g., USDA Canning Guide)
- Authentication requirements
- Complex download processes

Check the `download-manifest.json` file for URLs that need manual download.

## Key Documents Included

### Critical Survival (15 documents planned)
- FM 21-76: US Army Survival Manual
- FM 3-05.70: Survival (SERE)
- SH 21-76: Ranger Handbook
- Water purification guides
- Fire starting techniques
- Shelter construction
- Edible plant identification
- Navigation without GPS

### Emergency Medical (15 documents planned)
- FM 4-25.11: First Aid Manual
- Combat medic procedures
- CPR and emergency cardiac care
- Wound treatment and trauma care
- Emergency herbal medicine

### Food Production (12 documents planned)
- USDA Home Canning Guide
- Victory Garden Manual
- Seed saving and companion planting
- Backyard chickens and rabbits
- Food preservation techniques

### Technical Skills (10 documents planned)
- Electrical and plumbing repairs
- Small engine maintenance
- Tool maintenance
- Solar power fundamentals
- Alternative energy sources

### Security & Defense (8 documents planned)
- Home security assessment
- Marksmanship fundamentals
- Firearms maintenance
- Operational security (OPSEC)

### Communication (5 documents planned)
- Ham radio basics
- Emergency communication protocols
- Radio equipment fundamentals
- Antenna construction

## Adding to RAG Database

Once downloaded, these PDFs can be processed and added to the RAG database:

```bash
# Process PDFs for embedding
node scripts/process-pdfs-for-rag.js reference-downloads/

# Or process by category
node scripts/process-pdfs-for-rag.js reference-downloads/survival/
```

## Legal Notes

All materials in this directory are:
- **Public domain** (U.S. Government works, pre-1928 publications)
- **Freely redistributable** under appropriate licenses
- **Properly attributed** as required by source licenses

### Attribution

- **Military Field Manuals**: U.S. Government works (public domain)
- **USDA Publications**: U.S. Government works (public domain)
- **Archive.org Materials**: Public domain, with specific license terms noted
- **ARRL Materials**: May require license compliance (check individual documents)

## Sources

### Primary Sources
- **Army Publishing Directorate**: https://armypubs.army.mil/
- **Internet Archive**: https://archive.org/
- **USDA/Extension Services**: Various .edu domains
- **National Agricultural Library**: https://www.nal.usda.gov/

### Finding More Materials

Public domain sources for additional content:
- Project Gutenberg (60,000+ books): https://www.gutenberg.org/
- Google Books (public domain filter): https://books.google.com/
- HathiTrust Digital Library: https://www.hathitrust.org/
- NARA (National Archives): https://catalog.archives.gov/
- NASA Technical Reports: https://ntrs.nasa.gov/

## Storage Requirements

Estimated sizes:
- Starter Pack (75 PDFs): 500 MB - 1 GB
- Full Collection (3,500+ docs): 50 GB - 100 GB
- With Wikipedia: +90 GB (compressed)
- With OpenStreetMap: +100 GB
- With Project Gutenberg: +60 GB

## Integration with Mobile App

These reference materials integrate with:
- Vector embeddings for semantic search
- Offline SQLite database
- RAG (Retrieval Augmented Generation)
- Local LLM queries (llama.rn)

## Maintenance

- **Update Frequency**: Quarterly for military manuals (as updated)
- **Verification**: Check `download-manifest.json` for download status
- **Quality Control**: Verify PDFs are readable and not corrupted
- **Version Control**: Track manual versions in manifest

## Next Steps

1. ✅ Run automated download script
2. ⏭️ Manually download remaining files
3. ⏭️ Verify all PDFs are readable
4. ⏭️ Process PDFs for text extraction
5. ⏭️ Generate embeddings for vector search
6. ⏭️ Add to RAG database
7. ⏭️ Test search functionality in mobile app

## Support

For issues or questions:
- Check failed downloads in `download-manifest.json`
- Verify URLs are still active
- Some government sites may temporarily block bulk downloads
- Use manual download for problematic files





