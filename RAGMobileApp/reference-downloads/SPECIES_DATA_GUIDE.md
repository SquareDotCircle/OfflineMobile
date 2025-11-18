# Species Data Integration Guide

## Overview

For your RAG mobile app, you need **curated species data**, not the entire 4M+ species from Catalogue of Life.

## Recommended Sources

### Option 1: USDA PLANTS Database (BEST for US users)
- **URL**: https://plants.usda.gov/data
- **License**: Public Domain (US Government work)
- **Coverage**: ~30,000 North American plant species
- **Format**: CSV, downloadable database
- **Size**: ~50-100 MB
- **Advantages**: 
  - ✅ Public domain (no attribution required)
  - ✅ High quality data
  - ✅ Regional focus (practical)
  - ✅ Includes native/invasive status

### Option 2: Catalogue of Life API (Global coverage)
- **URL**: https://api.checklistbank.org/
- **License**: CC BY 4.0 (requires attribution)
- **Coverage**: 4M+ species worldwide
- **Approach**: Query for specific species lists
- **Advantages**:
  - ✅ Global coverage
  - ✅ Comprehensive taxonomy
  - ✅ Regular updates

### Option 3: US Fish & Wildlife Species Lists
- **URL**: https://www.fws.gov/species
- **License**: Public Domain (US Government)
- **Coverage**: Threatened, endangered, and common species
- **Format**: Various (PDFs, databases)

## Integration Strategy

### 1. Database Schema

Add to your WatermelonDB schema:

```typescript
// src/database/models/Species.ts
import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export class Species extends Model {
  static table = 'species';
  
  @text('scientific_name') scientificName;
  @text('common_names') commonNames; // JSON array
  @text('family') family;
  @text('description') description;
  @text('habitat') habitat;
  @text('geographic_range') geographicRange;
  @field('is_edible') isEdible;
  @field('is_poisonous') isPoisonous;
  @field('is_medicinal') isMedicinal;
  @text('identification_keys') identificationKeys;
  @text('warnings') warnings;
  @text('uses') uses; // food, medicine, etc.
  @text('category') category; // plant, mammal, fungi, etc.
  @text('source') source; // USDA, COL, etc.
  @text('license') license;
}
```

### 2. Text Chunks for RAG

Convert species data to searchable text:

```javascript
function generateSpeciesChunk(species) {
  return `
Species: ${species.scientificName}
Common Names: ${species.commonNames.join(', ')}
Family: ${species.family}

Description: ${species.description}

Habitat: ${species.habitat}
Range: ${species.geographicRange}

Edibility: ${species.isEdible ? 'EDIBLE' : 'NOT EDIBLE'}
${species.isPoisonous ? '⚠️ WARNING: POISONOUS - ' + species.warnings : ''}

Identification: ${species.identificationKeys}

Uses: ${species.uses}
`.trim();
}
```

### 3. Priority Species Lists

**CRITICAL (Download First):**
- Poisonous plants (avoid deaths)
- Edible plants (food security)
- Dangerous animals (safety)
- Medicinal plants (healthcare)

**HIGH:**
- Edible fungi
- Game animals
- Edible fish

**MEDIUM:**
- Birds (indicators, food)
- Insects (food, avoid)
- Trees (shelter, tools)

## File Size Management

Target: **< 50 MB** total for species data

- 500 poisonous plants: ~2 MB
- 1,000 edible plants: ~5 MB
- 200 dangerous animals: ~1 MB
- 100 medicinal plants: ~500 KB
- 50 edible fungi: ~250 KB

**Total: ~10 MB** for curated essentials

## Download Instructions

### For USDA PLANTS:

1. Visit: https://plants.usda.gov/data
2. Download "National Plants Dataset"
3. Extract CSV files
4. Run processing script (create next)

### For Catalogue of Life API:

See: `scripts/query-col-species.js` (to be created)

## Attribution Requirements

**Catalogue of Life:**
```
Species data from Catalogue of Life (catalogueoflife.org)
Licensed under CC BY 4.0
```

**USDA PLANTS:**
No attribution required (public domain), but recommended:
```
Plant data from USDA PLANTS Database (plants.usda.gov)
```

## Next Steps

1. Choose data source (recommend: Start with USDA PLANTS)
2. Download dataset
3. Create processing script
4. Add to WatermelonDB schema
5. Generate text chunks for RAG
6. Test search: "what plants are poisonous?"
